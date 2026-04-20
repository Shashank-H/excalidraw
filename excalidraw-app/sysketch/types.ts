export type AIProvider = "openai" | "anthropic" | "gemini";

export type DiagramModel = {
  nodes: { id: string; label: string; type: string }[];
  edges: { from: string; to: string }[];
  rawLabels: string[];
};

export type ReviewIssue = {
  title: string;
  details: string;
  severity: "low" | "medium" | "high";
  relatedNodeIds?: string[];
};

export type ReviewSuggestion = {
  title: string;
  details: string;
  relatedNodeIds?: string[];
};

export type ReviewFeedback = {
  summary: string;
  issues: ReviewIssue[];
  suggestions: ReviewSuggestion[];
};

export type AISettings = {
  provider: AIProvider;
  apiKey: string;
  model: string;
  openAIBaseUrl: string;
  persistMode: "session" | "local";
};
