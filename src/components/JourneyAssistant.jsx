import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  MessageSquare,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { askJourneyAssistant } from '../services/aiService';
import { SUGGESTED_QUESTIONS, WELCOME_MESSAGE } from '../utils/assistant';

const INITIAL_MESSAGES = [
  {
    id: 'welcome',
    role: 'assistant',
    text: WELCOME_MESSAGE,
    actionRoute: null,
  },
];

export default function JourneyAssistant({ fromStopId = '', toStopId = '' }) {
  const navigate = useNavigate();
  const { buses } = useBus();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [assistantMode, setAssistantMode] = useState('rule-based');
  const [error, setError] = useState('');
  const nextIdRef = useRef(1);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const sendMessage = async (textToSend) => {
    const clean = (textToSend ?? input).trim();
    if (!clean || loading) return;

    setError('');
    const userMsg = {
      id: `user-${nextIdRef.current++}`,
      role: 'user',
      text: clean,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const reply = await askJourneyAssistant(clean, {
        buses,
        fromStopId,
        toStopId,
        history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
      });

      setAssistantMode(reply.mode || 'rule-based');
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${nextIdRef.current++}`,
          role: 'assistant',
          text: reply.text,
          actionRoute: reply.actionRoute || null,
        },
      ]);
    } catch {
      setError('Unable to process your question right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setMessages(INITIAL_MESSAGES);
    setError('');
  };

  return (
    <>
      {/* Floating Entry Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open GoBus AI Assistant"
          className="fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 rounded-full bg-[#0F172A] px-4 py-3 text-sm font-bold text-white shadow-xl ring-2 ring-[#059669] transition-transform hover:scale-105 cursor-pointer sm:right-6 sm:bottom-6"
        >
          <Sparkles className="h-4 w-4 text-[#10B981]" />
          <span>GoBus AI Assistant</span>
        </button>
      )}

      {/* Assistant Panel */}
      {isOpen && (
        <section
          aria-label="GoBus AI Assistant"
          className="fixed right-3 bottom-3 z-50 flex h-[540px] max-h-[82vh] w-[calc(100vw-1.5rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl sm:right-6 sm:bottom-6"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 bg-[#0F172A] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#059669] text-white">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold">GoBus AI Assistant</h2>
                <p className="text-[11px] font-medium text-emerald-300">
                  {assistantMode === 'external-ai'
                    ? 'External AI Mode'
                    : 'Rule-Based Assistant'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClear}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close assistant"
                aria-label="Close assistant"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Suggested Questions */}
          <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5">
            <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold tracking-wide text-[#64748B] uppercase">
              <MessageSquare className="h-3 w-3 text-[#059669]" />
              Suggested Questions
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_QUESTIONS.slice(0, 4).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="rounded-full border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] transition-colors hover:border-[#059669] hover:text-[#059669] cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isUser ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] break-words rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-sm ${
                      isUser
                        ? 'bg-[#059669] font-medium text-white'
                        : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]'
                    }`}
                  >
                    {msg.text}
                  </div>
                  {!isUser && msg.actionRoute && (
                    <button
                      type="button"
                      onClick={() => {
                        navigate(msg.actionRoute);
                        setIsOpen(false);
                      }}
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-[#059669] hover:text-[#047857] cursor-pointer"
                    >
                      <span>View matching buses</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="text-xs font-semibold text-[#64748B]">
                Checking schedules...
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-[#EF4444]"
              >
                {error}
              </div>
            )}
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-[#E2E8F0] bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about buses, fares, or delays..."
              aria-label="Ask GoBus AI Assistant"
              className="flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#059669] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="btn-primary h-10 w-10 p-0 disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
