import type { ExcalidrawElement } from "@excalidraw/element/types";

import type { DiagramModel } from "../types";

const COMPONENT_HINTS: Array<{ pattern: RegExp; type: string }> = [
  { pattern: /gateway|ingress|api/i, type: "api" },
  { pattern: /cache|redis|memcache/i, type: "cache" },
  { pattern: /queue|kafka|sqs|pubsub|rabbit/i, type: "queue" },
  { pattern: /db|database|postgres|mysql|dynamo|mongo/i, type: "database" },
  { pattern: /service|worker|processor|backend/i, type: "service" },
  { pattern: /client|mobile|web|frontend|ui/i, type: "client" },
];

const inferNodeType = (label: string) => {
  const match = COMPONENT_HINTS.find((hint) => hint.pattern.test(label));
  return match?.type ?? "component";
};

const getBoundElementId = (
  element: ExcalidrawElement,
  side: "start" | "end",
): string | null => {
  if (element.type !== "arrow") {
    return null;
  }

  const binding = side === "start" ? element.startBinding : element.endBinding;
  return binding?.elementId ?? null;
};

const getElementLabel = (
  element: ExcalidrawElement,
  labelMap: Map<string, string>,
): string => {
  if (element.type === "text") {
    return element.text.trim();
  }

  return (labelMap.get(element.id) ?? "").trim();
};

export const parseDiagramModel = (
  elements: readonly ExcalidrawElement[],
): DiagramModel => {
  const labelMap = new Map<string, string>();

  elements.forEach((element) => {
    if (element.type === "text" && element.containerId) {
      labelMap.set(element.containerId, element.text);
    }
  });

  const nodes = elements
    .filter((element) => element.type !== "arrow" && element.type !== "text")
    .map((element) => {
      const label = getElementLabel(element, labelMap);
      return {
        id: element.id,
        label,
        type: inferNodeType(label),
      };
    })
    .filter((node) => node.label.length > 0);

  const nodeIds = new Set(nodes.map((node) => node.id));

  const edges = elements
    .filter((element) => element.type === "arrow")
    .map((arrow) => {
      const from = getBoundElementId(arrow, "start");
      const to = getBoundElementId(arrow, "end");
      if (!from || !to || !nodeIds.has(from) || !nodeIds.has(to)) {
        return null;
      }
      return { from, to };
    })
    .filter((edge): edge is { from: string; to: string } => !!edge);

  return {
    nodes,
    edges,
    rawLabels: nodes.map((node) => node.label),
  };
};
