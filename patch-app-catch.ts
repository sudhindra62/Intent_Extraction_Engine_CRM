import fs from 'fs';

let code = fs.readFileSync('src/App.tsx', 'utf8');

const regex = /catch\s*\(\s*err:\s*any\s*\)\s*\{\s*addLog\(\`Pipeline error: \$\{err\.message\}\`,\s*"error"\);\s*console\.error\(err\);\s*\}/s;

const newCatch = `catch (err: any) {
      let parsedErr: any = err;
      try { parsedErr = JSON.parse(err.message); } catch(ex){}
      if (parsedErr && parsedErr.stage) {
         addLog(\`Critical Failure in stage: \${parsedErr.stage}\`, "error");
         addLog(\`Message: \${parsedErr.message}\`, "error");
         addLog(\`Root Cause: \${parsedErr.rootCause}\`, "error");
         if (parsedErr.stack) addLog(\`Stack: \${parsedErr.stack}\`, "error");
      } else {
         addLog(\`Execution Halted: \${err.message || 'Unknown Error'}\`, "error");
      }
      console.error(err);
    }`;

code = code.replace(regex, newCatch);

fs.writeFileSync('src/App.tsx', code);
