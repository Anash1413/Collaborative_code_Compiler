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
const ONECOMPILER_API_URL = "https://api.onecompiler.com/v1/run"
const ONECOMPILER_API_KEY = process.env.ONECOMPILER_API_KEY
const ONECOMPILER_LANGUAGES = {
  63: { language: "javascript", filename: "main.js" },
  71: { language: "python", filename: "main.py" },
  54: { language: "cpp", filename: "main.cpp" },
  62: { language: "java", filename: "Main.java" },
}
const app = express()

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
  const language = ONECOMPILER_LANGUAGES[lang_Id]
  if (!language) {
    return res.status(400).json({
      error: "The selected language is not supported by OneCompiler.",
    })
  }
  if (!ONECOMPILER_API_KEY) {
    return res.status(503).json({
      error: "Compiler service is not configured. Set ONECOMPILER_API_KEY on the server.",
    })
  }
  try {
    const { data: result } = await axios.post(
      ONECOMPILER_API_URL,
      {
        language: language.language,
        stdin: typeof stdin === "string" ? stdin : "",
        files: [{ name: language.filename, content: code }],
      },
      {
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": ONECOMPILER_API_KEY,
        },
        timeout: 60000,
      },
    );
    if (result.status !== "success") {
      return res.status(502).json({
        error: result.error || "OneCompiler rejected the execution request.",
      })
    }
    const executionException =
      typeof result.exception === "string"
        ? result.exception
        : result.exception
          ? JSON.stringify(result.exception)
          : ""
    return res.json({
      status: executionException ? "Failed" : "Success",
      statusId: executionException ? 1 : 0,
      stdout: result.stdout || "",
      stderr: result.stderr || "",
      compile_stdout: executionException,
      compile_output: executionException,
      time: Number.isFinite(result.executionTime)
        ? result.executionTime / 1000
        : null,
      memory: Number.isFinite(result.memoryUsed) ? result.memoryUsed : null,
    });
  } catch (error) {
    console.error(
      "OneCompiler error",
      error.response?.data || error.message,
    );
    return res
      .status(502)
      .json({
        error: "OneCompiler could not execute the code.",
        details: error.response?.data?.error || error.message,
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
