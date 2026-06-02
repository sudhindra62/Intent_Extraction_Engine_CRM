import fs from 'fs';
let serverCode = fs.readFileSync('server.ts', 'utf8');

if (serverCode.includes('// Catch-all for unhandled API routes before Vite fallback')) {
  console.log('Already updated');
  process.exit(0);
}

serverCode = serverCode.replace(`  // Vite middleware for development`, `  // Catch-all for unhandled API routes before Vite fallback
  app.use("/api", (req, res, next) => {
    if (!res.headersSent) {
      res.status(404).json({ error: true, message: "API route not found" });
    } else {
      next();
    }
  });

  // Vite middleware for development`);

fs.writeFileSync('server.ts', serverCode);
