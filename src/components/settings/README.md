# Settings tab (`src/components/settings/`)

`src/components/SettingsTab.tsx` is a one-line barrel (matching `src/components/HomeTab.tsx`), so `App.tsx` keeps importing `./components/SettingsTab` unchanged. Each card owns its own local state; the orchestrator only wires props and the OpenRouter key hook.

| File                    | Responsibility                                                 |
| ----------------------- | -------------------------------------------------------------- |
| `types.ts`              | `SettingsTabProps`, shared `StatusMessage`                     |
| `ProfileCard.tsx`       | Display name input and save validation                         |
| `useOpenRouterKey.ts`   | Key/model state, test, model loading, save/clear async flows   |
| `keyTestError.ts`       | Pure translation of OpenRouter failures into friendly messages |
| `OpenRouterKeyCard.tsx` | Penny AI key/model UI, renders controller state                |
| `PasswordCard.tsx`      | Change-password form and re-encryption feedback                |
| `SessionCard.tsx`       | Lock button and two-step erase confirmation                    |
| `SettingsTab.tsx`       | Composes the four cards                                        |

## Extending Settings

- **Add a card:** create `<Name>Card.tsx` with its own local state and render it in `SettingsTab.tsx`. Pass only the props it needs.
- **Debug AI key/model issues:** `keyTestError.ts` is pure — test status-code and timeout messages in isolation; `useOpenRouterKey.ts` holds all async loading flags and status messages.
- **Reuse the key controller:** `useOpenRouterKey` returns derived `canSaveKey`, `canLoadModels`, and `canTestKey` flags, keeping button-disabled logic out of JSX.
