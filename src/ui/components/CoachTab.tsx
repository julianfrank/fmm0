// src/components/CoachTab.tsx
import { COACH_SUGGESTIONS } from "../../core/controller";
import type { AppController } from "../../core/controller";
import { Icon } from "./Icon";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const QUIRKY_THINKING_LINES = [
  "Counting rupees…",
  "Coach Kanaku is thinking hard…",
  "Crunching the numbers…",
  "Just a moment…",
  "Fetching the best money wisdom…",
  "Working the math…",
  "Almost there…",
];

const TYPEWRITER_SPEED_MS = 25;

export function CoachTab({
  aiConfigured,
  coach,
  notify: _notify,
  className,
}: {
  aiConfigured: boolean;
  coach: AppController["coach"];
  notify: (message: string) => void;
  className?: string;
}) {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [quirkyLine, setQuirkyLine] = useState(0);
  const [typingState, setTypingState] = useState<{
    index: number;
    fullText: string;
    revealed: number;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Focus the input box on mount.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Cycle through quirky thinking lines while waiting for AI.
  let quirkyTimer: ReturnType<typeof setInterval>;
  useEffect(() => {
    if (!thinking) return;
    quirkyTimer = setInterval(() => {
      setQuirkyLine((i) => (i + 1) % QUIRKY_THINKING_LINES.length);
    }, 1500);
    return () => clearInterval(quirkyTimer);
  }, [thinking]);

  // Typewriter effect: reveal assistant response one character at a time.
  useEffect(() => {
    if (!typingState) {
      if (typingTimerRef.current) {
        clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
      }
      return;
    }

    const { index, fullText, revealed } = typingState;
    if (revealed >= fullText.length) {
      setTypingState(null);
      setThinking(false);
      return;
    }

    typingTimerRef.current = setInterval(() => {
      setMessages((m) => {
        const next = [...m];
        if (index >= 0 && index < next.length) {
          next[index] = { ...next[index], content: fullText.slice(0, revealed + 1) };
        }
        return next;
      });
      setTypingState((prev) => (prev ? { ...prev, revealed: prev.revealed + 1 } : null));
    }, TYPEWRITER_SPEED_MS);

    return () => {
      if (typingTimerRef.current) {
        clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    };
  }, [typingState]);

  // Auto-scroll the message list to the latest turn.
  useEffect(() => {
    const el = messagesRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, thinking, typingState?.revealed]);

  const send = async (question: string) => {
    if (!question.trim()) return;
    if (thinking || typingState !== null) return;
    setInput("");
    setThinking(true);

    // Add user message + empty assistant message in a single state update
    // so we know the exact index of the assistant message to type into.
    let assistantIndex: number;
    setMessages((m) => {
      const withUser = [...m, { role: "user" as const, content: question }];
      assistantIndex = withUser.length;
      return [...withUser, { role: "assistant" as const, content: "" }];
    });

    const finishTypingSetup = (fullText: string) => {
      setTypingState({ index: assistantIndex, fullText, revealed: 0 });
      setThinking(false);
    };

    if (!aiConfigured) {
      const answer = coach.localAnswer(question);
      finishTypingSetup(answer);
      return;
    }

    try {
      const messagesCopy = [...messages];
      const result = await coach.ask({
        history: messagesCopy,
        question,
        onProviderSwitch: (from, to) =>
          _notify(`Coach Kanaku switched from ${from} to ${to} for this request.`),
      });
      finishTypingSetup(result.text);
    } catch {
      const answer = coach.localAnswer(question);
      finishTypingSetup(answer);
    }
  };

  const handleSend = useCallback(() => {
    void send(input);
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!aiConfigured) {
    return (
      <div className={`page ${className ?? ""}`}>
        <div className="section-head">
          <h2>Coach</h2>
          <p>Coach Kanaku is your money coach. Ask me anything about the app or a money word.</p>
        </div>
        <section className="card">
          <h3>Coach is locked</h3>
          <p className="hint">
            AI is unverified, so this feature is disabled. Test an AI provider in Settings to unlock
            Coach.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className={`page ${className ?? ""}`}>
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

      <div className="chat-log">
        <div className="chat-messages" ref={messagesRef}>
          {messages.length === 0 && (
            <div className="bubble assistant">
              I'm Coach Kanaku, your money coach inside this app. Ask me how the app works or what
              any money word means — like net worth, budget or compound interest.
            </div>
          )}

          {messages.map((msg, i) => {
            const isTyping = typingState?.index === i;
            if (msg.role === "assistant") {
              return (
                <div key={i} className={`bubble assistant`}>
                  <div className="message-bubble">
                    {isTyping && typingState ? (
                      <>
                        {typingState.fullText.slice(0, typingState.revealed)}
                        <span className="typing-cursor">│</span>
                      </>
                    ) : (
                      <ReactMarkdown
                        components={{ code: (props) => <code {...props} className="code-block" /> }}
                        remarkPlugins={[remarkGfm]}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    )}
                  </div>
                </div>
              );
            }
            return (
              <div key={i} className={`bubble user`}>
                <span>{msg.content}</span>
              </div>
            );
          })}

          {thinking && (
            <div className="bubble assistant typing-indicator">
              <div className="typing-line">{QUIRKY_THINKING_LINES[quirkyLine]}</div>
              <div className="typing-dots">
                <div className="dot"></div>
                <div className="dot"></div>
                <div className="dot"></div>
              </div>
            </div>
          )}
        </div>

        <div className="composer">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Coach Kanaku…"
            aria-label="Ask Coach Kanaku a question"
            disabled={thinking || typingState !== null}
          />
          <button
            className="btn btn-primary"
            onClick={handleSend}
            disabled={thinking || typingState !== null || !input.trim()}
          >
            <Icon name="send" size={16} /> Send
          </button>
        </div>
      </div>
    </div>
  );
}
