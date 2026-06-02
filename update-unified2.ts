import fs from "fs";

let unifiedGeneratorCode = fs.readFileSync("src/unifiedGenerator.ts", "utf8");

const replacement = `
          config: {
            systemInstruction: "You are a Pipeline Schema Generator. Generate intentSchema, architectureSchema, databaseSchema, apiSchema, uiSchema, authSchema as a single JSON object. VERY IMPORTANT: ensure all 6 keys exist at the root of the JSON.",
            responseMimeType: "application/json",
          }
`;

unifiedGeneratorCode = unifiedGeneratorCode.replace(/config:\s*\{[\s\S]*?responseMimeType:\s*"application\/json",\s*\}/, replacement.trim());

fs.writeFileSync("src/unifiedGenerator.ts", unifiedGeneratorCode);
