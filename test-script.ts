import { runGenerationPipeline } from "./src/aiPipeline";
import { PipelineTracker } from "./src/pipelineTracker";
import { initDb } from "./src/pgDb";
import crypto from "crypto";

async function run() {
  await initDb();
  const runId = crypto.randomUUID();
  const tracker = new PipelineTracker(runId, new Set());
  console.log("Starting pipeline...");
  try {
     const res = await runGenerationPipeline("A simple todo app", tracker);
     console.log("Success! Extracted Intent:", res.intent);
     console.log("Total DB Tables:", res.database?.tables?.length);
  } catch(e) {
     console.error("Pipeline Failed:", e);
  }
}
run();
