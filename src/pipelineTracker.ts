import { getDb } from "./pgDb";

export type StageStatus =
  | "PENDING"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "REPAIRED";

export interface StageRecord {
  stageId: string;
  stageName: string;
  startedAt?: Date;
  completedAt?: Date;
  durationMs?: number;
  status: StageStatus;
  error?: string;
  provider?: string;
}

export const PIPELINE_STAGES = [
  { id: "intent_extraction", name: "Intent Extraction" },
  { id: "architecture_design", name: "Architecture Design" },
  { id: "database_schema", name: "Database Schema" },
  { id: "api_schema", name: "API Schema" },
  { id: "ui_schema", name: "UI Schema" },
  { id: "auth_schema", name: "Auth Schema" },
  { id: "validation", name: "Validation" },
  { id: "repair_engine", name: "Repair Engine" },
  { id: "runtime_validation", name: "Runtime Validation" },
];

export class PipelineTracker {
  private runId: string;
  private wsClients: Set<any>;
  private stages: Map<string, StageRecord> = new Map();
  
  // SSE integration fields
  public eventsHistory: { event: string; payload: any }[] = [];
  public sseClients: Set<any> = new Set();
  public payload: any = null;

  constructor(runId: string, wsClients: Set<any>) {
    this.runId = runId;
    this.wsClients = wsClients;

    // Initialize stages
    PIPELINE_STAGES.forEach((stage) => {
      this.stages.set(stage.id, {
        stageId: stage.id,
        stageName: stage.name,
        status: "PENDING",
      });
    });
  }

  getRunId() {
    return this.runId;
  }

  getWsClients() {
    return this.wsClients;
  }

  // Handle SSE subscriptions and replay histories immediately
  addSseClient(res: any) {
    this.sseClients.add(res);
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no", // prevent buffering by nginx proxy
    });
    res.write("\n");

    // Immediately replay event history so client remains in sync
    this.eventsHistory.forEach((evt, idx) => {
      res.write(`id: ${idx + 1}\nevent: ${evt.event}\ndata: ${JSON.stringify(evt.payload)}\n\n`);
    });
  }

  removeSseClient(res: any) {
    this.sseClients.delete(res);
  }

  emitSseEvent(event: string, payload: any) {
    this.eventsHistory.push({ event, payload });
    const id = this.eventsHistory.length;
    const msg = `id: ${id}\nevent: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
    this.sseClients.forEach((client) => {
      try {
        client.write(msg);
      } catch (err) {
        // Handle failed write gracefully
      }
    });
  }

  private broadcast(event: string, payload: any) {
    const message = JSON.stringify({ event, payload });
    this.wsClients.forEach((client) => {
      if (client.readyState === 1) {
        // OPEN
        client.send(message);
      }
    });
  }

  private async saveStage(stageId: string) {
    const stage = this.stages.get(stageId);
    if (!stage) return;

    try {
      const db = getDb();
      const existing = await db.query(
        "SELECT id FROM pipeline_stages WHERE run_id = $1 AND stage_id = $2",
        [this.runId, stageId],
      );

      if (existing.rows.length > 0) {
        await db.query(
          `
          UPDATE pipeline_stages 
          SET status = $1, started_at = $2, completed_at = $3, duration_ms = $4, error = $5, provider = $6
          WHERE id = $7
        `,
          [
            stage.status,
            stage.startedAt || null,
            stage.completedAt || null,
            stage.durationMs || null,
            stage.error || null,
            stage.provider || null,
            existing.rows[0].id,
          ],
        );
      } else {
        await db.query(
          `
          INSERT INTO pipeline_stages (run_id, stage_id, stage_name, started_at, completed_at, duration_ms, status, error, provider)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `,
          [
            this.runId,
            stage.stageId,
            stage.stageName,
            stage.startedAt || null,
            stage.completedAt || null,
            stage.durationMs || null,
            stage.status,
            stage.error || null,
            stage.provider || null,
          ],
        );
      }
    } catch (err: any) {
      console.error("Failed to save pipeline stage to db", err);
    }
  }

  async startPipeline() {
    this.broadcast("pipeline:started", { runId: this.runId });
  }

  async startStage(stageId: string, provider?: string) {
    const stage = this.stages.get(stageId);
    if (!stage) return;

    stage.status = "RUNNING";
    stage.startedAt = new Date();
    if (provider) stage.provider = provider;
    this.stages.set(stageId, stage);

    await this.saveStage(stageId);
    this.broadcast("stage:started", { stage });

    // Emit SSE stage_start
    this.emitSseEvent("stage_start", {
      stage: stageId,
      stageName: stage.stageName,
      status: "RUNNING",
      startedAt: stage.startedAt,
      latency: 0,
      repairCount: 0,
      provider: stage.provider || "AI Provider"
    });
  }

  async completeStage(
    stageId: string,
    status: "COMPLETED" | "REPAIRED" = "COMPLETED",
    provider?: string,
  ) {
    const stage = this.stages.get(stageId);
    if (!stage) return;

    stage.status = status;
    stage.completedAt = new Date();
    if (provider) stage.provider = provider;
    if (stage.startedAt) {
      stage.durationMs =
        stage.completedAt.getTime() - stage.startedAt.getTime();
    }
    this.stages.set(stageId, stage);

    await this.saveStage(stageId);
    this.broadcast("stage:completed", { stage });

    // Emit SSE stage_complete
    this.emitSseEvent("stage_complete", {
      stage: stageId,
      stageName: stage.stageName,
      status: stage.status,
      startedAt: stage.startedAt,
      completedAt: stage.completedAt,
      latency: stage.durationMs || 0,
      repairCount: status === "REPAIRED" ? 1 : 0,
      provider: stage.provider || "AI Provider"
    });
  }

  async failStage(stageId: string, error: string) {
    const stage = this.stages.get(stageId);
    if (!stage) return;

    stage.status = "FAILED";
    stage.completedAt = new Date();
    stage.error = error;
    if (stage.startedAt) {
      stage.durationMs =
        stage.completedAt.getTime() - stage.startedAt.getTime();
    }
    this.stages.set(stageId, stage);

    await this.saveStage(stageId);
    this.broadcast("stage:failed", { stage });

    // Emit SSE stage_failed
    this.emitSseEvent("stage_failed", {
      stage: stageId,
      stageName: stage.stageName,
      status: "FAILED",
      error: error,
      startedAt: stage.startedAt,
      completedAt: stage.completedAt,
      latency: stage.durationMs || 0,
      repairCount: 0,
      provider: stage.provider || "AI Provider"
    });
  }

  async completePipeline(data: any) {
    this.payload = data;
    this.emitSseEvent("generation_complete", {
      status: "SUCCESS",
      data
    });
  }

  async failPipeline(error: string) {
    this.emitSseEvent("generation_complete", {
      status: "FAILED",
      error
    });
  }

  getProgress() {
    const total = PIPELINE_STAGES.length;
    let completed = 0;
    this.stages.forEach((stage) => {
      if (["COMPLETED", "REPAIRED"].includes(stage.status)) {
        completed++;
      } else if (stage.status === "RUNNING") {
        completed += 0.5; // Optionally partial
      }
    });
    return Math.floor((completed / total) * 100);
  }
}
