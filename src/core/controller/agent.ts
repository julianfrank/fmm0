import { resolveProviders } from "../ai/resolve";
import { askProvider } from "../ai/chat";
import type { ChatTurn } from "../coach/types";
import type { ControllerStore } from "./store";
import { WEBMCP_TOOL_SCHEMAS } from "./webmcp-schemas";

type ToolResult = { name: string; args: unknown; result: unknown };

function buildSystemPrompt() {
  return `You are Coach Kanaku inside the Family Money Manager app.
You can answer directly OR call a tool when needed.
Rules:
- If app is not ready/locked, do not guess; tools will return not_ready.
- For delete_money_item or lock_vault: only call if the user has explicitly confirmed in the conversation. Otherwise ask for confirmation.
- Use list_money_items before update/delete when you need an id.
- Never ask for or expose passwords/API keys/encrypted export payloads.
- Keep answers short, clear, INR amounts as ₹ when helpful.
Respond with JSON only, one of:
{"tool_call":{"name":"<tool>","arguments":{...}}}
{"final":"<answer text>"}
Available tools (JSON schema):\n${JSON.stringify(WEBMCP_TOOL_SCHEMAS)}`;
}

function extractJson(text: string): any {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {}
  const m = trimmed.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    return JSON.parse(m[0]);
  } catch {
    return null;
  }
}

export function createAgentActions(store: ControllerStore, webmcp: any) {
  async function execTool(name: string, args: any): Promise<unknown> {
    switch (name) {
      case "list_money_items":
        return webmcp.listMoneyItems(args || {});
      case "add_money_item":
        return await webmcp.addMoneyItem(args || {});
      case "update_money_item":
        return await webmcp.updateMoneyItem(args || {});
      case "delete_money_item":
        return await webmcp.deleteMoneyItem(args || {});
      case "get_money_summary":
        return webmcp.getMoneySummary();
      case "get_net_worth_history":
        return webmcp.getNetWorthHistory(args || {});
      case "ask_money_coach":
        return await webmcp.askMoneyCoach(args || {});
      case "get_app_status":
        return webmcp.getAppStatus();
      case "rename_profile":
        return await webmcp.renameProfile(args || {});
      case "lock_vault":
        return webmcp.lockVault(args || {});
      case "get_import_status":
        return webmcp.getImportStatus();
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  }

  return {
    async chat(input: {
      question: string;
      history?: ChatTurn[];
    }): Promise<{ text: string; toolCalls: ToolResult[] }> {
      const data = store.getData();
      if (!data) throw new Error("Vault is locked or not ready. Unlock the app first.");
      const { primary, fallback } = resolveProviders(data);
      const provider = primary || fallback;
      if (!provider) throw new Error("AI is unverified. Test an AI provider in Settings first.");

      const history = (input.history || []).slice(-6);
      const toolCalls: ToolResult[] = [];
      const messages: ChatTurn[] = [...history, { role: "user", content: input.question }];

      let scratch = "";
      for (let step = 0; step < 4; step++) {
        const prompt = `${buildSystemPrompt()}\n\nConversation:\n${messages.map((m) => `${m.role}: ${m.content}`).join("\n")}\n${scratch ? `\nTool results:\n${scratch}\n` : ""}\nRespond with JSON only.`;
        const raw = await askProvider(provider, [], prompt);
        const parsed = extractJson(raw);
        if (parsed?.final && typeof parsed.final === "string") {
          return { text: parsed.final, toolCalls };
        }
        const call = parsed?.tool_call;
        if (call?.name && typeof call.name === "string") {
          const args = call.arguments ?? {};
          try {
            const result = await execTool(call.name, args);
            toolCalls.push({ name: call.name, args, result });
            scratch += `\n${call.name}(${JSON.stringify(args)}) => ${JSON.stringify(result)}`;
            // If tool was lock_vault and succeeded, return final.
            if (call.name === "lock_vault" && (result as any)?.ok) {
              return { text: "Vault locked.", toolCalls };
            }
          } catch (e) {
            const msg = e instanceof Error ? e.message : String(e);
            toolCalls.push({ name: call.name, args, result: { error: msg } });
            scratch += `\n${call.name}(${JSON.stringify(args)}) => ${JSON.stringify({ error: msg })}`;
          }
          continue;
        }
        // model returned plain text
        return { text: raw.trim(), toolCalls };
      }
      return { text: "I couldn't complete that safely. Please try again.", toolCalls };
    },
  };
}
