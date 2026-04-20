import type { DiagramModel } from "../types";

export const buildReviewPrompt = (params: {
  diagram: DiagramModel;
  userPrompt: string;
}) => {
  const { diagram, userPrompt } = params;

  return `You are a senior system design expert.

Analyze this architecture:
${JSON.stringify(diagram, null, 2)}

User request:
${userPrompt || "Review the architecture and identify improvements."}

Return STRICT JSON in this shape:
{
  "summary": "string",
  "issues": [
    {
      "title": "string",
      "details": "string",
      "severity": "low|medium|high",
      "relatedNodeIds": ["string"]
    }
  ],
  "suggestions": [
    {
      "title": "string",
      "details": "string",
      "relatedNodeIds": ["string"]
    }
  ]
}`;
};
