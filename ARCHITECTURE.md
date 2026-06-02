# 📐 System Architecture Specification

The AI Schema Co-Pilot is built around a secure, resilient **asynchronous co-pilot engine** designed to prevent structural validation drift in LLM-generated specs. It ensures 100% compliant application configurations, even when underlying API rates or schema formats shift.

---

## 🏗 High-Level Architecture Block Diagram

```
                 +--------------------------------------------+
                 |            React SPA Dashboard             |
                 | (Event Loggers, Visual Trees, Metrics Tabs) |
                 +---------------------+----------------------+
                                       |
                   HTTP POST (Prompt)  |  SSE Streams & WebSockets
                                       v
                 +--------------------------------------------+
                 |            Express API Server              |
                 | (Routes, Job Dispatchers, SSE Controllers)  |
                 +----+----------------------------------+----+
                      |                                  |
                      | Execute Pipeline                 | Manual Repair Requests
                      v                                  v
+----------------------------------------+     +----------------------------------------+
|       Generation Pipeline Dispatcher   |     |             Repair Engine              |
+---------------------+------------------+     +-------------------+--------------------+
                      |                                            |
                      +---+------------------+                     |
                          | (Try LLM Generate)                     | Uses
                          v                  |                     v
         +---------------------------------+ |  +---------------------------------------+
         |     Gemini / Claude API Proxy   | |  |    - StructuralRepair (Bracket parse) |
         | (Multi-Stage Schema Synthesis)  | |  |    - FieldRepair (Isolate and heal)   |
         |                                 | |  |    - ConsistencyRepair (Cross-align)  |
         +----------------+----------------+ |  +-------------------+-------------------+
                          |                  |                      |
                          | (If Limit/Error) |                      |
                          v                  |                      | Write / Read Diagnostics
         +---------------------------------+ |                      v
         |  Local Deterministic Generator  |<+          +-----------------------+
         |    (Perfect Template Seed)      |            |  PostgreSQL Database  |
         +----------------+----------------+            | (Schema Logs & Store) |
                          |                             +-----------------------+
                          v
               +----------------------+
               |  Validation Engine   |
               | (Format, Cross-Check)|
               +----------------------+
```

---

## 🔄 Dual-Engine Framework Mechanics

To guarantee that the application user interface is always functional, the system works through a dual-engine structural validation framework:

1. **AI Generation Engine (Gemini / Claude API)**: Resolves requests using generative prompts, translating human intentions into strict multi-stage JSON configurations representing Frontend, Backend, Integrations, Auth, Database, and Workflows schemas.
2. **Local Deterministic Generator**: Acts as an instant fallback engine. If rate-limits occur or AI endpoints are down, it generates a perfectly structure-compliant seed payload. This maintains system resilience.

---

## ⚡ SSE and WebSocket Notification Sync

* **SSE (Server-Sent Events)**: Serves as the primary unidirectional streaming channel to update the frontend about active background job pipelines. As each generation stage (Auth, DB, Forms, APIs, Integrations) completes, it stream-emits lightweight transaction logs.
* **WebSockets**: Leveraged by the **Repair Engine** to broadcast active healing actions (detecting, repairing, completing) in real time to the applet dashboard without blocking ongoing REST API requests.

---

## 🛡 The Multi-Tiered Strategic Repair Engine

Malformed structure or invalid relational links are handled programmatically through three targeted recovery strategies:

### 📑 1. StructuralRepair
Used to repair broken strings and malformed brackets.
* **Extraction**: Uses Regex to isolate first and last bracket pairs.
* **Balancing**: Measures open and close brackets, dynamically appending missing trailing formatting characters to establish valid JSON.
* **AI Fallback**: Invokes a strict corrector prompt with Gemini to resolve missing trailing quotes or comma issues.

### 🧩 2. FieldRepair
Triggered when a specific section key fails validations.
* **Process**: Isolates only the corrupted section (e.g., `database` configuration list). Passes the broken data block and specific compiler logs to Gemini, requesting it to correct spelling mistakes or fix formatting without disturbing adjacent components.

### 🔗 3. ConsistencyRepair
Invoked for deep relational mismatches.
* **Alignment Rules**: Harmonizes cross-sectional references. Corrects UI layouts so they only refer to existing API endpoints. Sanitizes database entity relationships to eliminate orphaned tables and maps workflow connectors cleanly to registered visual interfaces.
