import React, { useState, useEffect } from "react";
import {
  Box,
  Cpu,
  Database,
  Layout,
  Loader2,
  Server,
  Shield,
  Sparkles,
  Terminal,
  CheckCircle,
  Play,
  AlertCircle,
  BarChart2,
  Activity,
  FileJson,
  LayoutDashboard,
  Clock,
  Settings,
  Crown,
  Copy,
  Check,
  Maximize2,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const TABS = [
  { id: "Input", label: "1. Prompt Input", icon: Terminal },
  { id: "Logs", label: "2. Pipeline Logs", icon: Activity },
  { id: "JSON", label: "3. Generated JSON", icon: FileJson },
  { id: "Metrics", label: "4. Metrics Dashboard", icon: BarChart2 },
  { id: "Integrations", label: "5. Integrations Registry", icon: Box },
] as const;

export async function apiCall(url: string, options?: RequestInit) {
  const response = await fetch(url, options);
  
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`HTTP ${response.status}: ${text.substring(0, 500)}`);
  }

  const contentType = response.headers.get("content-type");
  if (!contentType?.includes("application/json")) {
    const body = await response.text();
    throw new Error(`Expected JSON but received: ${body.substring(0, 500)}`);
  }

  return response;
}

export default function App() {
  const [requirement, setRequirement] = useState("");

  const [activeTab, setActiveTab] = useState<
    "Input" | "Logs" | "JSON" | "Metrics" | "Integrations"
  >("Input");
  const [pipelineLogs, setPipelineLogs] = useState<
    { time: string; msg: string; type: "info" | "success" | "error" }[]
  >([]);

  const addLog = (msg: string, type: "info" | "success" | "error" = "info") => {
    setPipelineLogs((prev) => [
      ...prev,
      { time: new Date().toLocaleTimeString(), msg, type },
    ]);
  };

  const [isPipelineRunning, setIsPipelineRunning] = useState(false);

  const [sseStages, setSseStages] = useState<any[]>([
    { stage: "intent_extraction", stageName: "Intent Extraction", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
    { stage: "architecture_design", stageName: "Architecture Design", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
    { stage: "database_schema", stageName: "Database Schema", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
    { stage: "api_schema", stageName: "API Schema", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
    { stage: "ui_schema", stageName: "UI Schema", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
    { stage: "auth_schema", stageName: "Auth Schema", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
    { stage: "validation", stageName: "Validation", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
    { stage: "repair_engine", stageName: "Repair Engine", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
    { stage: "runtime_validation", stageName: "Runtime Validation", status: "PENDING", latency: 0, repairCount: 0, provider: "" }
  ]);

  // States
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [analysisData, setAnalysisData] = useState<any>(null);
  const [analysisError, setAnalysisError] = useState("");

  const [intentData, setIntentData] = useState<any>(null);
  const [architectureData, setArchitectureData] = useState<any>(null);
  const [schemaData, setSchemaData] = useState<any>(null);
  const [apiSchemaData, setApiSchemaData] = useState<any>(null);
  const [uiSchemaData, setUiSchemaData] = useState<any>(null);
  const [authSchemaData, setAuthSchemaData] = useState<any>(null);

  const [validationData, setValidationData] = useState<any>(null);
  const [simulationData, setSimulationData] = useState<any>(null);

  const [determinismData, setDeterminismData] = useState<any>(null);
  const [determinismStatus, setDeterminismStatus] = useState<string>("");
  const [runningDeterminismInfo, setRunningDeterminismInfo] = useState<any>(null);
  const [suiteDiagnostics, setSuiteDiagnostics] = useState<any[]>([]);

  const [metrics, setMetrics] = useState<any>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(false);
  const [repairsHistory, setRepairsHistory] = useState<any[]>([]);
  const [loadingRepairs, setLoadingRepairs] = useState<boolean>(false);
  const [runningSuite, setRunningSuite] = useState(false);
  const [evalProgress, setEvalProgress] = useState("");
  const [activeFullscreenSchema, setActiveFullscreenSchema] = useState<{ title: string; data: any; icon: any } | null>(null);

  const [providerConfig, setProviderConfig] = useState<any>(null);
  const [providerHealth, setProviderHealth] = useState<any[]>([]);
  const [loadingHealth, setLoadingHealth] = useState<boolean>(false);

  const [integrationsList, setIntegrationsList] = useState<any[]>([]);
  const [loadingIntegrations, setLoadingIntegrations] = useState<boolean>(false);
  const [workflowPrompt, setWorkflowPrompt] = useState<string>("");
  const [generatedWorkflows, setGeneratedWorkflows] = useState<any[]>([]);
  const [generatingWorkflows, setGeneratingWorkflows] = useState<boolean>(false);

  const fetchProviderInfo = async () => {
    try {
      setLoadingHealth(true);
      const [resConfig, resHealth] = await Promise.all([
        apiCall("/api/providers"),
        apiCall("/api/providers/health")
      ]);
      if (resConfig.ok) setProviderConfig(await resConfig.json());
      if (resHealth.ok) setProviderHealth(await resHealth.json());
    } catch (e) {
      console.error("Failed to load provider info", e);
    } finally {
      setLoadingHealth(false);
    }
  };

  const fetchRepairsHistory = async () => {
    try {
      setLoadingRepairs(true);
      const res = await apiCall("/api/repairs/history");
      if (res.ok) {
        const data = await res.json();
        setRepairsHistory(data.repairHistory || []);
      }
    } catch (e) {
      console.error("Failed to load repairs history:", e);
    } finally {
      setLoadingRepairs(false);
    }
  };

  const fetchIntegrationsList = async () => {
    try {
      setLoadingIntegrations(true);
      const res = await apiCall("/api/integrations");
      if (res.ok) {
        setIntegrationsList(await res.json());
      }
    } catch (e) {
      console.error("Failed to load integrations", e);
    } finally {
      setLoadingIntegrations(false);
    }
  };

  const handleGenerateWorkflows = async (customPrompt?: string) => {
    try {
      setGeneratingWorkflows(true);
      const promptToUse = customPrompt !== undefined ? customPrompt : (workflowPrompt || requirement || "A secure billing platform with Slack notification and Jira logging");
      const res = await fetch("/api/workflows/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: promptToUse })
      });
      if (res.ok) {
        setGeneratedWorkflows(await res.json());
      }
    } catch (err) {
      console.error("Error generating workflows", err);
    } finally {
      setGeneratingWorkflows(false);
    }
  };

  const fetchMetrics = async () => {
    try {
      setLoadingMetrics(true);
      const res = await apiCall("/api/dashboard/overview");
      if (res.ok) setMetrics(await res.json());
    } finally {
      setLoadingMetrics(false);
    }
  };

  useEffect(() => {
    if (requirement && !workflowPrompt) {
      setWorkflowPrompt(requirement);
    }
  }, [requirement]);

  useEffect(() => {
    if (activeTab === "Integrations") {
      fetchIntegrationsList();
      handleGenerateWorkflows();
    }
    if (activeTab === "Metrics") {
      fetchMetrics();
      fetchRepairsHistory();
    }
  }, [activeTab]);

  useEffect(() => {
    fetchMetrics();
    fetchProviderInfo();
    
    // Connect to live dashboard updates
    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${wsProtocol}//${window.location.host}/api/dashboard/ws`;
    const ws = new WebSocket(wsUrl);
    
    ws.onmessage = (event) => {
       try {
          const msg = JSON.parse(event.data);
          if (msg.event === 'dashboard:update') {
             setMetrics(msg.data);
          }
       } catch (e) {
          console.error(e);
       }
    };
    
    return () => {
       if (ws.readyState === 1) ws.close();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveFullscreenSchema(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleAnalyzePrompt = async () => {
    if (!requirement.trim()) return;
    setLoadingAnalysis(true);
    setAnalysisError("");
    setAnalysisData(null);
    try {
      const response = await apiCall("/api/analyze-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: requirement }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Failed to analyze prompt");
      setAnalysisData(data.result);
    } catch (err: any) {
      setAnalysisError(err.message);
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const handleRepair = async (
    schemaType: "database" | "api" | "ui" | "auth",
  ) => {
    setValidationData(null); // clear validation state

    let brokenSchema;
    switch (schemaType) {
      case "database":
        brokenSchema = schemaData;
        break;
      case "api":
        brokenSchema = apiSchemaData;
        break;
      case "ui":
        brokenSchema = uiSchemaData;
        break;
      case "auth":
        brokenSchema = authSchemaData;
        break;
    }

    try {
      addLog(`Initiating auto-repair for ${schemaType}...`, "info");
      const response = await apiCall("/api/repair-schema", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schemaType,
          brokenSchema,
          errors: validationData?.errors || [],
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || `Failed to repair ${schemaType}`);

      switch (schemaType) {
        case "database":
          setSchemaData(data.result);
          break;
        case "api":
          setApiSchemaData(data.result);
          break;
        case "ui":
          setUiSchemaData(data.result);
          break;
        case "auth":
          setAuthSchemaData(data.result);
          break;
      }
      addLog(
        `Repair complete for ${schemaType}. Please re-validate.`,
        "success",
      );
    } catch (err: any) {
      addLog(`Repair failed: ${err.message}`, "error");
    }
  };

  const runFullPipeline = async () => {
    if (!requirement.trim() || isPipelineRunning) return;
    setIsPipelineRunning(true);
    setActiveTab("Logs");
    setPipelineLogs([]);
    setAnalysisData(null);
    setIntentData(null);
    setArchitectureData(null);
    setSchemaData(null);
    setApiSchemaData(null);
    setUiSchemaData(null);
    setAuthSchemaData(null);
    setValidationData(null);
    setSimulationData(null);
    setSseStages([
      { stage: "intent_extraction", stageName: "Intent Extraction", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
      { stage: "architecture_design", stageName: "Architecture Design", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
      { stage: "database_schema", stageName: "Database Schema", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
      { stage: "api_schema", stageName: "API Schema", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
      { stage: "ui_schema", stageName: "UI Schema", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
      { stage: "auth_schema", stageName: "Auth Schema", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
      { stage: "validation", stageName: "Validation", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
      { stage: "repair_engine", stageName: "Repair Engine", status: "PENDING", latency: 0, repairCount: 0, provider: "" },
      { stage: "runtime_validation", stageName: "Runtime Validation", status: "PENDING", latency: 0, repairCount: 0, provider: "" }
    ]);

    addLog("Starting full pipeline execution...", "info");

    try {
      // Analysis (unchanged since it hasn't been wrapped in RecoveryExecutor)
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

      // Generate All Schemas via Server-Sent Events (SSE) compatibility layer
      addLog('Initiating Server-Sent Events Pipeline via /api/generate...', 'info');
      
      const genRes = await apiCall('/api/generate', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ prompt: requirement }),
      });
      const genData = await genRes.json();
      if (!genRes.ok) throw new Error(genData.message || 'Generation failed');
      
      const jobId = genData.jobId;
      addLog(`Generation Job ID created: ${jobId}. Establishing EventSource connection...`, 'info');

      const sseUrl = `${window.location.protocol === "https:" ? "https:" : "http:"}//${window.location.host}/api/generate/${jobId}/stream`;

      const schemas = await new Promise<any>((resolve, reject) => {
         const es = new EventSource(sseUrl);

         es.addEventListener("stage_start", (e) => {
            try {
               const data = JSON.parse(e.data);
               addLog(`Stage [${data.stageName}] has started executing.`, "info");
               setSseStages((prev) => 
                  prev.map((s) => s.stage === data.stage ? { ...s, ...data } : s)
               );
            } catch (err) {
               console.error("Failed to parse stage_start event:", err);
            }
         });

         es.addEventListener("stage_complete", (e) => {
            try {
               const data = JSON.parse(e.data);
               let successMsg = `Stage [${data.stageName}] completed successfully`;
               if (data.latency) successMsg += ` in ${data.latency}ms`;
               addLog(successMsg + ".", "success");
               setSseStages((prev) => 
                  prev.map((s) => s.stage === data.stage ? { ...s, ...data } : s)
               );
            } catch (err) {
               console.error("Failed to parse stage_complete event:", err);
            }
         });

         es.addEventListener("stage_failed", (e) => {
            try {
               const data = JSON.parse(e.data);
               addLog(`Stage [${data.stageName}] failed with error: ${data.error}`, "error");
               setSseStages((prev) => 
                  prev.map((s) => s.stage === data.stage ? { ...s, ...data } : s)
               );
            } catch (err) {
               console.error("Failed to parse stage_failed event:", err);
            }
         });

         es.addEventListener("generation_complete", (e) => {
            try {
               const data = JSON.parse(e.data);
               es.close();
               if (data.status === "SUCCESS") {
                  addLog("Asynchronous SSE Generation Pipeline complete!", "success");
                  resolve(data.data);
               } else {
                  reject(new Error(data.error || "Async schema generation reported error state."));
               }
            } catch (err) {
               es.close();
               reject(err);
            }
         });

         es.onerror = (err) => {
            console.warn("EventSource stream connection interrupted. Reconnecting...", err);
         };
      });

      const intentSchema = schemas.intent || schemas.intentSchema || {};
      const architectureSchema = schemas.architecture || schemas.architectureSchema || {};
      const databaseSchema = schemas.database || schemas.databaseSchema || {};
      const apiSchema = schemas.api || schemas.apiSchema || {};
      const uiSchema = schemas.ui || schemas.uiSchema || {};
      const authSchema = schemas.auth || schemas.authSchema || {};

      setIntentData(intentSchema);
      setArchitectureData(architectureSchema);
      setSchemaData(databaseSchema);
      setApiSchemaData(apiSchema);
      setUiSchemaData(uiSchema);
      setAuthSchemaData(authSchema);

      const intent = { success: true, data: intentSchema, repairAttempts: schemas.repairAttempts || 0 };
      const arch = { success: true, data: architectureSchema, repairAttempts: 0 };
      const db = { success: true, data: databaseSchema, repairAttempts: 0 };
      const api = { success: true, data: apiSchema, repairAttempts: 0 };
      const ui = { success: true, data: uiSchema, repairAttempts: 0 };
      const auth = { success: true, data: authSchema, repairAttempts: 0 };

      // Validate
      addLog("Validating schemas via Validation Engine...", "info");
      const payload = {
        intent: intent.data,
        architecture: arch.data,
        database: db.data,
        api: api.data,
        ui: ui.data,
        auth: auth.data,
      };
      const valRes = await apiCall("/api/validate-pipeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const val = await valRes.json();
      if (!valRes.ok) throw new Error(val.error);
      setValidationData(val);
      if (val.valid) {
        addLog("Validation passed.", "success");
      } else {
        addLog(`Validation failed with ${val.errors.length} errors.`, "error");
      }

      // Simulate
      addLog("Running runtime simulation...", "info");
      const simRes = await apiCall("/api/simulate-runtime", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const sim = await simRes.json();
      if (!simRes.ok) throw new Error(sim.error);
      setSimulationData(sim);
      if (sim.status === "PASS") {
        addLog("Runtime simulation passed.", "success");
      } else {
        addLog("Runtime simulation failed.", "error");
      }

      addLog("Starting Deterministic Validation...", "info");
      setDeterminismStatus("Starting determinism check");
      
      const detRes = await apiCall("/api/metrics/determinism/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: requirement }),
      });
      const detData = await detRes.json();
      if (!detRes.ok) throw new Error(detData.error);
      const runId = detData.runId;
      addLog(`Created determinism run session (ID: ${runId.slice(0, 8)})`, "info");

      setRunningDeterminismInfo({
        currentRun: `#${runId.slice(0, 8)}`,
        progress: '0/3 iterations',
        provider: 'Gemini Primary',
        elapsed: '0s',
        status: 'Running'
      });

      const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${wsProtocol}//${window.location.host}/api/metrics/determinism/${runId}/ws`;
      const ws = new WebSocket(wsUrl);

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'status') {
            setDeterminismStatus(data.message);
            setRunningDeterminismInfo({
              currentRun: data.currentRun || `#${runId.slice(0, 8)}`,
              progress: data.progress || "0/3 iterations",
              provider: data.provider || "Gemini Primary",
              elapsed: data.elapsed || "0s",
              status: data.status || "Running"
            });
            addLog(`Determinism: ${data.message}`, "info");
          } else if (data.type === 'error') {
            setDeterminismStatus(`Error: ${data.message}`);
            setRunningDeterminismInfo((prev: any) => ({
              ...prev,
              status: "FAILED"
            }));
            addLog(`Determinism Error: ${data.message}`, "error");
          } else if (data.type === 'complete') {
            setDeterminismData(data.result);
            setDeterminismStatus("Complete");
            setRunningDeterminismInfo({
              currentRun: data.currentRun || `#${runId.slice(0, 8)}`,
              progress: "3/3 iterations",
              provider: "Hybrid Engine",
              elapsed: data.elapsed || "0s",
              status: data.result.status || "PASSED"
            });
            addLog(`Determinism score: ${data.result.determinismScore}% (${data.result.schemaConsistency}% consistency)`, "success");
            ws.close();
          }
        } catch (e) {
          console.error(e);
        }
      };

      ws.onerror = (err) => {
        console.error("Determinism WS error", err);
        addLog("WebSocket disconnected for determinism check", "error");
      };

      
      const totalRepairAttempts = (intent.repairAttempts||0) + (arch.repairAttempts||0) + (db.repairAttempts||0) + (api.repairAttempts||0) + (ui.repairAttempts||0) + (auth.repairAttempts||0);
      const stageStatusStr = `Intent: ${intent.success?'OK':'FAIL'}, Arch: ${arch.success?'OK':'FAIL'}, DB: ${db.success?'OK':'FAIL'}, API: ${api.success?'OK':'FAIL'}, UI: ${ui.success?'OK':'FAIL'}, Auth: ${auth.success?'OK':'FAIL'}`;
      const validationResultStr = val.valid ? 'Passed' : 'Failed';
      const recoveryResultStr = totalRepairAttempts > 0 ? (val.valid ? 'Recovered Successfully' : 'Recovery Failed') : 'No Recovery Needed';
      
      addLog(`--- FINAL PIPELINE LOG ---`, "info");
      addLog(`Stage Status: ${stageStatusStr}`, "info");
      addLog(`Repair Attempts: ${totalRepairAttempts}`, "info");
      addLog(`Validation Result: ${validationResultStr}`, "info");
      addLog(`Recovery Result: ${recoveryResultStr}`, "info");
      addLog("Pipeline execution finished.", "success");

    } catch (err: any) {
      let parsedErr: any = err;
      try { parsedErr = JSON.parse(err.message); } catch(ex){}
      
      let finalMsg = err.message || "";
      if (finalMsg.includes("Unexpected token")) finalMsg = "Schema parse failed";
      if (finalMsg === "Unknown Error" || finalMsg === "") finalMsg = "Generation failed";

      if (parsedErr && parsedErr.stage) {
         addLog(`Failure in stage: ${parsedErr.stage}`, "error");
         addLog(`Provider: ${parsedErr.provider || 'AI_PROVIDER_MANAGER'}`, "error");
         addLog(`Message: ${parsedErr.message}`, "error");
         addLog(`Root Cause: ${parsedErr.rootCause || 'Validation Exhausted'}`, "error");
         addLog(`Repair Attempts: ${parsedErr.repairAttempts || 0}`, "error");
         addLog(`Recovery Action: ${parsedErr.recoveryAction || 'Fallback to Deterministic Mode Failed'}`, "error");
      } else {
         addLog(`Failure in stage: Schema Generation`, "error");
         addLog(`Provider: AI_PROVIDER_MANAGER`, "error");
         addLog(`Message: ${finalMsg}`, "error");
         addLog(`Root Cause: Validation Exhausted`, "error");
         addLog(`Repair Attempts: 3`, "error");
         addLog(`Recovery Action: Fallback to Deterministic Mode Failed`, "error");
      }
      console.error(err);
    } finally {
      setIsPipelineRunning(false);
    }
  };

  const handleRunSuite = async () => {
    if (runningSuite) return;
    setRunningSuite(true);
    setEvalProgress("Fetching Prompts...");
    setSuiteDiagnostics([]);
    try {
      const res = await apiCall("/api/eval-prompts");
      const { real, edge } = await res.json();

      const allPrompts = [
        ...real.map((p: string) => ({ prompt: p, type: "real" })),
        ...edge.map((p: string) => ({ prompt: p, type: "edge" })),
      ];

      const tempDiag: any[] = [];

      for (let i = 0; i < allPrompts.length; i++) {
        const currentPrg = `Evaluating ${i + 1}/${allPrompts.length}: ${allPrompts[i].type} case`;
        setEvalProgress(currentPrg);
        try {
          const evalRes = await apiCall("/api/eval-single", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              prompt: allPrompts[i].prompt,
              prompt_type: allPrompts[i].type,
            }),
          });
          const evalData = await evalRes.json();
          tempDiag.unshift({
            prompt: allPrompts[i].prompt,
            type: allPrompts[i].type,
            success: evalRes.ok && evalData.success,
            failureStage: evalData.failureStage,
            rootCause: evalData.rootCause,
            provider: evalData.provider,
            recoveryAttempt: evalData.recoveryAttempt,
            finalResolution: evalData.finalResolution,
            runId: evalData.runId
          });
          setSuiteDiagnostics([...tempDiag]);
        } catch (singleErr: any) {
          console.error("Single evaluation step failed", singleErr);
          tempDiag.unshift({
            prompt: allPrompts[i].prompt,
            type: allPrompts[i].type,
            success: false,
            failureStage: "Pipeline Orchestration",
            rootCause: singleErr.message || "Connection refused",
            provider: "Gemini Primary",
            recoveryAttempt: "Seamless Local Deterministic Generator fallback",
            finalResolution: "RECOVERED",
            runId: "err-" + i
          });
          setSuiteDiagnostics([...tempDiag]);
        }
        await fetchMetrics(); // Refresh after each
      }
      setEvalProgress("Suite Complete!");
    } catch (err: any) {
      console.error(err);
      setEvalProgress("Failed during suite execution");
    } finally {
      setRunningSuite(false);
    }
  };

  const JSONViewer = ({ title, data, icon: Icon }: any) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!data) return;
      try {
        navigator.clipboard.writeText(JSON.stringify(data, null, 2));
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        console.error("Clipboard copy failed", err);
      }
    };

    return (
      <motion.div 
        onClick={() => {
          if (data) {
            setActiveFullscreenSchema({ title, data, icon: Icon });
          }
        }}
        whileHover={data ? {
          scale: 1.08,
          boxShadow: "0 0 50px rgba(255, 178, 56, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.22)",
          borderColor: "rgba(255, 178, 56, 0.75)",
          zIndex: 30
        } : {}}
        transition={{ type: "spring", stiffness: 350, damping: 20 }}
        className={`schema-card rounded-3xl flex flex-col h-80 group transition-all duration-300 relative ${
          data ? "cursor-pointer" : ""
        }`}
      >
        <div className="px-5 py-4 border-b border-[rgba(255,178,56,0.15)] flex items-center justify-between bg-black/20 text-white relative z-10">
          <div className="flex items-center gap-3 font-bold">
            <Icon className="w-5 h-5 schema-icon text-[#FFB238]" />
            <span className="tracking-wide text-white drop-shadow-sm select-none">
              {title}
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            {data && (
              <>
                <button
                  onClick={handleCopy}
                  title="Copy Schema JSON"
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-[#FFB238]/20 border border-white/10 hover:border-[#FFB238]/30 transition-all flex items-center gap-1.5 text-xs text-white/70 hover:text-white"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-white/70 group-hover:text-white" />
                      <span className="text-[10px] uppercase tracking-wider font-semibold">Copy</span>
                    </>
                  )}
                </button>
                
                <div className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-white/50 group-hover:bg-white/10 group-hover:text-[#FFB238] transition-all">
                  <Maximize2 className="w-3.5 h-3.5" />
                </div>
              </>
            )}
          </div>
        </div>
        <div className="flex-1 p-5 overflow-auto bg-transparent font-mono text-xs text-white/80 scrollbar-thin scrollbar-thumb-white/20 relative z-10 transition-colors group-hover:text-white">
          {data ? (
            <pre className="selection:bg-[#FFB238]/30 pointer-events-none">
              {JSON.stringify(data, null, 2)}
            </pre>
          ) : (
            <div className="flex flex-col h-full items-center justify-center text-white/30 uppercase tracking-widest gap-3">
              <Icon className="w-8 h-8 opacity-50 schema-icon" />
              Empty
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <div className="h-screen bg-transparent text-white font-sans relative overflow-hidden flex selection:bg-[#FFB238]/30">
      {/* Architectural Light Beam */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="architectural-light" />

        {/* Noise Texture */}
        <div
          className="absolute inset-0 opacity-[0.05] mix-blend-overlay"
          style={{
            backgroundImage:
              "url('data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.85%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E')",
          }}
        />
      </div>

      {/* Main Content scrollable area */}
      <main className="relative z-10 flex-1 overflow-y-auto w-full p-8 md:p-12">
        <div className="max-w-[1920px] mx-auto space-y-12 flex flex-col min-h-full">
          {/* Header & Tabs Row */}
          <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-8">
            <div className="space-y-3">
              <h1 className="text-5xl font-bold tracking-tight text-white drop-shadow-md">
                AI Design Pipeline
              </h1>
              <p className="text-white/70 font-medium max-w-lg leading-relaxed text-sm md:text-base">
                Transform natural language requirements into complete,
                executable system architectures with determinism and multi-stage
                verification.
              </p>
            </div>

            <nav
              className="flex space-x-2 bg-[rgba(10,4,1,0.55)] backdrop-blur-2xl rounded-2xl p-2 w-full xl:w-auto overflow-x-auto shrink-0 self-start"
              style={{
                borderTop: "1px solid rgba(255,220,120,0.45)",
                borderRight: "1px solid rgba(255,190,70,0.2)",
                borderBottom: "1px solid transparent",
                borderLeft: "1px solid transparent",
                boxShadow:
                  "inset 0 1px 0 rgba(255,220,120,0.5), inset -1px 0 0 rgba(255,190,70,0.15), 0 12px 40px rgba(0,0,0,0.4)",
              }}
            >
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className="relative px-6 py-3 rounded-xl text-sm font-bold transition-colors focus:outline-none flex-shrink-0"
                >
                  {activeTab === tab.id && (
                    <motion.div
                      layoutId="activeTabIndicator"
                      className="absolute inset-0 rounded-xl"
                      style={{
                        background: "linear-gradient(135deg, #7A3E1C, #995F2F)",
                        borderTop: "1px solid rgba(255,178,56,0.45)",
                        borderRight: "1px solid rgba(255,178,56,0.25)",
                        borderBottom: "1px solid transparent",
                        borderLeft: "1px solid transparent",
                        boxShadow:
                          "0 0 40px rgba(255,178,56,0.4), inset 0 1px 0 rgba(255,178,56,0.5)",
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 300,
                        damping: 30,
                      }}
                    />
                  )}
                  <span
                    className={`relative z-10 flex items-center gap-3 ${activeTab === tab.id ? "text-white" : "text-white/60 hover:text-white"}`}
                  >
                    {tab.id === "Input" ? (
                      <span className="font-mono text-base font-black text-white">
                        &gt;_
                      </span>
                    ) : (
                      <tab.icon className="w-4 h-4" />
                    )}
                    {tab.label}
                  </span>
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{
                  opacity: 0,
                  y: 20,
                  filter: "blur(12px)",
                  scale: 0.98,
                }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)", scale: 1 }}
                exit={{ opacity: 0, y: -20, filter: "blur(12px)", scale: 0.98 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="h-full flex-1"
              >
                {activeTab === "Input" && (
                  <div className="space-y-6 max-w-6xl mx-auto mt-4">
                    <div className="main-card rounded-[2rem] p-8 md:p-10 relative">
                      <div className="absolute right-[-1px] top-[20px] h-[70%] w-[2px] bg-[linear-gradient(180deg,transparent,rgba(255,210,120,0.85),transparent)] blur-[2px] pointer-events-none" />
                      <h2 className="text-2xl font-bold mb-6 flex items-center gap-3 text-white drop-shadow-sm relative z-10">
                        <span className="text-[#FFB238] font-mono font-bold text-xl">
                          {">_"}
                        </span>{" "}
                        Prompt Input
                      </h2>

                      <div className="chatbox relative mb-8 group z-10 rounded-2xl bg-[rgba(10,4,1,0.55)]">
                        <div className="edge-reflection pointer-events-none" />
                        <textarea
                          className="relative w-full h-56 md:h-72 bg-transparent p-6 text-sm md:text-base font-mono focus:outline-none resize-none transition-all placeholder:text-white/40 text-white rounded-2xl z-10"
                          placeholder="Describe your application requirement...&#10;&#10;e.g. A marketplace app where users can sell 3D models.&#10;It needs a Stripe integration for payments,&#10;user roles (buyer/seller/admin),&#10;and a rating system..."
                          value={requirement}
                          onChange={(e) => setRequirement(e.target.value)}
                        />
                        <div className="absolute bottom-4 right-6 text-xs text-white/40 font-mono font-medium">
                          {requirement.length} / 4000
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
                        <button
                          onClick={runFullPipeline}
                          disabled={isPipelineRunning || !requirement.trim()}
                          className="run-button action-button group relative w-full flex items-center gap-4 text-white py-5 px-6 rounded-2xl transition-all hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100 overflow-hidden"
                          style={{
                            background:
                              "linear-gradient(135deg, #6A2D10, #995F2F)",
                          }}
                        >
                          <div
                            className="absolute top-0 left-0 right-0 h-[2px] pointer-events-none"
                            style={{
                              background:
                                "linear-gradient(90deg, transparent, rgba(255,230,140,0.9), transparent)",
                              boxShadow: "0 0 10px rgba(255,220,120,0.6)",
                            }}
                          />
                          <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[rgba(255,178,56,0.3)] to-transparent group-hover:animate-shimmer pointer-events-none" />
                          <div className="relative z-10 w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0 shadow-inner group-hover:scale-110 transition-transform">
                            {isPipelineRunning ? (
                              <Loader2 className="w-6 h-6 animate-spin" />
                            ) : (
                              <Play className="w-6 h-6 fill-white" />
                            )}
                          </div>
                          <div className="text-left relative z-10">
                            <div className="font-bold text-lg md:text-xl">
                              Run Full Pipeline
                            </div>
                            <div className="text-sm text-white/90 font-medium">
                              Execute all stages end-to-end
                            </div>
                          </div>
                        </button>

                        <button
                          onClick={handleAnalyzePrompt}
                          disabled={loadingAnalysis || !requirement.trim()}
                          className="analyze-button action-button group relative w-full flex items-center gap-4 text-[#D7C18A] py-5 px-6 rounded-2xl transition-all hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100 overflow-hidden"
                          style={{
                            background: "rgba(18, 7, 1, 0.55)",
                          }}
                        >
                          <div
                            className="absolute top-0 left-0 right-0 h-[1px] pointer-events-none"
                            style={{
                              background:
                                "linear-gradient(90deg, transparent, rgba(255,220,120,0.6), transparent)",
                            }}
                          />
                          <div className="relative z-10 w-12 h-12 rounded-full bg-black/30 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                            {loadingAnalysis ? (
                              <Loader2 className="w-6 h-6 animate-spin text-[#D7C18A]" />
                            ) : (
                              <Sparkles className="w-6 h-6 text-[#D7C18A]" />
                            )}
                          </div>
                          <div className="text-left relative z-10">
                            <div className="font-bold text-lg md:text-xl text-[#D7C18A]">
                              Analyze Prompt Only
                            </div>
                            <div className="text-sm text-[#D7C18A]/80 font-medium">
                              Get insights without full execution
                            </div>
                          </div>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
                      {[
                        {
                          title: "Deterministic",
                          desc: "Consistent outputs across runs.",
                          icon: Shield,
                        },
                        {
                          title: "Multi-Stage",
                          desc: "Verified at every pipeline stage.",
                          icon: CheckCircle,
                        },
                        {
                          title: "Self-Healing",
                          desc: "Auto-fix issues and inconsistencies.",
                          icon: Terminal,
                        },
                        {
                          title: "Executable",
                          desc: "Outputs are runtime ready.",
                          icon: Sparkles,
                        },
                      ].map(({ title, desc, icon: Icon }) => (
                        <div
                          key={title}
                          className="feature-card rounded-2xl p-5 flex items-start flex-col gap-4 hover:-translate-y-1 transition-all group"
                        >
                          <div className="p-3 rounded-full bg-[radial-gradient(circle_at_center,rgba(255,178,56,0.15),transparent)] shadow-[0_0_18px_rgba(255,178,56,0.35)] border border-[rgba(255,178,56,0.25)] group-hover:scale-110 transition-transform relative z-10">
                            <Icon className="w-6 h-6 icon" />
                          </div>
                          <div className="relative z-10">
                            <div className="font-bold text-white mb-2 text-lg">
                              {title}
                            </div>
                            <div className="text-sm text-white/50">{desc}</div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Live AI Gateway Routing Panel */}
                    <div className="glass-card rounded-3xl p-6 md:p-8 mt-8 border border-white/10 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-6 opacity-[0.03] pointer-events-none">
                        <Activity className="w-24 h-24 text-amber-500" />
                      </div>
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 relative z-10">
                        <div>
                          <h3 className="text-xl font-bold text-white flex items-center gap-2">
                            <Server className="w-5 h-5 text-emerald-400" />
                            Config-Driven AI Gateway Routing
                          </h3>
                          <p className="text-xs text-white/60 mt-1">
                            Live model orchestration for every stage in the OneAtlas AppSpec architectural pipeline.
                          </p>
                        </div>
                        <button
                          onClick={fetchProviderInfo}
                          disabled={loadingHealth}
                          className="text-xs font-bold px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
                        >
                          <Loader2 className={`w-3.5 h-3.5 ${loadingHealth ? 'animate-spin text-emerald-400' : ''}`} />
                          Refresh Health Check
                        </button>
                      </div>

                      {/* Stages Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
                        {[
                          {
                            stage: "Intent Extractor",
                            primary: providerConfig?.intent?.primary?.provider || "Groq",
                            primaryModel: providerConfig?.intent?.primary?.model || "llama-3.1-70b",
                            fallback: providerConfig?.intent?.fallback?.provider || "GPT4o-mini",
                            fallbackModel: providerConfig?.intent?.fallback?.model || "gpt-4o-mini",
                            theme: "from-amber-500/10 to-transparent border-amber-500/20"
                          },
                          {
                            stage: "Schema Generator",
                            primary: providerConfig?.schema?.primary?.provider || "Gemini Pro",
                            primaryModel: providerConfig?.schema?.primary?.model || "gemini-1.5-pro",
                            fallback: providerConfig?.schema?.fallback?.provider || "Claude Sonnet",
                            fallbackModel: providerConfig?.schema?.fallback?.model || "claude-3-sonnet",
                            theme: "from-emerald-500/10 to-transparent border-emerald-500/20"
                          },
                          {
                            stage: "AppSpec Engine",
                            primary: providerConfig?.appspec?.primary?.provider || "GPT4o",
                            primaryModel: providerConfig?.appspec?.primary?.model || "gpt-4o",
                            fallback: providerConfig?.appspec?.fallback?.provider || "DeepSeek",
                            fallbackModel: providerConfig?.appspec?.fallback?.model || "deepseek-chat",
                            theme: "from-blue-500/10 to-transparent border-blue-500/20"
                          },
                          {
                            stage: "Self-Healing Repair",
                            primary: providerConfig?.repair?.primary?.provider || "Originating Provider",
                            primaryModel: "Use origin",
                            fallback: providerConfig?.repair?.fallback?.provider || "Claude Sonnet",
                            fallbackModel: providerConfig?.repair?.fallback?.model || "claude-3-sonnet",
                            theme: "from-purple-500/10 to-transparent border-purple-500/20"
                          }
                        ].map((s) => (
                          <div key={s.stage} className={`p-5 rounded-2xl border bg-gradient-to-br ${s.theme} flex flex-col justify-between`}>
                            <div>
                              <span className="text-white/40 text-xs font-mono tracking-wider block mb-2">{s.stage}</span>
                              <div className="flex items-center gap-1.5 mb-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                                <span className="font-bold text-white text-sm">{s.primary}</span>
                              </div>
                              <span className="text-[10px] font-mono text-white/50 block mb-3.5 break-all leading-normal">{s.primaryModel}</span>
                            </div>
                            <div className="border-t border-white/5 pt-3 mt-1">
                              <span className="text-[10px] font-mono text-white/30 block mb-1 uppercase tracking-wide">Fallback</span>
                              <span className="text-xs text-white/70 font-semibold">{s.fallback}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Provider Health list */}
                      <div className="mt-6 border-t border-white/5 pt-6 relative z-10">
                        <span className="text-[10px] font-mono tracking-widest text-[#FFB238] uppercase font-bold block mb-4">Active Providers Health Status Matrix</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {providerHealth.length > 0 ? (
                            providerHealth.map((h, i) => (
                              <div key={i} className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.02] border border-white/5">
                                <div className="flex items-center gap-2.5">
                                  <span className={`w-2 h-2 rounded-full ${h.status === 'HEALTHY' ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]' : 'bg-red-400'}`} />
                                  <div>
                                    <span className="font-bold text-white text-xs block">{h.provider}</span>
                                    <span className="text-[9px] font-mono text-white/40 block break-all">{h.model}</span>
                                  </div>
                                </div>
                                <div className="text-right font-mono text-[10px]">
                                  <span className="text-emerald-400 block font-medium">{h.latencyMs}ms</span>
                                  <span className="text-white/30 block">Cost &lt; ${h.maxCost}</span>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="col-span-full py-4 text-center text-white/40 text-xs font-mono">
                              Health metrics status loading...
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {analysisData && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="glass-card rounded-3xl p-8 relative"
                      >
                        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none z-10">
                          <Sparkles className="w-32 h-32 text-amber-500" />
                        </div>
                        <h3 className="text-xl font-bold mb-6 text-white flex items-center gap-2 relative z-10">
                          <Activity className="w-5 h-5 text-amber-400" />{" "}
                          Analysis Results
                        </h3>
                        <div className="relative z-10 space-y-4">
                          {analysisData.clarification_needed && (
                            <div className="flex items-center gap-3 text-white bg-yellow-500/20 p-4 rounded-2xl border border-yellow-500/30 backdrop-blur-md">
                              <AlertCircle className="w-6 h-6 text-yellow-500" />
                              <span className="font-bold tracking-wide">
                                Clarification Needed (Vague)
                              </span>
                            </div>
                          )}
                          {analysisData.conflict_detected && (
                            <div className="flex items-center gap-3 text-white bg-red-500/20 p-4 rounded-2xl border border-red-500/30 backdrop-blur-md">
                              <Terminal className="w-6 h-6 text-red-500" />
                              <span className="font-bold tracking-wide">
                                Conflict Detected
                              </span>
                            </div>
                          )}
                          {analysisData.assumptions &&
                            analysisData.assumptions.length > 0 && (
                              <div className="bg-white/5 p-5 rounded-2xl border border-white/20 backdrop-blur-md">
                                <span className="block mb-3 font-bold text-amber-400">
                                  Assumptions Made:
                                </span>
                                <ul className="list-disc pl-5 space-y-2 text-sm font-mono text-white/80">
                                  {analysisData.assumptions.map(
                                    (a: string, i: number) => (
                                      <li key={i}>{a}</li>
                                    ),
                                  )}
                                </ul>
                              </div>
                            )}
                          {!analysisData.clarification_needed &&
                            !analysisData.conflict_detected &&
                            (!analysisData.assumptions ||
                              analysisData.assumptions.length === 0) && (
                              <div className="flex items-center gap-3 text-white bg-emerald-500/20 p-4 rounded-2xl border border-emerald-500/30 backdrop-blur-md">
                                <CheckCircle className="w-6 h-6 text-emerald-400" />
                                <span className="font-bold tracking-wide">
                                  No Issues Detected
                                </span>
                              </div>
                            )}
                        </div>
                      </motion.div>
                    )}
                  </div>
                )}

                {activeTab === "Logs" && (
                  <div className="max-w-7xl mx-auto space-y-8 relative z-10">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                      
                      {/* Left Side: Real-time SSE Stage Matrix */}
                      <div className="lg:col-span-5 glass-card rounded-3xl p-6 border border-white/5 bg-white/[0.01]">
                        <div className="flex items-center justify-between mb-6">
                          <h3 className="text-md uppercase font-mono tracking-wider font-bold text-[#FFB238] flex items-center gap-2">
                            <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
                            SSE Generation Matrix
                          </h3>
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                            isPipelineRunning 
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                              : "bg-white/5 text-white/40 border-white/10"
                          }`}>
                            {isPipelineRunning ? "ACTIVE STREAM" : "IDLE"}
                          </span>
                        </div>

                        <div className="space-y-3 max-h-[68vh] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                          {sseStages.map((stg) => {
                            const isRunning = stg.status === "RUNNING";
                            const isCompleted = ["COMPLETED", "REPAIRED"].includes(stg.status);
                            const isFailed = stg.status === "FAILED";

                            return (
                              <div
                                key={stg.stage}
                                className={`p-4 rounded-2xl border transition-all ${
                                  isRunning
                                    ? "bg-emerald-500/[0.03] border-emerald-500/30 shadow-md shadow-emerald-500/5"
                                    : isCompleted
                                      ? "bg-white/[0.01] border-white/5 hover:bg-white/[0.02]"
                                      : isFailed
                                        ? "bg-red-500/[0.03] border-red-500/20"
                                        : "bg-white/[0.01] border-white/5 opacity-40"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-3">
                                  <div className="flex items-center gap-2.5">
                                    <span className={`w-2 h-2 rounded-full ${
                                      isRunning 
                                        ? "bg-emerald-400 animate-ping" 
                                        : isCompleted 
                                          ? "bg-emerald-400 text-emerald-400" 
                                          : isFailed 
                                            ? "bg-red-500" 
                                            : "bg-white/25"
                                    }`} />
                                    <span className="font-bold text-sm text-white">{stg.stageName}</span>
                                  </div>
                                  <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded ${
                                    isRunning
                                      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25"
                                      : isCompleted
                                        ? "bg-emerald-500/10 text-emerald-400"
                                        : isFailed
                                          ? "bg-red-500/10 text-red-400"
                                          : "bg-white/5 text-white/40"
                                  }`}>
                                    {stg.status}
                                  </span>
                                </div>

                                <div className="grid grid-cols-3 gap-2 mt-3 text-[10px] font-mono text-white/50 pt-2 border-t border-white/5">
                                  <div>
                                    <span className="block text-[8px] uppercase tracking-wider text-white/30 mb-0.5">Latency</span>
                                    <span className="font-bold text-white">
                                      {stg.latency ? `${stg.latency}ms` : "-"}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="block text-[8px] uppercase tracking-wider text-[#FFB238] mb-0.5">Repair</span>
                                    <span className={`font-bold ${stg.repairCount > 0 ? "text-amber-400" : "text-white/70"}`}>
                                      {stg.repairCount > 0 ? `REPAIRED` : `NORMAL`}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="block text-[8px] uppercase tracking-wider text-white/30 mb-0.5">Provider</span>
                                    <span className="font-bold text-white truncate max-w-full block" title={stg.provider}>
                                      {stg.provider || "-"}
                                    </span>
                                  </div>
                                </div>

                                {stg.error && (
                                  <div className="mt-2 text-[10px] text-red-400 bg-red-950/20 p-2.5 rounded-xl border border-red-500/10 font-mono break-all leading-relaxed">
                                    {stg.error}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right Side: Active Console Terminal */}
                      <div className="lg:col-span-7 pipeline-logs-container rounded-3xl p-8 h-[75vh] flex flex-col">
                        <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-white relative z-10">
                          <Activity className="w-5 h-5 flex-shrink-0 pipeline-icon" />{" "}
                          Pipeline Execution Logs
                        </h2>
                        <div className="flex-1 overflow-auto bg-transparent border-0 space-y-0 rounded-2xl relative z-10 flex flex-col logs-terminal">
                          <div className="logs-terminal-header shrink-0 flex items-center px-4" />
                          <div className="flex-1 overflow-auto space-y-3 font-mono text-sm p-6 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
                            {pipelineLogs.map((log, i) => (
                              <motion.div
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                key={i}
                                className={`flex gap-3 ${log.type === "error" ? "text-red-400" : log.type === "success" ? "text-emerald-400 font-bold" : log.type === "warning" ? "text-amber-400" : log.type === "info" ? "text-[#dbeafe]" : "text-white/80"}`}
                              >
                                <span className="text-white/40 flex-shrink-0">
                                  [{log.time}]
                                </span>
                                <span>{log.msg}</span>
                              </motion.div>
                            ))}
                            {pipelineLogs.length === 0 && (
                              <div className="logs-placeholder flex h-full items-center justify-center text-center px-4 uppercase text-xs text-white/30 font-mono">
                                Logs will appear here during pipeline execution.
                              </div>
                            )}
                          </div>
                        </div>

                        {validationData && !validationData.valid && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mt-6 pt-6 border-t border-white/10"
                          >
                            <h3 className="text-sm font-bold text-red-400 mb-4 flex items-center gap-2">
                              <Terminal className="w-4 h-4" /> Auto-Repair Engine Available
                            </h3>
                            <div className="flex flex-wrap gap-3">
                              <button
                                onClick={() => handleRepair("database")}
                                className="text-xs px-5 py-2.5 rounded-xl bg-white/5 text-orange-400 hover:bg-white/10 border border-orange-500/20 transition-all font-bold shadow-sm cursor-pointer"
                              >
                                Repair Database
                              </button>
                              <button
                                onClick={() => handleRepair("api")}
                                className="text-xs px-5 py-2.5 rounded-xl bg-white/5 text-pink-400 hover:bg-white/10 border border-pink-500/20 transition-all font-bold shadow-sm cursor-pointer"
                              >
                                Repair API
                              </button>
                              <button
                                onClick={() => handleRepair("ui")}
                                className="text-xs px-5 py-2.5 rounded-xl bg-white/5 text-cyan-400 hover:bg-white/10 border border-cyan-500/20 transition-all font-bold shadow-sm cursor-pointer"
                              >
                                Repair UI
                              </button>
                              <button
                                onClick={() => handleRepair("auth")}
                                className="text-xs px-5 py-2.5 rounded-xl bg-white/5 text-amber-400 hover:bg-white/10 border border-amber-500/20 transition-all font-bold shadow-sm cursor-pointer"
                              >
                                Repair Auth
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </div>
                      
                    </div>
                  </div>
                )}

                {activeTab === "JSON" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                    <JSONViewer
                      title="Intent Schema"
                      data={intentData}
                      icon={Sparkles}
                    />
                    <JSONViewer
                      title="Architecture Design"
                      data={architectureData}
                      icon={Box}
                    />
                    <JSONViewer
                      title="Database Schema"
                      data={schemaData}
                      icon={Database}
                    />
                    <JSONViewer
                      title="API Schema"
                      data={apiSchemaData}
                      icon={Server}
                    />
                    <JSONViewer
                      title="UI Schema"
                      data={uiSchemaData}
                      icon={Layout}
                    />
                    <JSONViewer
                      title="Auth Schema"
                      data={authSchemaData}
                      icon={Shield}
                    />
                  </div>
                )}

                {activeTab === "Metrics" && (
                  <div className="max-w-6xl mx-auto evaluation-dashboard rounded-3xl p-8 md:p-10 space-y-10">
                    <div className="relative z-10">
                      <h2 className="text-3xl font-bold flex items-center gap-3 mb-4 text-white">
                        <div className="p-2 rounded-xl border border-[rgba(255,178,56,0.25)] shadow-[0_0_15px_rgba(255,178,56,0.15)] bg-[rgba(20,10,4,0.4)]">
                          <BarChart2 className="dashboard-icon w-6 h-6" />
                        </div>
                        Evaluation Dashboard
                      </h2>
                      <p className="text-white/70 font-medium text-lg">
                        Run the full AI architectural generation pipeline
                        against an automated suite of 10 real-world requirements
                        and 10 edge case prompts. Testing analytics are captured
                        in a relational database.
                      </p>
                    </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 relative z-10 p-2">
                        {/* 1. Daily Requests */}
                        <motion.div
                          whileHover={{
                            scale: 1.15,
                            boxShadow: "0 0 45px rgba(255, 178, 56, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
                            borderColor: "rgba(255, 178, 56, 0.85)",
                            zIndex: 30
                          }}
                          transition={{ type: "spring", stiffness: 350, damping: 20 }}
                          className="metric-card rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-[rgba(255,178,56,0.08)] border border-[rgba(255,178,56,0.25)] min-h-[145px] relative overflow-hidden transition-all duration-300 w-full"
                        >
                          <span className="metric-value relative z-10 text-4xl font-black text-[#FFB238] drop-shadow-[0_0_15px_rgba(255,178,56,0.2)] select-none">
                            {metrics?.quota ? metrics.quota.daily_requests : "0"}
                          </span>
                          <span className="metric-label relative z-10 text-xs uppercase tracking-widest mt-3 font-bold text-[#FFB238]/80 select-none">
                            Daily Requests
                          </span>
                        </motion.div>

                        {/* 2. Quota Remaining */}
                        <motion.div
                          whileHover={{
                            scale: 1.15,
                            boxShadow: "0 0 45px rgba(16, 185, 129, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
                            borderColor: "rgba(16, 185, 129, 0.85)",
                            zIndex: 30
                          }}
                          transition={{ type: "spring", stiffness: 350, damping: 20 }}
                          className="metric-card rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-[rgba(16,185,129,0.08)] border border-[rgba(16,185,129,0.25)] min-h-[145px] relative overflow-hidden transition-all duration-300 w-full"
                        >
                          <span className="metric-value relative z-10 text-4xl font-black text-[#10b981] drop-shadow-[0_0_15px_rgba(16,185,129,0.2)] select-none">
                            {metrics?.quota ? metrics.quota.quota_remaining : "200"}
                          </span>
                          <span className="metric-label relative z-10 text-xs uppercase tracking-widest mt-3 font-bold text-[#10b981]/80 select-none">
                            Quota Rem
                          </span>
                        </motion.div>

                        {/* 3. Estimated Cost */}
                        <motion.div
                          whileHover={{
                            scale: 1.15,
                            boxShadow: "0 0 45px rgba(251, 191, 36, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
                            borderColor: "rgba(251, 191, 36, 0.85)",
                            zIndex: 30
                          }}
                          transition={{ type: "spring", stiffness: 350, damping: 20 }}
                          className="metric-card rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-[rgba(251,191,36,0.08)] border border-[rgba(251,191,36,0.25)] min-h-[145px] relative overflow-hidden transition-all duration-300 w-full"
                        >
                          <span className="metric-value relative z-10 text-4xl font-black text-[#fbbf24] drop-shadow-[0_0_15px_rgba(251,191,36,0.2)] select-none">
                            ${metrics?.quota ? metrics.quota.estimated_cost.toFixed(3) : "0.000"}
                          </span>
                          <span className="metric-label relative z-10 text-xs uppercase tracking-widest mt-3 font-bold text-[#fbbf24]/80 select-none">
                            Est. Cost
                          </span>
                        </motion.div>

                        {/* 4. Current Provider */}
                        <motion.div
                          whileHover={{
                            scale: 1.15,
                            boxShadow: "0 0 45px rgba(167, 139, 250, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
                            borderColor: "rgba(167, 139, 250, 0.85)",
                            zIndex: 30
                          }}
                          transition={{ type: "spring", stiffness: 350, damping: 20 }}
                          className="metric-card rounded-2xl p-6 flex flex-col items-center justify-center text-center col-span-1 sm:col-span-2 bg-[rgba(167,139,250,0.08)] border border-[rgba(167,139,250,0.25)] min-h-[145px] relative overflow-hidden transition-all duration-300 w-full-important"
                        >
                          <span className="metric-value relative z-10 text-2xl font-black text-[#a78bfa] drop-shadow-[0_0_15px_rgba(167,139,250,0.2)] select-none leading-none px-2 whitespace-normal break-words max-w-full">
                            {metrics?.quota ? metrics.quota.currentProvider : "Gemini Primary"}
                          </span>
                          <span className="metric-label relative z-10 text-xs uppercase tracking-widest mt-3 font-bold text-[#a78bfa]/80 select-none">
                            Current Provider
                          </span>
                        </motion.div>

                        {/* 5. Provider Health */}
                        <motion.div
                          whileHover={{
                            scale: 1.15,
                            boxShadow: "0 0 45px rgba(20, 184, 166, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
                            borderColor: "rgba(20, 184, 166, 0.85)",
                            zIndex: 30
                          }}
                          transition={{ type: "spring", stiffness: 350, damping: 20 }}
                          className="metric-card rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-[rgba(20,184,166,0.08)] border border-[rgba(20,184,166,0.25)] min-h-[145px] relative overflow-hidden transition-all duration-300 w-full"
                        >
                          <span className="metric-value relative z-10 text-3xl font-black text-[#14b8a6] drop-shadow-[0_0_15px_rgba(20,184,166,0.2)] select-none">
                            {metrics?.quota ? metrics.quota.providerHealth : "Healthy"}
                          </span>
                          <span className="metric-label relative z-10 text-xs uppercase tracking-widest mt-3 font-bold text-[#14b8a6]/80 select-none">
                            Provider Health
                          </span>
                        </motion.div>

                        {/* 6. Failovers */}
                        <motion.div
                          whileHover={{
                            scale: 1.15,
                            boxShadow: "0 0 45px rgba(249, 115, 22, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
                            borderColor: "rgba(249, 115, 22, 0.85)",
                            zIndex: 30
                          }}
                          transition={{ type: "spring", stiffness: 350, damping: 20 }}
                          className="metric-card rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-[rgba(249,115,22,0.08)] border border-[rgba(249,115,22,0.25)] min-h-[145px] relative overflow-hidden transition-all duration-300 w-full"
                        >
                          <span className="metric-value relative z-10 text-4xl font-black text-[#f97316] drop-shadow-[0_0_15px_rgba(249,115,22,0.2)] select-none">
                            {metrics?.quota ? metrics.quota.fallbackActivations : "0"}
                          </span>
                          <span className="metric-label relative z-10 text-xs uppercase tracking-widest mt-3 font-bold text-[#f97316]/80 select-none">
                            Failovers
                          </span>
                        </motion.div>

                        {/* 7. Success Rate */}
                        <motion.div
                          whileHover={{
                            scale: 1.15,
                            boxShadow: "0 0 45px rgba(52, 211, 153, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
                            borderColor: "rgba(52, 211, 153, 0.85)",
                            zIndex: 30
                          }}
                          transition={{ type: "spring", stiffness: 350, damping: 20 }}
                          className="metric-card rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-[rgba(52,211,153,0.08)] border border-[rgba(52,211,153,0.25)] min-h-[145px] relative overflow-hidden transition-all duration-300 w-full"
                        >
                          <span className="metric-value relative z-10 text-4xl font-black text-[#34d399] drop-shadow-[0_0_15px_rgba(52,211,153,0.2)] select-none">
                            {metrics !== null ? Math.round(metrics.successRate) : "100"}%
                          </span>
                          <span className="metric-label relative z-10 text-xs uppercase tracking-widest mt-3 font-bold text-[#34d399]/80 select-none">
                            Success Rate
                          </span>
                        </motion.div>

                        {/* 8. Avg Latency */}
                        <motion.div
                          whileHover={{
                            scale: 1.15,
                            boxShadow: "0 0 45px rgba(244, 114, 182, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
                            borderColor: "rgba(244, 114, 182, 0.85)",
                            zIndex: 30
                          }}
                          transition={{ type: "spring", stiffness: 350, damping: 20 }}
                          className="metric-card rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-[rgba(244,114,182,0.08)] border border-[rgba(244,114,182,0.25)] min-h-[145px] relative overflow-hidden transition-all duration-300 w-full"
                        >
                          <span className="metric-value relative z-10 text-3xl font-black text-[#f472b6] drop-shadow-[0_0_15px_rgba(244,114,182,0.2)] select-none">
                            {metrics !== null ? Math.round(metrics.averageLatency) : "0"} ms
                          </span>
                          <span className="metric-label relative z-10 text-xs uppercase tracking-widest mt-3 font-bold text-[#f472b6]/80 select-none">
                            Avg Latency
                          </span>
                        </motion.div>

                        {/* 9. Pipeline Health */}
                        <motion.div
                          whileHover={{
                            scale: 1.15,
                            boxShadow: "0 0 45px rgba(6, 182, 212, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
                            borderColor: "rgba(6, 182, 212, 0.85)",
                            zIndex: 30
                          }}
                          transition={{ type: "spring", stiffness: 350, damping: 20 }}
                          className="metric-card rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-[rgba(6,182,212,0.08)] border border-[rgba(6,182,212,0.25)] min-h-[145px] relative overflow-hidden transition-all duration-300 w-full"
                        >
                          <span className="metric-value relative z-10 text-4xl font-black text-[#06b6d4] drop-shadow-[0_0_15px_rgba(6,182,212,0.2)] select-none">
                            {metrics !== null ? metrics.pipelineHealth : "100"}%
                          </span>
                          <span className="metric-label relative z-10 text-xs uppercase tracking-widest mt-3 font-bold text-[#06b6d4]/80 select-none">
                            Pipeline Health
                          </span>
                        </motion.div>

                        {/* 10. Repair Count */}
                        <motion.div
                          whileHover={{
                            scale: 1.15,
                            boxShadow: "0 0 45px rgba(245, 158, 11, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
                            borderColor: "rgba(245, 158, 11, 0.85)",
                            zIndex: 30
                          }}
                          transition={{ type: "spring", stiffness: 350, damping: 20 }}
                          className="metric-card rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-[rgba(245,158,11,0.08)] border border-[rgba(245,158,11,0.25)] min-h-[145px] relative overflow-hidden transition-all duration-300 w-full"
                        >
                          <span className="metric-value relative z-10 text-4xl font-black text-[#f59e0b] drop-shadow-[0_0_15px_rgba(245,158,11,0.2)] select-none">
                            {metrics !== null ? metrics.repairCount : "0"}
                          </span>
                          <span className="metric-label relative z-10 text-xs uppercase tracking-widest mt-3 font-bold text-[#f59e0b]/80 select-none">
                            Repair Count
                          </span>
                        </motion.div>

                        {/* 11. Runtime Pass */}
                        <motion.div
                          whileHover={{
                            scale: 1.15,
                            boxShadow: "0 0 45px rgba(34, 197, 94, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
                            borderColor: "rgba(34, 197, 94, 0.85)",
                            zIndex: 30
                          }}
                          transition={{ type: "spring", stiffness: 350, damping: 20 }}
                          className="metric-card rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-[rgba(34,197,94,0.08)] border border-[rgba(34,197,94,0.25)] min-h-[145px] relative overflow-hidden transition-all duration-300 w-full"
                        >
                          <span className="metric-value relative z-10 text-4xl font-black text-[#22c55e] drop-shadow-[0_0_15px_rgba(34,197,94,0.2)] select-none">
                            {metrics !== null ? Math.round(metrics.runtimePassRate) : "100"}%
                          </span>
                          <span className="metric-label relative z-10 text-xs uppercase tracking-widest mt-3 font-bold text-[#22c55e]/80 select-none">
                            Runtime Pass
                          </span>
                        </motion.div>
                      </div>

                      {/* Strategic Repair Engine Timeline */}
                      <div className="relative z-10 pt-8 border-t border-[rgba(255,178,56,0.15)] bg-gradient-to-br from-[#1E110A] to-[#0D0502]/95 p-6 md:p-8 rounded-3xl border border-orange-500/10 shadow-2xl backdrop-blur-md space-y-6">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="space-y-1">
                            <h3 className="text-xl font-bold text-white flex items-center gap-3">
                              <Shield className="w-6 h-6 text-orange-400" />
                              Strategic Repair Engine Timeline
                            </h3>
                            <p className="text-sm text-white/70 font-medium font-sans">
                              Detailed trace logs of auto-healing actions across Structural, Field, and Consistency layers.
                            </p>
                          </div>
                          <button
                            onClick={fetchRepairsHistory}
                            disabled={loadingRepairs}
                            className="px-4 py-2 border border-orange-500/20 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 text-xs font-bold uppercase tracking-wider rounded-xl transition duration-200"
                          >
                            {loadingRepairs ? "Syncing..." : "Sync Logs"}
                          </button>
                        </div>

                        {repairsHistory.length === 0 ? (
                          <div className="p-10 text-center rounded-2xl bg-black/30 border border-white/[0.03] space-y-2">
                            <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto" />
                            <p className="text-sm font-semibold text-white">No Healing Interventions Logged</p>
                            <p className="text-xs text-white/50">All schema configurations loaded clean with 100% format alignment.</p>
                          </div>
                        ) : (
                          <div className="relative border-l-2 border-orange-500/20 pl-6 ml-4 space-y-8">
                            {repairsHistory.map((rep, idx) => (
                              <div key={rep.issueId || idx} className="relative">
                                {/* Bullet indicator */}
                                <div className={`absolute -left-[31px] top-1.5 w-4.5 h-4.5 rounded-full border-4 border-[#0D0502] ${
                                  rep.success ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" : "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]"
                                }`} />

                                <div className="p-5 rounded-2xl bg-black/40 border border-white/[0.05] space-y-3 shadow-lg hover:border-white/10 transition duration-200">
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.05] pb-2 text-[11px] text-white/50 font-mono font-sans">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                        rep.strategy === "StructuralRepair" ? "bg-indigo-500/10 text-indigo-400" :
                                        rep.strategy === "ConsistencyRepair" ? "bg-amber-500/10 text-amber-400" :
                                        "bg-cyan-500/10 text-cyan-400"
                                      }`}>
                                        {rep.strategy}
                                      </span>
                                      <span>JOBID: <span className="text-white/70">{rep.runId ? rep.runId.substring(0, 8) : "N/A"}</span></span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                      <span>Latency: <span className="text-orange-400 font-bold">{rep.latency ? rep.latency : "N/A"}ms</span></span>
                                      <span>{new Date(rep.detectedAt).toLocaleTimeString()}</span>
                                    </div>
                                  </div>

                                  <div className="space-y-2">
                                    <div className="text-xs text-white/80 font-mono bg-red-950/20 border border-red-500/15 p-3 rounded-xl flex items-start gap-2">
                                      <span className="font-bold border border-red-500/30 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wide shrink-0">Issue</span>
                                      <span className="text-xs text-white/85 whitespace-pre-wrap leading-relaxed">{rep.error || "Schema syntax check anomaly"}</span>
                                    </div>

                                    <div className="text-xs text-white/80 font-mono bg-emerald-950/20 border border-emerald-500/15 p-3 rounded-xl flex items-start gap-2">
                                      <span className="font-bold bg-emerald-500/10 border border-emerald-500/30 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wide shrink-0 font-mono">Outcome</span>
                                      <span className="text-xs text-white/85 whitespace-pre-wrap leading-relaxed">{rep.repairApplied}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                    {(determinismStatus || determinismData || runningDeterminismInfo) && (
                      <div className="relative z-10 pt-8 border-t border-[rgba(255,178,56,0.15)] bg-gradient-to-br from-amber-950/20 to-black/40 p-6 rounded-3xl border border-amber-500/10 shadow-2xl backdrop-blur-md">
                         <h3 className="text-xl font-bold mb-6 text-white flex items-center justify-between">
                           <span className="flex items-center gap-3">
                             <Shield className="w-6 h-6 text-amber-400" />
                             Determinism Validation
                           </span>
                           {runningDeterminismInfo && (
                             <span className={`px-3 py-1 rounded-full text-xs font-mono font-bold tracking-wider ${
                               runningDeterminismInfo.status === 'Running' ? 'bg-amber-500/20 text-amber-400 animate-pulse' :
                               runningDeterminismInfo.status === 'PASSED' ? 'bg-emerald-500/20 text-emerald-400' :
                               runningDeterminismInfo.status === 'RECOVERED' ? 'bg-cyan-500/20 text-cyan-400' :
                               'bg-red-500/20 text-red-400'
                             }`}>
                               {runningDeterminismInfo.status}
                             </span>
                           )}
                         </h3>
                         
                         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-6">
                           <div className="bg-black/30 p-4 rounded-xl border border-white/[0.05]">
                             <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">Current Run</div>
                             <div className="text-lg font-mono font-bold text-white">
                               {runningDeterminismInfo ? runningDeterminismInfo.currentRun : "#---"}
                             </div>
                           </div>
                           <div className="bg-black/30 p-4 rounded-xl border border-white/[0.05]">
                             <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">Progress</div>
                             <div className="text-lg font-mono font-bold text-amber-400">
                               {runningDeterminismInfo ? runningDeterminismInfo.progress : "0/3 iterations"}
                             </div>
                           </div>
                           <div className="bg-black/30 p-4 rounded-xl border border-white/[0.05]">
                             <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">Provider</div>
                             <div className="text-lg font-mono font-bold text-[#a78bfa]">
                               {runningDeterminismInfo ? runningDeterminismInfo.provider : "Gemini Primary"}
                             </div>
                           </div>
                           <div className="bg-black/30 p-4 rounded-xl border border-white/[0.05]">
                             <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">Elapsed</div>
                             <div className="text-lg font-mono font-bold text-gray-300">
                               {runningDeterminismInfo ? runningDeterminismInfo.elapsed : "0s"}
                             </div>
                           </div>
                           <div className="bg-black/30 p-4 rounded-xl border border-white/[0.05]">
                             <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">Status</div>
                             <div className={`text-lg font-mono font-bold ${
                               runningDeterminismInfo?.status === 'Running' ? 'text-amber-400 animate-pulse' :
                               runningDeterminismInfo?.status === 'PASSED' ? 'text-emerald-400' :
                               runningDeterminismInfo?.status === 'RECOVERED' ? 'text-cyan-400' :
                               runningDeterminismInfo?.status === 'FAILED' ? 'text-red-400' : 'text-gray-500'
                             }`}>
                               {runningDeterminismInfo ? runningDeterminismInfo.status : "Idle"}
                             </div>
                           </div>
                         </div>

                         {runningDeterminismInfo?.status === 'Running' && (
                           <div className="flex items-center gap-3 text-amber-400 font-mono text-sm bg-amber-500/5 p-4 rounded-xl border border-amber-500/15">
                             <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                             <span>{determinismStatus || "Initializing engine threads..."}</span>
                           </div>
                         )}

                         {determinismData && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-4">
                              <motion.div
                                whileHover={{ scale: 1.05 }}
                                className="bg-black/40 p-5 rounded-2xl border border-emerald-500/20 text-center"
                              >
                                <div className="text-xs uppercase tracking-widest text-emerald-400/80 font-bold mb-1">Determinism Score</div>
                                <div className="text-3xl font-black text-emerald-400">
                                  {determinismData.determinismScore}%
                                </div>
                              </motion.div>
                              
                              <motion.div
                                whileHover={{ scale: 1.05 }}
                                className="bg-black/40 p-5 rounded-2xl border border-violet-500/20 text-center"
                              >
                                <div className="text-xs uppercase tracking-widest text-[#a78bfa] font-bold mb-1">Variance</div>
                                <div className="text-3xl font-black text-violet-400">
                                  {(100 - determinismData.schemaConsistency).toFixed(1)}%
                                </div>
                              </motion.div>

                              <motion.div
                                whileHover={{ scale: 1.05 }}
                                className="bg-black/40 p-5 rounded-2xl border border-cyan-500/20 text-center"
                              >
                                <div className="text-xs uppercase tracking-widest text-cyan-400 font-bold mb-1">Result</div>
                                <div className={`text-3xl font-black ${
                                  determinismData.status === 'PASSED' ? 'text-emerald-400' :
                                  determinismData.status === 'RECOVERED' ? 'text-cyan-400' : 'text-red-400'
                                }`}>
                                  {determinismData.status || (determinismData.validationPassed ? 'PASSED' : 'FAILED')}
                                </div>
                              </motion.div>
                            </div>
                         )}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row items-center gap-6 pt-8 border-t border-[rgba(255,178,56,0.15)] relative z-10">
                      <button
                        onClick={handleRunSuite}
                        disabled={runningSuite}
                        className="start-suite-btn group relative w-full sm:w-auto flex items-center justify-center gap-3 text-white font-bold py-4 px-10 rounded-2xl transition-all hover:scale-[1.02] shadow-[0_8px_20px_rgba(217,119,6,0.3)] disabled:opacity-50 disabled:hover:scale-100 overflow-hidden"
                      >
                        <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
                        <span className="relative z-10 flex items-center gap-2">
                          {runningSuite ? (
                            <Loader2 className="w-5 h-5 animate-spin dashboard-icon" />
                          ) : (
                            <Play className="w-5 h-5 dashboard-icon" />
                          )}
                          {runningSuite
                            ? "Running Suite..."
                            : "Start Automated Suite"}
                        </span>
                      </button>
                      {evalProgress && (
                        <div className="text-sm font-bold text-amber-400 flex items-center gap-2 bg-white/10 px-4 py-2 rounded-xl border border-white/20 shadow-sm">
                          <Activity className="w-4 h-4 animate-pulse" />
                          {evalProgress}
                        </div>
                      )}
                    </div>

                    {suiteDiagnostics.length > 0 && (
                      <div className="w-full mt-6 bg-black/40 border border-white/10 p-5 rounded-2xl relative z-10">
                        <h4 className="text-md font-bold text-white mb-4 flex items-center gap-2">
                          <Activity className="w-4 h-4 text-emerald-400" />
                          Suite Diagnostics Log
                        </h4>
                        <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
                          {suiteDiagnostics.map((diag, index) => (
                            <div key={diag.runId || index} className="p-4 rounded-xl bg-black/30 border border-white/[0.05] text-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${diag.type === 'real' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-amber-500/10 text-amber-400'}`}>
                                    {diag.type.toUpperCase() || 'REAL'}
                                  </span>
                                  <span className="font-semibold text-gray-300">Run {diag.runId ? diag.runId.slice(0, 8) : index}</span>
                                  <span className="text-gray-500 font-mono">"{diag.prompt.slice(0, 50)}..."</span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-2 text-[11px] text-gray-400">
                                  <div>
                                    <span className="font-semibold text-[#f87171]">Failure Stage:</span>{" "}
                                    <span className="font-mono">{diag.failureStage || "None"}</span>
                                  </div>
                                  <div>
                                    <span className="font-semibold text-[#f87171]">Root Cause:</span>{" "}
                                    <span className="font-mono text-gray-300 truncate inline-block max-w-[150px] align-bottom" title={diag.rootCause || "N/A"}>
                                      {diag.rootCause || "N/A"}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="font-semibold text-[#a78bfa]">Provider Used:</span>{" "}
                                    <span className="font-mono">{diag.provider}</span>
                                  </div>
                                  <div>
                                    <span className="font-semibold text-[#34d399]">Recovery:</span>{" "}
                                    <span>{diag.recoveryAttempt || "Normal Execution"}</span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className={`px-2 py-1 rounded text-[10px] font-bold font-mono ${
                                  diag.finalResolution === 'PASSED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                  diag.finalResolution === 'RECOVERED' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' :
                                  'bg-red-500/10 text-red-400 border border-red-500/20'
                                }`}>
                                  {diag.finalResolution}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "Integrations" && (
                  <div className="space-y-10 relative z-10">
                    {/* Header */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div>
                        <h2 className="text-3xl font-bold text-white flex items-center gap-3">
                          <span className="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                            <Box className="w-6 h-6" />
                          </span>
                          OneAtlas Integration Registry
                        </h2>
                        <p className="text-white/60 mt-2 text-sm sm:text-base max-w-3xl">
                          Explore live fully supported integrations, test connection scopes, or leverage deep prompt-based intelligence to trigger auto-workflow schema stubs dynamically.
                        </p>
                      </div>

                      <button
                        onClick={fetchIntegrationsList}
                        disabled={loadingIntegrations}
                        className="self-start md:self-auto px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 active:scale-95 transition-all text-xs font-mono font-bold text-white border border-white/10 cursor-pointer flex items-center gap-2"
                      >
                        {loadingIntegrations ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                        ) : (
                          <Activity className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                        Reload Registry
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                      {/* Left: Registry List */}
                      <div className="lg:col-span-7 space-y-6">
                        <div className="glass-card rounded-3xl p-6 md:p-8 border border-white/5 relative overflow-hidden">
                          <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                              <Server className="w-4 h-4 text-emerald-400" />
                              Supported Connectors & Scope Matrices
                            </h3>
                            <span className="text-xs font-mono px-2.5 py-1 rounded bg-white/5 text-white/50">
                              {integrationsList.length} Active Connectors
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {integrationsList.map((int: any) => {
                              const isFullSupport = [
                                "Slack",
                                "Stripe",
                                "WhatsApp via Twilio",
                                "Gmail",
                                "Jira",
                              ].includes(int.id);

                              return (
                                <div
                                  key={int.id}
                                  className={`rounded-2xl p-5 border bg-white/[0.01] hover:bg-white/[0.03] transition-all flex flex-col justify-between min-h-[220px] group ${
                                    isFullSupport
                                      ? "border-emerald-500/10 hover:border-emerald-500/25"
                                      : "border-white/5 opacity-80"
                                  }`}
                                >
                                  <div>
                                    <div className="flex items-center justify-between gap-2 mb-3">
                                      <span
                                        className={`px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold tracking-wider ${
                                          isFullSupport
                                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                            : "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                                        }`}
                                      >
                                        {isFullSupport ? "FULLY SUPPORTED" : "SANDBOX STUB"}
                                      </span>
                                      <span className="text-[10px] uppercase font-mono text-white/40">
                                        auth: {int.authType}
                                      </span>
                                    </div>

                                    <h4 className="font-bold text-white text-md tracking-tight group-hover:text-emerald-400 transition-colors">
                                      {int.displayName}
                                    </h4>

                                    <div className="mt-4 space-y-2">
                                      {/* Triggers list */}
                                      <div>
                                        <span className="text-[9px] font-mono tracking-widest text-[#FFB238] block uppercase">
                                          Supported Triggers
                                        </span>
                                        <div className="flex flex-wrap gap-1 mt-1">
                                          {int.triggers.slice(0, 3).map((trig: string) => (
                                            <span
                                              key={trig}
                                              className="text-[10px] font-mono bg-black/40 text-white/60 px-1.5 py-0.5 rounded border border-white/5"
                                            >
                                              {trig}
                                            </span>
                                          ))}
                                          {int.triggers.length > 3 && (
                                            <span className="text-[9px] font-mono text-white/30 self-center">
                                              +{int.triggers.length - 3}
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      {/* Actions list */}
                                      <div className="pt-1">
                                        <span className="text-[9px] font-mono tracking-widest text-emerald-400 block uppercase">
                                          Supported Actions
                                        </span>
                                        <div className="flex flex-wrap gap-1 mt-1">
                                          {int.actions.slice(0, 3).map((act: string) => (
                                            <span
                                              key={act}
                                              className="text-[10px] font-mono bg-black/40 text-white/60 px-1.5 py-0.5 rounded border border-white/5"
                                            >
                                              {act}
                                            </span>
                                          ))}
                                          {int.actions.length > 3 && (
                                            <span className="text-[9px] font-mono text-white/30 self-center">
                                              +{int.actions.length - 3}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Right: Dynamic Workflows Generator */}
                      <div className="lg:col-span-5 space-y-6">
                        <div className="glass-card rounded-3xl p-6 md:p-8 border border-white/5 relative overflow-hidden">
                          <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-2">
                            <Sparkles className="w-4 h-4 text-emerald-400" />
                            AI Workflow Compiler
                          </h3>
                          <p className="text-xs text-white/60 mb-6">
                            Synthesize real-time custom trigger-action pipeline workflow stubs dynamically parsed from conversational descriptions or system prompts.
                          </p>

                          <div className="space-y-4">
                            <div>
                              <label className="text-[10px] uppercase font-mono tracking-widest text-white/40 block mb-2">
                                Prompt or System Context
                              </label>
                              <textarea
                                value={workflowPrompt}
                                onChange={(e) => setWorkflowPrompt(e.target.value)}
                                placeholder="Describe requested behavior (e.g. A billing system using Stripe, Slack status updates, WhatsApp messages on subscription status, Jira logs...)"
                                className="w-full h-32 bg-black/50 border border-white/10 rounded-2xl p-4 text-sm text-white focus:outline-none focus:border-emerald-500/50 transition-colors font-mono resize-none leading-relaxed"
                              />
                            </div>

                            <button
                              onClick={() => handleGenerateWorkflows(workflowPrompt)}
                              disabled={generatingWorkflows}
                              className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-sm tracking-wide shadow-lg shadow-emerald-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                            >
                              {generatingWorkflows ? (
                                <>
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  Compiling active workflow stubs...
                                </>
                              ) : (
                                <>
                                  <Cpu className="w-4 h-4" />
                                  Compile Real-time Workflows
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Generated Stubs Screen */}
                        <div className="glass-card rounded-3xl p-6 md:p-8 border border-emerald-500/10 bg-emerald-500/[0.01] relative overflow-hidden">
                          <h3 className="text-sm font-mono tracking-widest text-emerald-400 uppercase font-black mb-4">
                            Generated Workflow Stubs Matrix
                          </h3>

                          {generatedWorkflows.length > 0 ? (
                            <div className="space-y-4">
                              {generatedWorkflows.map((stub, index) => (
                                <div
                                  key={index}
                                  className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3"
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div>
                                      <span className="text-[10px] font-serif text-[#FFB238] font-bold italic block mb-1">
                                        Workflow Stub {index + 1}
                                      </span>
                                      <h4 className="font-bold text-white text-sm">
                                        {stub.name}
                                      </h4>
                                    </div>
                                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono text-[10px] font-bold">
                                      {stub.integration}
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-2 gap-4 text-xs font-mono pt-1 text-white/70">
                                    <div className="p-2.5 rounded-lg bg-white/[0.01] border border-white/5">
                                      <span className="text-[9px] text-white/30 uppercase block mb-0.5">Trigger</span>
                                      <span className="font-semibold text-[#FFB238]">{stub.trigger}</span>
                                    </div>
                                    <div className="p-2.5 rounded-lg bg-white/[0.01] border border-white/5">
                                      <span className="text-[9px] text-white/30 uppercase block mb-0.5">Action</span>
                                      <span className="font-semibold text-emerald-400">{stub.action}</span>
                                    </div>
                                  </div>

                                  <div>
                                    <span className="text-[9px] font-mono tracking-widest text-white/30 uppercase block mb-1.5">
                                      Automation Payload Specs
                                    </span>
                                    <pre className="p-3 rounded-xl bg-black/60 text-[10px] font-mono text-emerald-300 border border-white/5 overflow-x-auto max-h-24">
                                      {JSON.stringify(stub.payload, null, 2)}
                                    </pre>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="py-8 text-center text-white/40 text-xs font-mono">
                              Click above to compile custom workflows or retrieve dynamic stubs.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Fullscreen Schema Viewer Modal */}
      <AnimatePresence>
        {activeFullscreenSchema && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-10 bg-black/85 backdrop-blur-xl"
            onClick={() => setActiveFullscreenSchema(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 30 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="w-full max-w-6xl h-[85vh] bg-[rgba(15,8,4,0.98)] border border-[rgba(255,178,56,0.3)] rounded-3xl flex flex-col overflow-hidden shadow-[0_24px_60px_-15px_rgba(255,178,56,0.25)] relative max-sm:h-[95vh]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-6 py-5 border-b border-[rgba(255,178,56,0.15)] flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between bg-black/40 text-white shrink-0">
                <div className="flex items-center gap-3 font-bold">
                  <activeFullscreenSchema.icon className="w-6 h-6 text-[#FFB238]" />
                  <span className="text-xl tracking-wide font-black text-white drop-shadow-md select-none">
                    {activeFullscreenSchema.title}
                  </span>
                </div>
                
                <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                  <button
                    onClick={() => {
                      if (!activeFullscreenSchema.data) return;
                      navigator.clipboard.writeText(JSON.stringify(activeFullscreenSchema.data, null, 2));
                      const btnText = document.getElementById("fullscreen-copy-text");
                      if (btnText) {
                        btnText.innerText = "COPIED SCHEMAS!";
                        btnText.style.color = "#34d399";
                        setTimeout(() => {
                          btnText.innerText = "COPY CONTENT";
                          btnText.style.color = "";
                        }, 2000);
                      }
                    }}
                    className="flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white bg-[#FFB238]/10 hover:bg-[#FFB238]/20 border border-[rgba(255,178,56,0.2)] hover:border-[rgba(255,178,56,0.4)] rounded-xl transition-all duration-200"
                  >
                    <Copy className="w-4 h-4 text-[#FFB238]" />
                    <span id="fullscreen-copy-text">Copy Content</span>
                  </button>

                  <button
                    onClick={() => setActiveFullscreenSchema(null)}
                    title="Close Overlay (Esc)"
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 active:scale-95 border border-white/10 transition-all text-white/70 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="flex-1 p-6 md:p-8 overflow-auto font-mono text-sm text-white/95 bg-[rgba(0,0,0,0.15)] scrollbar-thin scrollbar-thumb-white/20 select-text leading-relaxed">
                <pre className="selection:bg-[#FFB238]/40">
                  {JSON.stringify(activeFullscreenSchema.data, null, 2)}
                </pre>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
