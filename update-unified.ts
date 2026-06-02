import fs from 'fs';

let unifiedCode = fs.readFileSync('src/unifiedGenerator.ts', 'utf8');

unifiedCode = unifiedCode.replace(\`    let resultPayload;
    try {
      QuotaManager.increment();
      const response = await ai.models.generateContent({\`, \`    let resultPayload;
    
    const delays = [10000, 30000, 60000];
    let attempt = 0;
    
    while(true) {
      try {
        QuotaManager.increment();
        const response = await ai.models.generateContent({\`);

unifiedCode = unifiedCode.replace(\`resultPayload.source = "GEMINI";
    } catch (err: any) {\`, \`resultPayload.source = "GEMINI";
        break; // Success
      } catch (err: any) {\`);

unifiedCode = unifiedCode.replace(\`        resultPayload = this.localFallbackMode(prompt).data;
        resultPayload.source = "LOCAL_GENERATION_MODE";
      }
    }\`, \`         if (attempt < delays.length && !err.message?.includes("429") && !err.message?.includes("RESOURCE_EXHAUSTED")) {
            await new Promise(r => setTimeout(r, delays[attempt]));
            attempt++;
            continue;
         }
         
         if (err.message && (err.message.includes("429") || err.message.includes("RESOURCE_EXHAUSTED"))) {
           QuotaManager.currentRequests = QuotaManager.maxRequests;
         }

         resultPayload = this.localFallbackMode(prompt).data;
         resultPayload.source = "LOCAL_GENERATION_MODE";
         break;
      }
    }\`);

fs.writeFileSync('src/unifiedGenerator.ts', unifiedCode);
