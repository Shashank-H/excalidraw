import { safelyParseJSON } from "@excalidraw/common";

import type { ReviewFeedback } from "../types";

const toFeedback = (value: unknown): ReviewFeedback | null => {
  if (!value || typeof value !== "object") {
    return null;
  }

  const raw = value as Partial<ReviewFeedback>;
  if (typeof raw.summary !== "string") {
    return null;
  }

  return {
    summary: raw.summary,
    issues: Array.isArray(raw.issues)
      ? raw.issues
          .filter((item) => item && typeof item === "object")
          .map((item) => {
            const issue = item as Record<string, unknown>;
            return {
              title: String(issue.title ?? "Issue"),
              details: String(issue.details ?? ""),
              severity:
                issue.severity === "high" ||
                issue.severity === "medium" ||
                issue.severity === "low"
                  ? issue.severity
                  : "medium",
              relatedNodeIds: Array.isArray(issue.relatedNodeIds)
                ? issue.relatedNodeIds.map(String)
                : [],
            };
          })
      : [],
    suggestions: Array.isArray(raw.suggestions)
      ? raw.suggestions
          .filter((item) => item && typeof item === "object")
          .map((item) => {
            const suggestion = item as Record<string, unknown>;
            return {
              title: String(suggestion.title ?? "Suggestion"),
              details: String(suggestion.details ?? ""),
              relatedNodeIds: Array.isArray(suggestion.relatedNodeIds)
                ? suggestion.relatedNodeIds.map(String)
                : [],
            };
          })
      : [],
  };
};

export const parseReviewFeedback = (rawResponse: string): ReviewFeedback => {
  const parsed = safelyParseJSON(rawResponse);

  if (parsed) {
    const feedback = toFeedback(parsed);
    if (feedback) {
      return feedback;
    }
  }

  const jsonInText = rawResponse.match(/\{[\s\S]*\}/)?.[0] ?? "";
  const parsedEmbedded = safelyParseJSON(jsonInText);
  const feedback = parsedEmbedded ? toFeedback(parsedEmbedded) : null;

  if (feedback) {
    return feedback;
  }

  return {
    summary: rawResponse.trim(),
    issues: [],
    suggestions: [],
  };
};
