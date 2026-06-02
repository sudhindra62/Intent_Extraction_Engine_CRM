import fs from "fs";

let serverTsCode = fs.readFileSync("server.ts", "utf8");

if(!serverTsCode.includes("import { UnifiedGenerator }")) {
  serverTsCode = "import { UnifiedGenerator } from './src/unifiedGenerator';\nimport { QuotaManager } from './src/quotaManager';\n" + serverTsCode;
}

serverTsCode = serverTsCode.replace("const data = await metricsAggregator.getOverview();\n      const quota = QuotaManager.getStats();\n      Object.assign(data, { quota });", "const data = await metricsAggregator.getOverview();\n      const quota = await QuotaManager.getStats();\n      const currentProvider = quota.quota_remaining > 0 ? 'Gemini Primary' : 'Local Deterministic Mode';\n      const providerHealth = quota.quota_remaining > 0 ? 'Healthy' : 'Degraded';\n      const fallbackActivations = quota.failed_requests;\n      Object.assign(data, { quota: { ...quota, currentProvider, providerHealth, fallbackActivations } });");

const unifiedEndpoint = `
  app.post("/api/generate-all-schemas", async (req, res) => {
    try {
      const { prompt } = req.body;
      if (!prompt) return res.status(400).json({ error: "Missing prompt" });
      const result = await UnifiedGenerator.generateAll(prompt, ai);
      res.json({ success: true, ...result });
    } catch(err: any) {
      res.status(500).json({ error: true, message: err.message });
    }
  });
`;

if(!serverTsCode.includes("/api/generate-all-schemas")) {
  serverTsCode = serverTsCode.replace('app.post("/api/analyze-prompt",', unifiedEndpoint + 'app.post("/api/analyze-prompt",');
}

fs.writeFileSync("server.ts", serverTsCode);
