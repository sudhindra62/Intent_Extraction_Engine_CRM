import fs from 'fs';

let code = fs.readFileSync('src/App.tsx', 'utf8');

const regex = /addLog\("Pipeline execution finished\.", "success"\);/g;

const summaryCode = `
      const totalRepairAttempts = (intent.repairAttempts||0) + (arch.repairAttempts||0) + (db.repairAttempts||0) + (api.repairAttempts||0) + (ui.repairAttempts||0) + (auth.repairAttempts||0);
      const stageStatusStr = \`Intent: \${intent.success?'OK':'FAIL'}, Arch: \${arch.success?'OK':'FAIL'}, DB: \${db.success?'OK':'FAIL'}, API: \${api.success?'OK':'FAIL'}, UI: \${ui.success?'OK':'FAIL'}, Auth: \${auth.success?'OK':'FAIL'}\`;
      const validationResultStr = val.valid ? 'Passed' : 'Failed';
      const recoveryResultStr = totalRepairAttempts > 0 ? (val.valid ? 'Recovered Successfully' : 'Recovery Failed') : 'No Recovery Needed';
      
      addLog(\`--- FINAL PIPELINE LOG ---\`, "info");
      addLog(\`Stage Status: \${stageStatusStr}\`, "info");
      addLog(\`Repair Attempts: \${totalRepairAttempts}\`, "info");
      addLog(\`Validation Result: \${validationResultStr}\`, "info");
      addLog(\`Recovery Result: \${recoveryResultStr}\`, "info");
      addLog("Pipeline execution finished.", "success");
`;

code = code.replace(regex, summaryCode);

fs.writeFileSync('src/App.tsx', code);
