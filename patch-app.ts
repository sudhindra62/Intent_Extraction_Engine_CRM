import fs from 'fs';

let code = fs.readFileSync('src/App.tsx', 'utf8');

const regex = /\/\/\s*Analysis[\s\S]*?\/\/ Validate/;

const handlerCode = `// Analysis (unchanged since it hasn't been wrapped in RecoveryExecutor)
      addLog("Analyzing prompt...", "info");
      const analysisRes = await apiCall("/api/analyze-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: requirement }),
      });
      const analysis = await analysisRes.json();
      if (!analysisRes.ok) throw new Error(analysis.error);
      setAnalysisData(analysis.result);
      addLog("Prompt analysis completed.", "success");
      if (analysis.result?.clarification_needed || analysis.result?.conflict_detected) {
        addLog("Analysis flagged issues with the prompt. Proceeding with assumptions...", "error");
      }

      // Intent
      addLog("Extracting intent...", "info");
      const intentRes = await apiCall("/api/extract-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: requirement }),
      });
      const intent = await intentRes.json();
      intent.logs?.forEach((l: string) => addLog(l, "info"));
      if (!intent.success) throw new Error(JSON.stringify(intent.error));
      setIntentData(intent.data);
      addLog("Intent extraction completed.", "success");

      // Arch
      addLog("Generating architecture...", "info");
      const archRes = await apiCall("/api/generate-architecture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent: intent.data }),
      });
      const arch = await archRes.json();
      arch.logs?.forEach((l: string) => addLog(l, "info"));
      if (!arch.success) throw new Error(JSON.stringify(arch.error));
      setArchitectureData(arch.data);
      addLog("Architecture generated.", "success");

      // DB
      addLog("Generating database schema...", "info");
      const dbRes = await apiCall("/api/generate-schema", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ architecture: arch.data }),
      });
      const db = await dbRes.json();
      db.logs?.forEach((l: string) => addLog(l, "info"));
      if (!db.success) throw new Error(JSON.stringify(db.error));
      setSchemaData(db.data);
      addLog("Database schema generated.", "success");

      // API
      addLog("Generating API schema...", "info");
      const apiRes = await apiCall("/api/generate-api-schema", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          architecture: arch.data,
          database: db.data,
        }),
      });
      const api = await apiRes.json();
      api.logs?.forEach((l: string) => addLog(l, "info"));
      if (!api.success) throw new Error(JSON.stringify(api.error));
      setApiSchemaData(api.data);
      addLog("API schema generated.", "success");

      // UI
      addLog("Generating UI schema...", "info");
      const uiRes = await apiCall("/api/generate-ui-schema", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ architecture: arch.data }),
      });
      const ui = await uiRes.json();
      ui.logs?.forEach((l: string) => addLog(l, "info"));
      if (!ui.success) throw new Error(JSON.stringify(ui.error));
      setUiSchemaData(ui.data);
      addLog("UI schema generated.", "success");

      // Auth
      addLog("Generating Auth schema...", "info");
      const authRes = await apiCall("/api/generate-auth-schema", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ architecture: arch.data }),
      });
      const auth = await authRes.json();
      auth.logs?.forEach((l: string) => addLog(l, "info"));
      if (!auth.success) throw new Error(JSON.stringify(auth.error));
      setAuthSchemaData(auth.data);
      addLog("Auth schema generated.", "success");

      // Validate`;

let updatedCode = code.replace(regex, handlerCode);

updatedCode = updatedCode.replace(`      const payload = {
        intent: intent.result,
        architecture: arch.result,
        database: db.result,
        api: api.result,
        ui: ui.result,
        auth: auth.result,
      };`, `      const payload = {
        intent: intent.data,
        architecture: arch.data,
        database: db.data,
        api: api.data,
        ui: ui.data,
        auth: auth.data,
      };`);

fs.writeFileSync('src/App.tsx', updatedCode);
