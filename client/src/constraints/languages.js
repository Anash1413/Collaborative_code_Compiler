export const SUPPORTED_LANGUAGES = [
  {
    id: 63, // Existing client language key
    name: 'JavaScript (OneCompiler)',
    monacoLang: 'javascript',
    defaultCode: `// Write JavaScript here\nconsole.log("Hello from OneCompiler!");`,
  },
  {
    id: 71,
    name: 'Python (OneCompiler)',
    monacoLang: 'python',
    defaultCode: `# Write Python here\nprint("Hello from Python!")`,
  },
  {
    id: 54,
    name: 'C++ (OneCompiler)',
    monacoLang: 'cpp',
    defaultCode: `#include <iostream>\n\nint main() {\n    std::cout << "Hello from C++!" << std::endl;\n    return 0;\n}`,
  },
  {
    id: 62,
    name: 'Java (OneCompiler)',
    monacoLang: 'java',
    defaultCode: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java!");\n    }\n}`,
  },
];