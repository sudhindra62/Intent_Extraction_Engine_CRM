import { getDb } from "./pgDb";

export interface ValidationReport {
  frontendPass: boolean;
  backendPass: boolean;
  databasePass: boolean;
  authPass: boolean;
  overallScore: number;
  details: {
    frontendErrors: string[];
    frontendFixes: string[];
    backendErrors: string[];
    backendFixes: string[];
    databaseErrors: string[];
    databaseFixes: string[];
    authErrors: string[];
    authFixes: string[];
  };
}

export class RuntimeValidator {
  private runId: string;
  private wsClients: Set<any>;
  private payload: any;

  constructor(runId: string, payload: any, wsClients: Set<any>) {
    this.runId = runId;
    this.payload = payload;
    this.wsClients = wsClients;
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

  async runValidation(): Promise<ValidationReport> {
    this.broadcast("runtime:started", { runId: this.runId });

    const report: ValidationReport = {
      frontendPass: true,
      backendPass: true,
      databasePass: true,
      authPass: true,
      overallScore: 100,
      details: {
        frontendErrors: [],
        frontendFixes: [],
        backendErrors: [],
        backendFixes: [],
        databaseErrors: [],
        databaseFixes: [],
        authErrors: [],
        authFixes: [],
      },
    };

    // Frontend validation
    if (
      !this.payload.ui ||
      !this.payload.ui.pages ||
      this.payload.ui.pages.length === 0
    ) {
      report.frontendPass = false;
      report.details.frontendErrors.push("Missing UI pages in schema.");
      report.details.frontendFixes.push(
        "Ensure Intent Engine specifies required views.",
      );
    }
    // Simulate component check
    if (!this.payload.ui || !this.payload.ui.components) {
      report.frontendPass = false;
      report.details.frontendErrors.push("Missing reusable components.");
      report.details.frontendFixes.push(
        "Extract repeating UI elements into components list.",
      );
    }

    // Backend validation
    if (
      !this.payload.api ||
      !this.payload.api.endpoints ||
      this.payload.api.endpoints.length === 0
    ) {
      report.backendPass = false;
      report.details.backendErrors.push("No API endpoints defined.");
      report.details.backendFixes.push(
        "Generate REST controllers for all database entities.",
      );
    }

    // Database validation
    if (
      !this.payload.database ||
      !this.payload.database.tables ||
      this.payload.database.tables.length === 0
    ) {
      report.databasePass = false;
      report.details.databaseErrors.push("Empty database schema.");
      report.details.databaseFixes.push(
        "Generate relational tables matching architecture entities.",
      );
    }

    // Auth validation
    if (
      !this.payload.auth ||
      !this.payload.auth.roles ||
      this.payload.auth.roles.length === 0
    ) {
      report.authPass = false;
      report.details.authErrors.push("No authentication roles defined.");
      report.details.authFixes.push("Define base USER and ADMIN roles.");
    }

    let passes = 0;
    if (report.frontendPass) passes += 1;
    if (report.backendPass) passes += 1;
    if (report.databasePass) passes += 1;
    if (report.authPass) passes += 1;

    report.overallScore = Math.floor((passes / 4) * 100);

    // Save report
    try {
      const db = getDb();
      await db.query(
        `
        INSERT INTO runtime_validations (
          run_id, frontend_pass, backend_pass, database_pass, auth_pass, overall_score, details
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (run_id) DO UPDATE SET
          frontend_pass = $2, backend_pass = $3, database_pass = $4, auth_pass = $5,
          overall_score = $6, details = $7
      `,
        [
          this.runId,
          report.frontendPass,
          report.backendPass,
          report.databasePass,
          report.authPass,
          report.overallScore,
          JSON.stringify(report.details),
        ],
      );
    } catch (e) {
      console.error("Failed to save runtime validation report", e);
    }

    this.broadcast("runtime:completed", { runId: this.runId, report });

    return report;
  }
}
