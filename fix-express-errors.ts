import fs from 'fs';
let serverCode = fs.readFileSync('server.ts', 'utf8');

serverCode = serverCode.replace(/res\s*\.status\(500\)\s*\.json\(\{\s*error:\s*([^}]+)\s*\}\)/g, (match, p1) => {
  const errMsg = p1.trim();
  return `res.status(500).json({ error: true, message: ${errMsg} })`;
});

fs.writeFileSync('server.ts', serverCode);
