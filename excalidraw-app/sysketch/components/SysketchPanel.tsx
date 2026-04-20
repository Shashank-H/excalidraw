import { useMemo, useState } from "react";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { safelyParseJSON } from "@excalidraw/common";

import { requestReview } from "../ai/client";
import { parseReviewFeedback } from "../ai/parseFeedback";
import { buildReviewPrompt } from "../ai/promptBuilder";
import { parseDiagramModel } from "../parser/diagramParser";
import type { AISettings, ReviewFeedback } from "../types";

import "./sysketch.scss";

const LOCAL_KEY = "sysketch.ai.settings";
const SESSION_KEY = "sysketch.ai.settings.session";

const DEFAULT_SETTINGS: AISettings = {
  provider: "openai",
  apiKey: "",
  model: "gpt-4o-mini",
  openAIBaseUrl: "https://api.openai.com/v1",
  persistMode: "session",
};

const getDefaultModel = (provider: AISettings["provider"]) => {
  switch (provider) {
    case "anthropic":
      return "claude-3-5-haiku-latest";
    case "gemini":
      return "gemini-1.5-flash";
    default:
      return "gpt-4o-mini";
  }
};

const loadSettings = (): AISettings => {
  const fromSession = safelyParseJSON(sessionStorage.getItem(SESSION_KEY) ?? "");
  const fromLocal = safelyParseJSON(localStorage.getItem(LOCAL_KEY) ?? "");
  const saved = (fromSession || fromLocal) as Partial<AISettings> | null;

  if (!saved) {
    return DEFAULT_SETTINGS;
  }

  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    model:
      typeof saved.model === "string" && saved.model.trim().length > 0
        ? saved.model
        : getDefaultModel(saved.provider ?? DEFAULT_SETTINGS.provider),
  };
};

const saveSettings = (settings: AISettings) => {
  const value = JSON.stringify(settings);

  if (settings.persistMode === "local") {
    localStorage.setItem(LOCAL_KEY, value);
    sessionStorage.removeItem(SESSION_KEY);
    return;
  }

  sessionStorage.setItem(SESSION_KEY, value);
  localStorage.removeItem(LOCAL_KEY);
};

const highlightNodeIds = (
  excalidrawAPI: ExcalidrawImperativeAPI,
  nodeIds: string[] | undefined,
) => {
  const selectedElementIds = (nodeIds ?? []).reduce(
    (result, id) => {
      result[id] = true;
      return result;
    },
    {} as AppState["selectedElementIds"],
  );

  excalidrawAPI.updateScene({ appState: { selectedElementIds } });
};

export const SysketchPanel = ({
  excalidrawAPI,
}: {
  excalidrawAPI: ExcalidrawImperativeAPI;
}) => {
  const [settings, setSettings] = useState<AISettings>(loadSettings);
  const [userPrompt, setUserPrompt] = useState("");
  const [feedback, setFeedback] = useState<ReviewFeedback | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [error, setError] = useState("");

  const canReview = useMemo(() => settings.apiKey.trim().length > 0, [settings]);

  const onSettingsChange = (next: Partial<AISettings>) => {
    const updated = { ...settings, ...next };
    setSettings(updated);
    saveSettings(updated);
  };

  const onReview = async (presetPrompt?: string) => {
    if (!canReview) {
      setError("Add your API key first.");
      return;
    }

    const sceneElements = excalidrawAPI.getSceneElementsIncludingDeleted();
    const diagram = parseDiagramModel(sceneElements);

    setIsReviewing(true);
    setError("");

    try {
      const llmPrompt = buildReviewPrompt({
        diagram,
        userPrompt: presetPrompt ?? userPrompt,
      });

      const response = await requestReview({
        provider: settings.provider,
        apiKey: settings.apiKey,
        model: settings.model,
        openAIBaseUrl: settings.openAIBaseUrl,
        prompt: llmPrompt,
      });

      setFeedback(parseReviewFeedback(response));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Review failed";
      setError(message);
    } finally {
      setIsReviewing(false);
    }
  };

  return (
    <div className="sysketch-panel">
      <h2 className="sysketch-title">Sysketch AI Review</h2>

      <div className="sysketch-settings">
        <label>
          Provider
          <select
            value={settings.provider}
            onChange={(event) => {
              const provider = event.target.value as AISettings["provider"];
              onSettingsChange({ provider, model: getDefaultModel(provider) });
            }}
          >
            <option value="openai">OpenAI</option>
            <option value="anthropic">Anthropic</option>
            <option value="gemini">Gemini</option>
          </select>
        </label>
        <label>
          Model
          <input
            value={settings.model}
            onChange={(event) => onSettingsChange({ model: event.target.value })}
            placeholder="Model name"
          />
        </label>
        <label>
          API key
          <input
            type="password"
            value={settings.apiKey}
            onChange={(event) => onSettingsChange({ apiKey: event.target.value })}
            placeholder="Paste your API key"
          />
        </label>

        {settings.provider === "openai" && (
          <label>
            OpenAI-compatible endpoint
            <input
              value={settings.openAIBaseUrl}
              onChange={(event) =>
                onSettingsChange({ openAIBaseUrl: event.target.value })
              }
              placeholder="https://api.openai.com/v1"
            />
          </label>
        )}
        <label>
          Persistence
          <select
            value={settings.persistMode}
            onChange={(event) =>
              onSettingsChange({
                persistMode: event.target.value as AISettings["persistMode"],
              })
            }
          >
            <option value="session">Session only</option>
            <option value="local">Save locally</option>
          </select>
        </label>
      </div>

      <textarea
        className="sysketch-prompt"
        placeholder="Optional prompt for this architecture review"
        value={userPrompt}
        onChange={(event) => setUserPrompt(event.target.value)}
        rows={4}
      />

      <div className="sysketch-actions">
        <button onClick={() => onReview()} disabled={isReviewing || !canReview}>
          {isReviewing ? "Reviewing..." : "Review diagram"}
        </button>
        <button onClick={() => onReview("What's missing?")} disabled={isReviewing || !canReview}>
          What's missing?
        </button>
        <button
          onClick={() => onReview("Explain this system")}
          disabled={isReviewing || !canReview}
        >
          Explain this system
        </button>
      </div>

      {error && <div className="sysketch-error">{error}</div>}

      {feedback && (
        <div className="sysketch-feedback">
          <h3>Summary</h3>
          <p>{feedback.summary || "No summary returned."}</p>

          <h3>Issues</h3>
          <ul>
            {feedback.issues.map((issue, index) => (
              <li key={`${issue.title}-${index}`}>
                <button
                  className="sysketch-link"
                  onClick={() => highlightNodeIds(excalidrawAPI, issue.relatedNodeIds)}
                >
                  <strong>[{issue.severity}] {issue.title}</strong>
                </button>
                <div>{issue.details}</div>
              </li>
            ))}
          </ul>

          <h3>Suggestions</h3>
          <ul>
            {feedback.suggestions.map((suggestion, index) => (
              <li key={`${suggestion.title}-${index}`}>
                <button
                  className="sysketch-link"
                  onClick={() =>
                    highlightNodeIds(excalidrawAPI, suggestion.relatedNodeIds)
                  }
                >
                  <strong>{suggestion.title}</strong>
                </button>
                <div>{suggestion.details}</div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
