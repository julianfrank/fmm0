// src/components/CoachTab.tsx
import { COACH_SUGGESTIONS, DEFAULT_AI_MODEL, localAnswer, askAI } from "../utils/coach";
import { Icon } from "./Icon";
import { useRef, useState } from "react";

export function CoachTab({
  orKey,
  orModel,
  notify: _notify,
}: {
  orKey: string | null;
  orModel: string | null;
  notify: (msg: string) => void;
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

    if (!orKey) {
      setMessages((m) => [...m, { role: "assistant", content: localAnswer(question) }]);
      return;
    }

    setThinking(true);
    try {
      const messagesCopy = [...messages]; // capture current state
      const answer = await askAI(orKey, messagesCopy, question, orModel ?? DEFAULT_AI_MODEL);
      setMessages((m) => [...m, { role: "assistant", content: answer }]);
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
        <p>Penny is your money coach. Ask me anything about the app or a money word.</p>
      </div>

      {/* Suggestion chips */}
      <div className="suggestion-chips">
        {COACH_SUGGESTIONS.map((s) => (
          <button key={s} className="chip-chip" onClick={() => send(s)}>
            {s}
          </button>
        ))}
      </div>

      {/* Chat log */}
      <div className="chat-log" ref={messagesEndRef}>
        {messages.length === 0 && (
          <div className="bubble assistant">
            I'm Penny, your money coach inside this app. Ask me how the app works or what any money
            word means — like net worth, budget or compound interest.
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`bubble ${msg.role}`}>
            {msg.content}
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
            placeholder="Ask Penny…"
            aria-label="Ask Penny a question"
            disabled={thinking || !input.trim()}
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
