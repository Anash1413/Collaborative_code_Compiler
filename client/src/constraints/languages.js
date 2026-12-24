export const SUPPORTED_LANGUAGES = [
  {
    id: 63, // Existing client language key
    name: 'JavaScript (Node.js 20.17.0)',
    monacoLang: 'javascript',
    defaultCode: `// Write JavaScript here\nconsole.log("Hello from Wandbox!");`,
  },
  {
    id: 71,
    name: 'Python (3.12.16)',
    monacoLang: 'python',
    defaultCode: `# Write Python here\nprint("Hello from Python!")`,
  },
  {
    id: 54,
    name: 'C++ (GCC 13.2.0)',
    monacoLang: 'cpp',
    defaultCode: `#include <iostream>\n\nint main() {\n    std::cout << "Hello from C++!" << std::endl;\n    return 0;\n}`,
  },
  {
    id: 62,
    name: 'Java (OpenJDK 21)',
    monacoLang: 'java',
    defaultCode: `public class prog {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java!");\n    }\n}`,
  },
];