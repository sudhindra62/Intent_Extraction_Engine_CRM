import fs from "fs";

let files = [
  { path: "server.ts", importPath: "./src/aiWrapper" },
  { path: "src/recoveryExecutor.ts", importPath: "./aiWrapper" },
  { path: "src/aiPipeline.ts", importPath: "./aiWrapper" },
  { path: "src/aiProviderManager.ts", importPath: "./aiWrapper" },
];

for (const { path, importPath } of files) {
  let content = fs.readFileSync(path, "utf8");
  if (!content.includes("robustGenerateContent")) {
    content = 'import { robustGenerateContent } from "' + importPath + '";\n' + content;
  }
  content = content.replace(/await ai\.models\.generateContent/g, "await robustGenerateContent");
  content = content.replace(/await client\.models\.generateContent/g, "await robustGenerateContent");
  fs.writeFileSync(path, content);
}
