// src/ui/useController.ts
// The single adapter between React and core's controller: one app-wide
// controller instance + a useSyncExternalStore subscription hook.
//
// Components never import core directly — they receive controller sub-objects
// and snapshot values (statement, history, aiConfigured) as props from the
// composition root (App -> AppShell -> TabContent).

import { useSyncExternalStore } from "react";
import { createAppController, type AppController } from "../core/controller";

/** One controller instance for the whole app. */
export const controller: AppController = createAppController();

/** Subscribe the calling component to controller state changes. */
export function useController(): AppController {
  useSyncExternalStore(controller.subscribe, controller.getSnapshot);
  return controller;
}
