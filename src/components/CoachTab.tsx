// src/components/CoachTab.tsx
import type { FinancialData } from "../types";
import { COACH_SUGGESTIONS, localAnswer } from "../utils/coach";
import { Icon } from "./Icon";
import { useRef, useState } from "react";
import { chatWithFallback, isAnyProviderConfigured } from "../utils/ai";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function CoachTab({
  data,
  notify: _notify,
}: {
  data: FinancialData;
  notify: (message: string) => void;
}) {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [_suggestions, _setSuggestions] = useState(COACH_SUGGESTIONS.slice());
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const send = async (question: string) => {
    if (!question.trim()) return;
    setMessages((m) => [...m, { role: "user", content: question }]);
    setInput("");

    if (!isAnyProviderConfigured(data)) {
      setMessages((m) => [...m, { role: "assistant", content: localAnswer(question) }]);
      return;
    }

    setThinking(true);
    try {
      const messagesCopy = [...messages];
      const result = await chatWithFallback(data, {
        history: messagesCopy,
        question,
        onProviderSwitch: (from, to) =>
          _notify(`Coach Kanaku switched from ${from} to ${to} for this request.`),
      });
      setMessages((m) => [...m, { role: "assistant", content: result.text }]);
    } catch {
      // Fall back to offline KB
      const answer = localAnswer(question);
      setMessages((m) => [...m, { role: "assistant", content: answer }]);
    } finally {
      setThinking(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send(input);
    }
  };

  return (
    <div className="page">
      <div className="section-head">
        <h2>Coach</h2>
        <p>Coach Kanaku is your money coach. Ask me anything about the app or a money word.</p>
      </div>

      <div className="suggestion-chips">
        {COACH_SUGGESTIONS.map((s) => (
          <button key={s} className="chip-chip" onClick={() => send(s)}>
            {s}
          </button>
        ))}
      </div>

      <div className="chat-log" ref={messagesEndRef}>
        {messages.length === 0 && (
          <div className="bubble assistant">
            I'm Coach Kanaku, your money coach inside this app. Ask me how the app works or what any
            money word means — like net worth, budget or compound interest.
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`bubble ${msg.role}`}
            style={{ maxWidth: "80%", margin: "0.5rem auto" }}
          >
            {msg.role === "assistant" ? (
              <div className="message-bubble">
                <ReactMarkdown
                  components={{ code: (props) => <code {...props} className="code-block" /> }}
                  remarkPlugins={[remarkGfm]}
                >
                  {msg.content}
                </ReactMarkdown>
              </div>
            ) : (
              <span>{msg.content}</span>
            )}
          </div>
        ))}

        {thinking && (
          <div className="bubble assistant typing-indicator">
            <div className="typing-dots">
              <div className="dot"></div>
              <div className="dot"></div>
              <div className="dot"></div>
            </div>
          </div>
        )}

        <div className="composer">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Coach Kanaku…"
            aria-label="Ask Coach Kanaku a question"
            disabled={thinking}
          />
          <button
            className="btn btn-primary"
            onClick={() => send(input)}
            disabled={thinking || !input.trim()}
          >
            <Icon name="send" size={16} /> Send
          </button>
        </div>
      </div>
    </div>
  );
}
