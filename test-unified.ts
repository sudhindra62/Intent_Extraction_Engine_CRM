import http from 'http';

async function request(path: string, options: any = {}) {
  return new Promise<{status: number, data: any}>((resolve, reject) => {
    const req = http.request(`http://localhost:3000${path}`, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode || 500, data: JSON.parse(data || '{}') });
        } catch (e) {
          resolve({ status: res.statusCode || 500, data });
        }
      });
    });
    if (options.body) req.write(options.body);
    req.on('error', reject);
    req.end();
  });
}

async function runTest() {
  const payload = JSON.stringify({ prompt: "Build a todo app" });
  const res = await request('/api/generate-all-schemas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
  });
  console.log(JSON.stringify(res.data, null, 2));
}

runTest();
