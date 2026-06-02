import fs from 'fs';
let serverCode = fs.readFileSync('server.ts', 'utf8');

serverCode = serverCode.replace(/message: true, message: /g, "message: ");

fs.writeFileSync('server.ts', serverCode);
