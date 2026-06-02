import fs from 'fs';
let serverCode = fs.readFileSync('server.ts', 'utf8');

serverCode = serverCode.replace(`  // Generic error handler to prevent HTML responses
  app.use((err: any, req: any, res: any, next: any) => {
    console.error('Unhandled Express Error:', err);
    res.status(err.status || 500).json({
      error: true,
      message: err.message || 'Internal Server Error'
    });
  });`, '');

serverCode = serverCode.replace(`  app.listen(PORT, "0.0.0.0", () => {`, `  app.use((err: any, req: any, res: any, next: any) => {
    console.error('Unhandled Express Error:', err);
    if (!res.headersSent) {
      res.status(err.status || 500).json({
        error: true,
        message: err.message || 'Internal Server Error'
      });
    }
  });

  app.listen(PORT, "0.0.0.0", () => {`);

fs.writeFileSync('server.ts', serverCode);
