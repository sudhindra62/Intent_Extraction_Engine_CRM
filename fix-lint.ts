import fs from 'fs';

let serverCode = fs.readFileSync('server.ts', 'utf8');

if (!serverCode.includes('import { RecoveryExecutor }')) {
  serverCode = `import { RecoveryExecutor } from "./src/recoveryExecutor";\nimport { IntentSchema, ArchitectureSchema, DatabaseSchema, ApiSchema, UiSchema, AuthSchema } from "./src/validator";\n` + serverCode;
  fs.writeFileSync('server.ts', serverCode);
}

let executorCode = fs.readFileSync('src/recoveryExecutor.ts', 'utf8');
executorCode = executorCode.replace("validationResult.error.errors.map", "validationResult.error.issues.map");
fs.writeFileSync('src/recoveryExecutor.ts', executorCode);
