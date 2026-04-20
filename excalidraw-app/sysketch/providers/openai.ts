const DEFAULT_OPENAI_BASE_URL = "https://api.openai.com/v1";

export const runOpenAIReview = async (params: {
  apiKey: string;
  model: string;
  prompt: string;
  baseUrl?: string;
  signal?: AbortSignal;
}) => {
  const normalizedBaseUrl = (params.baseUrl || DEFAULT_OPENAI_BASE_URL).replace(
    /\/+$/,
    "",
  );

  const response = await fetch(`${normalizedBaseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.apiKey}`,
    },
    body: JSON.stringify({
      model: params.model,
      messages: [
        {
          role: "user",
          content: params.prompt,
        },
      ],
      temperature: 0.2,
    }),
    signal: params.signal,
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content ?? "";
};
