const express = require("express")
const dotenv = require("dotenv").config()
const axios = require("axios")
const cors = require("cors")
const http = require('http')
const {Server} = require('socket.io')
const { WebSocketServer } = require('ws')
// Import the core y-websocket room setup utility
const { setupWSConnection } = require('y-websocket/bin/utils')
const PORT = process.env.PORT
const WANDBOX_API_URL = "https://wandbox.org/api"
const WANDBOX_COMPILER_LIST_TTL = 5 * 60 * 1000
const app = express()

const WANDBOX_LANGUAGES = {
  63: ["javascript", "nodejs"],
  71: ["python"],
  54: ["c++", "cpp", "cxx"],
  62: ["java"],
}

let cachedWandboxCompilers
let wandboxCompilerListExpiresAt = 0
let wandboxCompilerListRequest

const getWandboxCompilers = async () => {
  if (cachedWandboxCompilers && Date.now() < wandboxCompilerListExpiresAt) {
    return cachedWandboxCompilers
  }
  if (!wandboxCompilerListRequest) {
    wandboxCompilerListRequest = axios
      .get(`${WANDBOX_API_URL}/list.json`, { timeout: 10000 })
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new Error("Wandbox returned an invalid compiler list")
        }
        cachedWandboxCompilers = data
        wandboxCompilerListExpiresAt = Date.now() + WANDBOX_COMPILER_LIST_TTL
        return data
      })
      .finally(() => {
        wandboxCompilerListRequest = null
      })
  }
  return wandboxCompilerListRequest
}

const getWandboxCompiler = async (langId) => {
  const supportedLanguages = WANDBOX_LANGUAGES[String(langId)]
  if (!supportedLanguages) return null

  const compilers = await getWandboxCompilers()
  return compilers.find((compiler) => {
    const language = String(compiler.language || "")
      .toLowerCase()
      .replace(/[\s._-]/g, "")
    return supportedLanguages.includes(language) && compiler.name
  })
}

app.use(
  cors({
    origin: ["http://localhost:5173" ,"http://localhost:5174" , "https://maviz-compiler.netlify.app"],
  }),
);
app.use(express.json());

app.post("/api/runcode", async (req, res, next) => {
  const { code, lang_Id, stdin } = req.body;
  if (typeof code !== "string" || !code || !lang_Id) {
    return res.status(400).json({
      error: "code or the language id is missing please retry err_001",
    });
  }
  try {
    const compiler = await getWandboxCompiler(lang_Id)
    if (!compiler) {
      return res.status(400).json({
        error: "The selected language is not supported by Wandbox.",
      })
    }

    const { data: result } = await axios.post(
      `${WANDBOX_API_URL}/compile.json`,
      {
        compiler: compiler.name,
        code,
        stdin: typeof stdin === "string" ? stdin : "",
      },
      { headers: { "Content-Type": "application/json" }, timeout: 30000 },
    );
    const compileOutput =
      result.compiler_error || result.compiler_output || result.compiler_message || ""
    return res.json({
      status: result.status || "Unknown",
      statusId: Number.isFinite(Number(result.status)) ? Number(result.status) : null,
      stdout: result.program_output || "",
      stderr: result.program_error || "",
      compile_stdout: compileOutput,
      compile_output: compileOutput,
    });
  } catch (error) {
    console.error(
      "Wandbox error",
      error.response?.data || error.message,
    );
    return res
      .status(500)
      .json({
        error: "Failed to compile code",
        details: error.response?.data || error.message,
      });
  }
})
// legacy http server jo websocket and socket.io and also express server ko handle karega 
// isse ek baat mind me aayi hogi ki old is pure gold same here 😅😅
const server = http.createServer(app)

// socket.io setup 
const io = new Server(server,{
  cors:{
    origin:'*',
    methods:['GET', 'POST']
  }
})
 io.on('connection', (socket) => {
   console.log('user joined ', socket.id)

   socket.on('join-room', ({ roomId, username }) => {
     socket.join(roomId)
     socket.data.username = username
     socket.data.roomId = roomId

     socket.to(roomId).emit('user-joined', {
       username,
       message: `${username} joined the room baby`,
       system: true,
       timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
     })
   })

   socket.on('send-message', (messagsedata) => {
     const { roomId, text, sender } = messagsedata
     const payload = {
       id: `${socket.id}-${Date.now()}`,
       text,
       sender,
       timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
     }
     console.log(text)
     io.to(roomId).emit('recieve-message', payload)
   })

   socket.on('disconnect', () => {
     const { roomId, username } = socket.data || {}
     if (roomId && username) {
       io.to(roomId).emit('user-left', {
         username,
         message: `${username} left the room`,
         system: true,
         timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
       })
     }
   })
 })
 
// the websockrt setupt and upgrade code

//yaha pr websocket server ko http server pr mount kr diya hai
const wss  = new WebSocketServer({noServer:true})
 wss.on('connection', ( socket ,request) =>{
  const docName = request.url.slice(1).split('?')[0]
  setupWSConnection(socket, request  , {docName})          
 })

 server.on('upgrade',( req , socket,  head)=>{
    if(req.url.startsWith('/yjs')){
      req.url =  req.url.replace('/yjs' , '')
      wss.handleUpgrade(req , socket, head ,(ws)=>{
      wss.emit('connection' , ws , req)

      })
    }
    // need to comment other wise the socket.io cant be used
    // else {
    //   socket.destroy()
    // }
 })

server.listen(PORT, () => {
  console.log(
    `your node js server is running on http://localhost:${PORT} by Anash Khan`,
  );
});
