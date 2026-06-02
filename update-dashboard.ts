import fs from "fs";

let appCode = fs.readFileSync("src/App.tsx", "utf8");

const quotaCards = `
<div className="metric-card rounded-2xl p-6 flex flex-col items-center justify-center text-center col-span-2 md:col-span-1 bg-[rgba(255,178,56,0.15)] border border-[rgba(255,178,56,0.3)]">
  <span className="metric-value relative z-10 text-4xl font-black text-[#FFB238]">
    {metrics?.quota ? metrics.quota.dailyRequests : "--"}
  </span>
  <span className="metric-label relative z-10 text-xs uppercase tracking-widest mt-3 font-bold text-[#FFB238]/70">
    Daily Requests
  </span>
</div>
<div className="metric-card rounded-2xl p-6 flex flex-col items-center justify-center text-center col-span-2 md:col-span-1 bg-[rgba(255,178,56,0.15)] border border-[rgba(255,178,56,0.3)]">
  <span className="metric-value relative z-10 text-4xl font-black text-[#FFB238]">
    {metrics?.quota ? metrics.quota.remainingRequests : "--"}
  </span>
  <span className="metric-label relative z-10 text-xs uppercase tracking-widest mt-3 font-bold text-[#FFB238]/70">
    Remaining Requests
  </span>
</div>
<div className="metric-card rounded-2xl p-6 flex flex-col items-center justify-center text-center col-span-2 md:col-span-1 bg-[rgba(255,178,56,0.15)] border border-[rgba(255,178,56,0.3)]">
  <span className="metric-value relative z-10 text-4xl font-black text-[#FFB238]">
    ${"$"}{metrics?.quota ? metrics.quota.estimatedPipelineCost.toFixed(2) : "--"}
  </span>
  <span className="metric-label relative z-10 text-xs uppercase tracking-widest mt-3 font-bold text-[#FFB238]/70">
    Est. Cost
  </span>
</div>
`;

appCode = appCode.replace('<div className="grid grid-cols-2 md:grid-cols-5 gap-6 relative z-10">', '<div className="grid grid-cols-2 lg:grid-cols-8 gap-6 relative z-10">' + quotaCards);

fs.writeFileSync("src/App.tsx", appCode);
