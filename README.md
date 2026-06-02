# ⚡ AI Schema Co-Pilot (Dual-Engine Asynchronous pipeline)

AI Schema Co-Pilot is a high-performance full-stack application for building, validating, simulating, and auto-healing software application specifications. Featuring a multi-stage **asynchronous generation pipeline** powered by **Server-Sent Events (SSE)**, dynamic Claude-to-Gemini model fallback, a PostgreSQL execution store, and a multi-tiered **Strategic Repair Engine**.

---

## 🚀 5-Minute Setup Guide

Follow these steps to run the application locally or in containers:

### 1. Prerequisite Installations
Ensure you have the following installed on your host system:
* **Node.js** (v18.x or higher)
* **npm** (v9.x or higher)
* **PostgreSQL** (v14 or higher, running locally or on a cloud provider)

---

### 2. Database Setup
Create an empty database named `schema_copilot` (or your preferred name) in PostgreSQL:
```sql
CREATE DATABASE schema_copilot;
```
*(The application automatically runs migrations when launched, creating all necessary relations: `generation_runs`, `schema_repairs`, `runtime_validations`, `determinism_logs`, etc.)*

---

### 3. Environment Allocation
Create a `.env` file in the project's root folder:
```env
# Server Ingress Port
PORT=3000

# PostgreSQL Connection String
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/schema_copilot

# Server-Side Gemini API Key (Secret)
GEMINI_API_KEY=your_gemini_api_key_goes_here
```

---

### 4. Build & Install Dependencies
Run the installation and standard production bundled compilation:
```bash
# Install NPM packages
npm install

# Run TypeScript build and bundle backend server using esbuild
npm run build
```

---

### 5. Running the Application
#### Development Mode (With Live Transpilation & Fast Refresh)
```bash
npm run dev
```

#### Production Mode
```bash
npm start
```
Once started, navigate to **`http://localhost:3000`** in any web browser to access the complete workspace.

---

## 🛠 Features At A Glance
* **Unified SSE Multi-Stage Pipeline**: Translates prompt requirements to 6 structured schemas asynchronously in real-time.
* **Auto-Repair Terminal**: Dynamic user controls to manually request healing interventions on specific schema failures via `POST /api/generate/:jobId/repair`.
* **Determinism Engine**: Runs high-load consistency and compliance audits.
* **Trace Timeline & Analytics**: Complete visualization of the healing process, latencies, success rates, and errors.
