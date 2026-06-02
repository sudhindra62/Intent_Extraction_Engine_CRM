import { getDb } from "./pgDb";
import { ValidationEngine } from "./validator";
import crypto from "crypto";
import { robustGenerateContent } from "./aiWrapper";

export interface RepairIssue {
  issueId: string;
  issueType: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  detectedAt: Date;
  repairApplied?: string;
  repairedAt?: Date;
  success: boolean;
  strategy?: string;
  error?: string;
  outcome?: string;
  latency?: number;
}

export class RepairEngine {
  private runId: string;
  private wsClients: Set<any>;
  private payload: any;
  private issues: RepairIssue[] = [];
  private originatingProvider?: string;

  constructor(runId: string, payload: any, wsClients: Set<any>, originatingProvider?: string) {
    this.runId = runId;
    this.payload = payload;
    this.wsClients = wsClients;
    this.originatingProvider = originatingProvider;
  }

  private broadcast(event: string, payload: any) {
    const message = JSON.stringify({ event, payload });
    this.wsClients.forEach((client) => {
      if (client.readyState === 1) { // OPEN
        client.send(message);
      }
    });
  }

  async saveRepair(issue: RepairIssue) {
    try {
      const db = getDb();
      await db.query(`
        INSERT INTO schema_repairs (
          run_id, issue_id, issue_type, severity, detected_at, repair_applied, repaired_at, success,
          strategy, error, outcome, latency
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      `, [
        this.runId,
        issue.issueId,
        issue.issueType,
        issue.severity,
        issue.detectedAt,
        issue.repairApplied,
        issue.repairedAt,
        issue.success,
        issue.strategy || null,
        issue.error || null,
        issue.outcome || null,
        issue.latency || null,
      ]);
    } catch (e) {
      console.error("Failed to save repair record inside Postgres database:", e);
    }
  }

  // Strategy 1: StructuralRepair (Programmatic bracket extraction, balancing, and LLM correction)
  async runStructuralRepair(brokenStr: string, errorMsg: string): Promise<{ success: boolean; parsed: any; latency: number; applied: string }> {
    const startTime = Date.now();
    let parsed: any = null;
    let success = false;
    let applied = "";

    // 1. Programmatic Bracket Extraction using regular expression
    try {
      const match = brokenStr.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
      if (match) {
        parsed = JSON.parse(match[0]);
        success = true;
        applied = "Bracket Extraction: Programmatically parsed JSON structure from text";
      }
    } catch (e) {
      // ignore, proceed to balancing
    }

    // 2. Programmatic repair: appending missing closing brackets
    if (!success) {
      try {
        let cleaned = brokenStr.trim();
        const openCount = (cleaned.match(/\{/g) || []).length;
        const closeCount = (cleaned.match(/\}/g) || []).length;
        if (openCount > closeCount) {
          cleaned = cleaned + "}".repeat(openCount - closeCount);
        }
        parsed = JSON.parse(cleaned);
        success = true;
        applied = "JSON Repair: Programmatically balanced missing trailing curly braces";
      } catch (e) {
        // ignore, fallback to LLM
      }
    }

    // 3. LLM Structural Correction fallback
    if (!success) {
      try {
        console.log(`[RepairEngine] StructuralRepair triggered via LLM.`);
        const response = await robustGenerateContent({
          model: "gemini-3.5-flash",
          contents: `You are a strict JSON Repair Engine. Repair this malformed, clipped, or syntactically incorrect JSON string. Fix missing braces, quotes, trailing commas, or brackets. Return ONLY clean, perfectly structured JSON. No markup blocks, no conversational preamble.\n\nBroken JSON:\n${brokenStr}\n\nSyntax/Parsing Error Context:\n${errorMsg}`,
          config: {
            responseMimeType: "application/json",
          },
        });
        const text = response.text || "{}";
        const cleanMatch = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
        parsed = JSON.parse(cleanMatch ? cleanMatch[0] : text);
        success = true;
        applied = "LLM Structural Repair: Corrected malformed brackets, quotes, and structural elements via Gemini API";
      } catch (err: any) {
        console.error("All structural repair options failed:", err);
        success = false;
        applied = `Structural repair failed: ${err.message || err}`;
        parsed = null;
      }
    }

    return { success, parsed, latency: Date.now() - startTime, applied };
  }

  // Strategy 2: FieldRepair (Isolates field, regenerates ONLY that field, integrates back)
  async runFieldRepair(fieldName: string, currentFieldData: any, errorMsg: string): Promise<{ success: boolean; parsed: any; latency: number; applied: string }> {
    const startTime = Date.now();
    let parsed: any = null;
    let success = false;
    let applied = "";

    try {
      console.log(`[RepairEngine] FieldRepair triggered for field: ${fieldName}`);
      const response = await robustGenerateContent({
        model: "gemini-3.5-flash",
        contents: `You are a Section Field Repair Engine.
We have an issue in the '${fieldName}' section of the specification.
Isolate and regenerate ONLY the '${fieldName}' field to fix the reported validation issues.
Do not lose any valuable context from the original section unless it is invalid.

Original section content:\n${JSON.stringify(currentFieldData, null, 2)}

Validation Errors to fix:\n${errorMsg}

Instruction: Fix the fields and return ONLY a valid JSON object matching the section structure.`,
        config: {
          responseMimeType: "application/json",
        },
      });

      const text = response.text || "{}";
      const cleanMatch = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
      parsed = JSON.parse(cleanMatch ? cleanMatch[0] : text);
      success = true;
      applied = `FieldRepair: Isolated and reconstructed field '${fieldName}' to fix validation errors`;
    } catch (err: any) {
      console.error(`FieldRepair failed for field ${fieldName}:`, err);
      success = false;
      applied = `FieldRepair failed for '${fieldName}': ${err.message || err}`;
      parsed = currentFieldData;
    }

    return { success, parsed, latency: Date.now() - startTime, applied };
  }

  // Strategy 3: ConsistencyRepair (aligns page-to-API, workflow-to-integration, database relations)
  async runConsistencyRepair(fullPayload: any, errorMsg: string): Promise<{ success: boolean; parsed: any; latency: number; applied: string }> {
    const startTime = Date.now();
    let parsed: any = null;
    let success = false;
    let applied = "";

    try {
      console.log(`[RepairEngine] ConsistencyRepair triggered.`);
      const response = await robustGenerateContent({
        model: "gemini-3.5-flash",
        contents: `You are an Application Consistency and Alignment Engine.
Align and fix deep cross-schema dependencies and references across:
1. page <-> API: ensure all frontend pages, layouts, forms, tables under "ui" match active HTTP REST API endpoints under "api".
2. workflow <-> integration: make sure automated workflow worksheet stubs map smoothly to active "Integrations" connectors (Slack, Stripe, WhatsApp, Gmail, Jira).
3. entity references: align all relational constraints, foreign keys, and entity structures between tables.

Current Specs JSON:\n${JSON.stringify(fullPayload, null, 2)}

Reported inconsistent references:\n${errorMsg}

Instruction: Correct these mismatches. Preserve all valid items. Return the entire corrected JSON specification.`,
        config: {
          responseMimeType: "application/json",
        },
      });

      const text = response.text || "{}";
      const cleanMatch = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
      parsed = JSON.parse(cleanMatch ? cleanMatch[0] : text);
      success = true;
      applied = "ConsistencyRepair: Corrected page-to-API routes, workflow connectors, and primary entity relations";
    } catch (err: any) {
      console.error("ConsistencyRepair failed:", err);
      success = false;
      applied = `ConsistencyRepair failed: ${err.message || err}`;
      parsed = fullPayload;
    }

    return { success, parsed, latency: Date.now() - startTime, applied };
  }

  async runRepairs(validationErrors: string[]): Promise<any> {
    this.broadcast("repair:started", { runId: this.runId });
    let repairedPayload = { ...this.payload };

    for (const errorStr of validationErrors) {
      const issueId = crypto.randomUUID();
      const detectedAt = new Date();
      let chosenStrategy: "StructuralRepair" | "FieldRepair" | "ConsistencyRepair" = "FieldRepair";
      let repairResult: { success: boolean; parsed: any; latency: number; applied: string } | null = null;

      // Classify the issue to determine strategy
      const lowercaseErr = errorStr.toLowerCase();
      if (
        lowercaseErr.includes("malformed") ||
        lowercaseErr.includes("bracket") ||
        lowercaseErr.includes("json") ||
        lowercaseErr.includes("syntax") ||
        lowercaseErr.includes("parse")
      ) {
        chosenStrategy = "StructuralRepair";
      } else if (
        lowercaseErr.includes("reference") ||
        lowercaseErr.includes("workflow") ||
        lowercaseErr.includes("cross") ||
        lowercaseErr.includes("consistency") ||
        lowercaseErr.includes("page") ||
        lowercaseErr.includes("route") ||
        lowercaseErr.includes("relation") ||
        lowercaseErr.includes("foreign") ||
        lowercaseErr.includes("align")
      ) {
        chosenStrategy = "ConsistencyRepair";
      } else {
        chosenStrategy = "FieldRepair";
      }

      const issue: RepairIssue = {
        issueId,
        issueType: this.determineIssueType(errorStr),
        severity: "CRITICAL",
        detectedAt,
        success: false,
        strategy: chosenStrategy,
        error: errorStr,
        outcome: "PENDING",
      };
      this.issues.push(issue);
      this.broadcast("repair:detected", { issue });

      // Run strategy
      if (chosenStrategy === "StructuralRepair") {
        const payloadText = JSON.stringify(repairedPayload);
        repairResult = await this.runStructuralRepair(payloadText, errorStr);
        if (repairResult.success && repairResult.parsed) {
          repairedPayload = { ...repairedPayload, ...repairResult.parsed };
        }
      } else if (chosenStrategy === "ConsistencyRepair") {
        repairResult = await this.runConsistencyRepair(repairedPayload, errorStr);
        if (repairResult.success && repairResult.parsed) {
          repairedPayload = { ...repairedPayload, ...repairResult.parsed };
        }
      } else {
        // FieldRepair - isolate database, api, ui or auth based on terms
        let fieldName = "database";
        if (lowercaseErr.includes("api") || lowercaseErr.includes("endpoint") || lowercaseErr.includes("route")) {
          fieldName = "api";
        } else if (lowercaseErr.includes("ui") || lowercaseErr.includes("page") || lowercaseErr.includes("component") || lowercaseErr.includes("layout")) {
          fieldName = "ui";
        } else if (lowercaseErr.includes("auth") || lowercaseErr.includes("permission") || lowercaseErr.includes("role")) {
          fieldName = "auth";
        }

        const currentFieldData = repairedPayload[fieldName] || {};
        repairResult = await this.runFieldRepair(fieldName, currentFieldData, errorStr);
        if (repairResult.success && repairResult.parsed) {
          repairedPayload[fieldName] = repairResult.parsed;
        }
      }

      issue.success = repairResult ? repairResult.success : false;
      issue.repairApplied = repairResult ? repairResult.applied : `Attempted ${chosenStrategy}`;
      issue.outcome = repairResult ? (repairResult.success ? "SUCCESS" : "FAILED") : "FAILED";
      issue.latency = repairResult ? repairResult.latency : 0;
      issue.repairedAt = new Date();

      await this.saveRepair(issue);
    }

    const engine = new ValidationEngine(repairedPayload);
    const valRes = engine.runAllValidations();

    for (const issue of this.issues) {
      issue.success = valRes.valid;
    }

    this.broadcast("repair:completed", {
      runId: this.runId,
      success: valRes.valid,
      issues: this.issues,
    });

    if (!valRes.valid) {
      console.warn("Repair completed with residual validation warnings:", valRes.errors.join(", "));
    }

    return repairedPayload;
  }

  private determineIssueType(errorMsg: string): string {
    const msg = errorMsg.toLowerCase();
    if (msg.includes("auth") || msg.includes("permission")) return "Authentication & authorization mismatch";
    if (msg.includes("relation") || msg.includes("foreign key") || msg.includes("entity")) return "Entity reference mismatch";
    if (msg.includes("endpoint") || msg.includes("route")) return "Missing backend endpoint";
    if (msg.includes("ui") || msg.includes("page") || msg.includes("component") || msg.includes("layout")) return "Frontend page mismatch";
    if (msg.includes("workflow") || msg.includes("integration") || msg.includes("connector")) return "Workflow connector mismatch";
    if (msg.includes("syntax") || msg.includes("json") || msg.includes("bracket")) return "Malformed JSON structure";
    return "Verification mismatch";
  }
}
