export interface StageConfig {
  provider: string;
  model: string;
  maxCost: number; // custom unit or USD
  latencyThreshold: number; // in milliseconds
  retryLimit: number;
}

export interface ModelRoutingConfig {
  intent: {
    primary: StageConfig;
    fallback: StageConfig;
  };
  schema: {
    primary: StageConfig;
    fallback: StageConfig;
  };
  appspec: {
    primary: StageConfig;
    fallback: StageConfig;
  };
  repair: {
    strategy: "use_originating_provider";
    escalateOnce: boolean;
    primary: StageConfig;
    fallback: StageConfig;
  };
  universal: StageConfig;
}

export const modelRoutingConfig: ModelRoutingConfig = {
  intent: {
    primary: {
      provider: "Groq",
      model: "llama3-70b-8192",
      maxCost: 0.001,
      latencyThreshold: 3000,
      retryLimit: 3,
    },
    fallback: {
      provider: "GPT4o-mini",
      model: "gpt-4o-mini",
      maxCost: 0.002,
      latencyThreshold: 4000,
      retryLimit: 2,
    },
  },
  schema: {
    primary: {
      provider: "Gemini Pro",
      model: "gemini-1.5-pro",
      maxCost: 0.015,
      latencyThreshold: 8000,
      retryLimit: 3,
    },
    fallback: {
      provider: "Claude Sonnet",
      model: "claude-3-5-sonnet-20241022",
      maxCost: 0.03,
      latencyThreshold: 10000,
      retryLimit: 2,
    },
  },
  appspec: {
    primary: {
      provider: "GPT4o",
      model: "gpt-4o",
      maxCost: 0.02,
      latencyThreshold: 6000,
      retryLimit: 3,
    },
    fallback: {
      provider: "DeepSeek",
      model: "deepseek-coder",
      maxCost: 0.004,
      latencyThreshold: 5000,
      retryLimit: 2,
    },
  },
  repair: {
    strategy: "use_originating_provider",
    escalateOnce: true,
    primary: {
      provider: "Gemini Pro",
      model: "gemini-1.5-pro",
      maxCost: 0.015,
      latencyThreshold: 6000,
      retryLimit: 2,
    },
    fallback: {
      provider: "Claude Sonnet",
      model: "claude-3-5-sonnet-20241022",
      maxCost: 0.03,
      latencyThreshold: 8000,
      retryLimit: 1,
    }
  },
  universal: {
    provider: "OpenRouter",
    model: "google/gemini-2.1-flash",
    maxCost: 0.01,
    latencyThreshold: 5000,
    retryLimit: 3,
  },
};
