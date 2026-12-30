# UI shell (`src/ui/`)

`src/ui/App.tsx` is the default export; `src/main.tsx` imports it as `./ui/App`. The five `hooks/` files below are temporary: checkpoint 2 absorbs them into the React-free controller in `src/core/`.

| File                  | Responsibility                                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------------------------------- |
| `types.ts`            | `Tab`, `Screen`, `SheetState`, `ImportRecord`, `TabItem`, `TABS`                                               |
| `useToast.ts`         | Transient bottom toast (`showToast`, `toast`)                                                                  |
| `useSession.ts`       | Initial `storage.exists()` check, `data`/`screen`, setup/unlock, lock, erase                                   |
| `useFinancialData.ts` | `commit` with history recompute + persist, asset/expense CRUD, PDF import, settings mutations, password change |
| `useSheets.ts`        | Asset/expense sheet state, open/close/save, allowance template                                                 |
| `useAppController.ts` | Composes the four hooks into `AppController`                                                                   |
| `AuthGate.tsx`        | Loading, setup, and unlock screens                                                                             |
| `Navigation.tsx`      | `Sidebar` and `TopNav`                                                                                         |
| `TabContent.tsx`      | Five-tab switch passing data and handlers                                                                      |
| `AppShell.tsx`        | Layout, tab visibility (`coach` hidden without key), sheets, toast                                             |
| `App.tsx`             | Thin entry composing controller, auth gate, and shell                                                          |

## Extending the app

- **Add a tab:** add its id to `Tab` and entry to `TABS` in `types.ts`, then add its branch in `TabContent.tsx`.
- **Add a mutation:** implement it in `useFinancialData.ts` using `commit`, so history recomputation, optimistic state update, and save-failure toast stay in one place.
- **Debug flow issues:** `useAppController.ts` shows the dependency chain — `useSession` owns `data`, `useFinancialData` mutates it, and `useSheets` calls its actions.
