export const runAnthropicReview = async (params: {
  apiKey: string;
  model: string;
  prompt: string;
  signal?: AbortSignal;
}) => {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": params.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: params.model,
      max_tokens: 1200,
      messages: [{ role: "user", content: params.prompt }],
    }),
    signal: params.signal,
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const data = await response.json();
  const textContent = Array.isArray(data?.content)
    ? data.content.find((item: { type?: string }) => item.type === "text")
    : null;
  return textContent?.text ?? "";
};
