import { useState } from "react";
import type { AppController } from "../../../core/controller";
import { keyTestError } from "./keyTestError";
import type { StatusMessage } from "./types";

/** All state and async flows for the Coach Kanaku OpenRouter key card. */
export function useOpenRouterKey({
  orKey,
  orModel,
  onSetOrKey,
  onSetOrModel,
  settings,
}: {
  orKey: string | null;
  orModel: string | null;
  onSetOrKey: (key: string | null) => void;
  onSetOrModel: (model: string | null) => void;
  settings: AppController["settings"];
}) {
  const [key, setKey] = useState("");
  const [keyMsg, setKeyMsg] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [keyTested, setKeyTested] = useState(false);
  const [testing, setTesting] = useState(false);
  const [modelChoice, setModelChoice] = useState(orModel ?? settings.DEFAULT_AI_MODEL);
  const [modelList, setModelList] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [testMsg, setTestMsg] = useState<StatusMessage | null>(null);

  const toggleShowKey = () => setShowKey((v) => !v);

  const onKeyChange = (value: string) => {
    setKey(value);
    setKeyTested(false);
    setTestMsg(null);
    setKeyMsg(null);
  };

  const onModelChange = (value: string) => {
    setModelChoice(value);
    onSetOrModel(value);
    setKeyTested(false);
    setTestMsg(null);
  };

  const handleKeySave = () => {
    const trimmed = key.trim();
    if (trimmed) {
      onSetOrKey(trimmed);
      onSetOrModel(modelChoice.trim() || null);
      setKey("");
      setKeyTested(false);
      setTestMsg(null);
      setKeyMsg("OpenRouter key saved.");
    } else {
      setKeyMsg(null);
    }
  };

  const handleKeyClear = () => {
    onSetOrKey(null);
    onSetOrModel(null);
    setKey("");
    setKeyMsg("OpenRouter key removed.");
    setKeyTested(false);
    setTestMsg(null);
    setModelChoice(settings.DEFAULT_AI_MODEL);
    setModelList([]);
  };

  const loadModels = async () => {
    const candidate = key.trim() || orKey;
    if (!candidate) {
      setTestMsg({ kind: "err", text: "Enter a key first." });
      return;
    }
    setLoadingModels(true);
    setTestMsg({ kind: "info", text: "Fetching available models…" });
    try {
      const models = await settings.fetchModels(candidate);
      setModelList(models);
      setTestMsg({ kind: "ok", text: `${models.length} models loaded. Pick one above.` });
    } catch (e) {
      setTestMsg({
        kind: "err",
        text: e instanceof Error ? keyTestError(e.message) : "Could not load models.",
      });
    } finally {
      setLoadingModels(false);
    }
  };

  const handleTestKey = async () => {
    const trimmed = key.trim();
    if (!trimmed) {
      setTestMsg({ kind: "err", text: "Enter a key first." });
      return;
    }
    const model = modelChoice.trim() || settings.DEFAULT_AI_MODEL;
    setTesting(true);
    setTestMsg({ kind: "info", text: `Testing key with ${model}…` });
    try {
      // testKey throws on non-OK responses, so reaching the return means the key works.
      await settings.testKey(trimmed, model);
      setKeyTested(true);
      setTestMsg({ kind: "ok", text: `Key works with ${model}. Save it.` });
    } catch (e) {
      setKeyTested(false);
      setTestMsg({
        kind: "err",
        text: e instanceof Error ? keyTestError(e.message) : "Key test failed.",
      });
    } finally {
      setTesting(false);
    }
  };

  return {
    key,
    keyMsg,
    showKey,
    keyTested,
    testing,
    modelChoice,
    defaultModel: settings.DEFAULT_AI_MODEL,
    modelList,
    loadingModels,
    testMsg,
    toggleShowKey,
    onKeyChange,
    onModelChange,
    handleKeySave,
    handleKeyClear,
    loadModels,
    handleTestKey,
    canSaveKey: !!key.trim() && keyTested,
    canLoadModels: !loadingModels && (!!key.trim() || !!orKey),
    canTestKey: !!key.trim() && !testing,
  };
}

export type OpenRouterKeyController = ReturnType<typeof useOpenRouterKey>;
