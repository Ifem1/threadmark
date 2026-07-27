import { genLayerKnowledgeAdapter } from "./genlayer-knowledge-adapter";
import type { KnowledgeAdapter } from "./knowledge-adapter";

/**
 * Single source of truth for which adapter backs the UI. There is no mock
 * adapter in this codebase: every read/write goes through the live
 * GenLayer adapter, which itself resolves to empty results until the
 * Threadmark Intelligent Contract is deployed to StudioNet. NEXT_PUBLIC_DATA_MODE
 * is kept only as a labeling signal for the EnvironmentBadge, not to switch
 * data sources.
 */
export const knowledgeAdapter: KnowledgeAdapter = genLayerKnowledgeAdapter;

export * from "./knowledge-adapter";
