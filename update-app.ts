import fs from "fs";

let appCode = fs.readFileSync("src/App.tsx", "utf8");

const startToken = "// Intent";
const endToken = "// Validate";

const startIndex = appCode.indexOf(startToken);
const endIndex = appCode.indexOf(endToken);

if (startIndex !== -1 && endIndex !== -1) {
  const newBlock = \`// Generate All Schemas
      addLog("Generating all schemas...", "info");
      const unifiedRes = await apiCall("/api/generate-all-schemas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: requirement }),
      });
      const unified = await unifiedRes.json();
      if (!unifiedRes.ok) throw new Error(JSON.stringify(unified.error || "Generation failed"));
      
      const { source, data: schemas } = unified;
      
      if (source === "LOCAL_GENERATION_MODE") {
         addLog("Cloud AI quota exhausted. Running local generation mode.", "warning");
      } else if (source === "CACHE") {
         addLog("Serving results from pipeline cache.", "success");
      } else {
         addLog("Generated via Gemini.", "success");
      }

      const { intentSchema, architectureSchema, databaseSchema, apiSchema, uiSchema, authSchema } = schemas;
      setIntentData(intentSchema);
      setArchitectureData(architectureSchema);
      setSchemaData(databaseSchema);
      setApiSchemaData(apiSchema);
      setUiSchemaData(uiSchema);
      setAuthSchemaData(authSchema);
      
      const intent = { data: intentSchema };
      const arch = { data: architectureSchema };
      const db = { data: databaseSchema };
      const api = { data: apiSchema };
      const ui = { data: uiSchema };
      const auth = { data: authSchema };

      // Validate\`;

  appCode = appCode.substring(0, startIndex) + newBlock + appCode.substring(endIndex + 11);
  fs.writeFileSync("src/App.tsx", appCode);
} else {
  console.log("Tokens not found");
}
