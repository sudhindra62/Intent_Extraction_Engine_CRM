import fs from 'fs';

const serverCode = fs.readFileSync('server.ts', 'utf8');

const updatedCode = serverCode.replace(
  /app\.post\("\/api\/extract-intent"[\s\S]*?app\.post\("\/api\/repair-schema",/g,
  `app.post("/api/extract-intent", async (req, res) => {
    try {
      const { prompt } = req.body;
      if (!prompt) return res.status(400).json({ error: "Missing prompt" });
      
      const result = await RecoveryExecutor.execute(
        "Intent Extraction",
        async () => {
          const resp = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: prompt,
            config: {
              systemInstruction: "You are an Intent Extraction Engine. Your job is to convert user application requirements into a structured machine-readable specification. Return ONLY valid JSON matching the schema.",
              responseMimeType: "application/json",
              responseSchema: extractionSchema,
            }
          });
          return resp.text || "{}";
        },
        IntentSchema,
        extractionSchema,
        {}
      );
      res.json(result); // Return the full RecoveryResult
    } catch (e: any) {
      res.status(500).json({ error: true, message: e.message });
    }
  });

  app.post("/api/generate-architecture", async (req, res) => {
    try {
      const { intent } = req.body;
      if (!intent) return res.status(400).json({ error: "Missing intent" });
      
      const result = await RecoveryExecutor.execute(
        "Architecture Generation",
        async () => {
          const resp = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: typeof intent === "string" ? intent : JSON.stringify(intent),
            config: {
              systemInstruction: "You are a Senior Software Architect. Convert the provided intent specification into a complete application architecture. Return ONLY valid JSON matching the schema.",
              responseMimeType: "application/json",
              responseSchema: architecturalSchema,
            }
          });
          return resp.text || "{}";
        },
        ArchitectureSchema,
        architecturalSchema,
        {}
      );
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: true, message: e.message });
    }
  });

  app.post("/api/generate-schema", async (req, res) => {
    try {
      const { architecture } = req.body;
      if (!architecture) return res.status(400).json({ error: "Missing architecture" });
      
      const result = await RecoveryExecutor.execute(
        "Database Schema Generation",
        async () => {
          const resp = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: typeof architecture === "string" ? architecture : JSON.stringify(architecture),
            config: {
              systemInstruction: "You are a Database Schema Generator. Generate a complete relational database schema. Return ONLY valid JSON matching the schema.",
              responseMimeType: "application/json",
              responseSchema: databaseSchemaSpec,
            }
          });
          return resp.text || "{}";
        },
        DatabaseSchema,
        databaseSchemaSpec,
        { tables: [] }
      );
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: true, message: e.message });
    }
  });

  app.post("/api/generate-api-schema", async (req, res) => {
    try {
      const { architecture, database } = req.body;
      if (!architecture || !database) return res.status(400).json({ error: "Missing architecture or database" });
      
      const result = await RecoveryExecutor.execute(
        "API Schema Generation",
        async () => {
          const payload = \`Architecture:\\n\${JSON.stringify(architecture)}\\n\\nDatabase:\\n\${JSON.stringify(database)}\`;
          const resp = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: payload,
            config: {
              systemInstruction: "You are an API Schema Generator. Generate production-ready REST API definitions. every entity must have CRUD, include validation, include auth requirements. Return ONLY valid JSON matching the schema.",
              responseMimeType: "application/json",
              responseSchema: apiSchemaSpec,
            }
          });
          return resp.text || "{}";
        },
        ApiSchema,
        apiSchemaSpec,
        { endpoints: [] }
      );
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: true, message: e.message });
    }
  });

  app.post("/api/generate-ui-schema", async (req, res) => {
    try {
      const { architecture } = req.body;
      if (!architecture) return res.status(400).json({ error: "Missing architecture" });
      
      const result = await RecoveryExecutor.execute(
        "UI Schema Generation",
        async () => {
          const payload = \`Architecture:\\n\${JSON.stringify(architecture)}\`;
          const resp = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: payload,
            config: {
              systemInstruction: "You are a UI Schema Generator. Generate a complete UI structure. Include pages, layouts, forms, tables, navigation, dashboards. Return ONLY valid JSON matching the schema.",
              responseMimeType: "application/json",
              responseSchema: uiSchemaSpec,
            }
          });
          return resp.text || "{}";
        },
        UiSchema,
        uiSchemaSpec,
        { pages: [], components: [], navigation: [] }
      );
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: true, message: e.message });
    }
  });

  app.post("/api/generate-auth-schema", async (req, res) => {
    try {
      const { architecture } = req.body;
      if (!architecture) return res.status(400).json({ error: "Missing architecture" });
      
      const result = await RecoveryExecutor.execute(
        "Auth Schema Generation",
        async () => {
          const payload = \`Architecture:\\n\${JSON.stringify(architecture)}\`;
          const resp = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: payload,
            config: {
              systemInstruction: "You are an Authentication and Authorization Generator. Generate roles, permissions, route protection, feature protection, premium access control. Return ONLY valid JSON matching the schema.",
              responseMimeType: "application/json",
              responseSchema: authSchemaSpec,
            }
          });
          return resp.text || "{}";
        },
        AuthSchema,
        authSchemaSpec,
        { roles: [], permissions: [], access_rules: [] }
      );
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: true, message: e.message });
    }
  });

  app.post("/api/repair-schema",`
);

fs.writeFileSync('server.ts', updatedCode);
