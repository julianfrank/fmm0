import { askAI, DEFAULT_AI_MODEL, fetchAIModels } from "../coach";

export function createSettingsActions() {
  return {
    DEFAULT_AI_MODEL,

    /** Probe a key with a tiny request; throws when the key fails. */
    testKey(key: string, model: string): Promise<unknown> {
      return askAI(key, [], "Reply with the single word: ready", model);
    },

    /** List models available to a key. */
    fetchModels(key: string): Promise<string[]> {
      return fetchAIModels(key);
    },
  };
}
