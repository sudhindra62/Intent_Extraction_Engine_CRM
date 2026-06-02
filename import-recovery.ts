import fs from 'fs';

let serverCode = fs.readFileSync('server.ts', 'utf8');

if (!serverCode.includes('RecoveryExecutor')) {
  serverCode = `import { RecoveryExecutor } from "./src/recoveryExecutor";\nimport { IntentSchema, ArchitectureSchema, DatabaseSchema, ApiSchema, UiSchema, AuthSchema } from "./src/validator";\n` + serverCode;
  fs.writeFileSync('server.ts', serverCode);
}
