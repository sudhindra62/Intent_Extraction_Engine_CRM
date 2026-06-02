import fs from "fs";

let appCode = fs.readFileSync("src/App.tsx", "utf8");

const startToken = "// Intent";
const endToken = "// Validate";

const startIndex = appCode.indexOf(startToken);
const endIndex = appCode.indexOf(endToken);

if (startIndex !== -1 && endIndex !== -1) {
  const newBlock = "// Generate All Schemas\n" +
"      addLog('Generating all schemas...', 'info');\n" +
"      const unifiedRes = await apiCall('/api/generate-all-schemas', {\n" +
"        method: 'POST',\n" +
"        headers: { 'Content-Type': 'application/json' },\n" +
"        body: JSON.stringify({ prompt: requirement }),\n" +
"      });\n" +
"      const unified = await unifiedRes.json();\n" +
"      if (!unifiedRes.ok) throw new Error(JSON.stringify(unified.error || 'Generation failed'));\n" +
"      \n" +
"      const { source, data: schemas } = unified;\n" +
"      \n" +
"      if (source === 'LOCAL_GENERATION_MODE') {\n" +
"         addLog('Cloud AI quota exhausted. Running local generation mode.', 'warning');\n" +
"      } else if (source === 'CACHE') {\n" +
"         addLog('Serving results from pipeline cache.', 'success');\n" +
"      } else {\n" +
"         addLog('Generated via Gemini.', 'success');\n" +
"      }\n" +
"\n" +
"      const { intentSchema, architectureSchema, databaseSchema, apiSchema, uiSchema, authSchema } = schemas;\n" +
"      setIntentData(intentSchema);\n" +
"      setArchitectureData(architectureSchema);\n" +
"      setSchemaData(databaseSchema);\n" +
"      setApiSchemaData(apiSchema);\n" +
"      setUiSchemaData(uiSchema);\n" +
"      setAuthSchemaData(authSchema);\n" +
"      \n" +
"      const intent = { data: intentSchema };\n" +
"      const arch = { data: architectureSchema };\n" +
"      const db = { data: databaseSchema };\n" +
"      const api = { data: apiSchema };\n" +
"      const ui = { data: uiSchema };\n" +
"      const auth = { data: authSchema };\n" +
"\n      // Validate";

  appCode = appCode.substring(0, startIndex) + newBlock + appCode.substring(endIndex + 11);
  fs.writeFileSync("src/App.tsx", appCode);
} else {
  console.log("Tokens not found");
}
