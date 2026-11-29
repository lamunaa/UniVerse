import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Copy,
  Check,
  RotateCcw,
  Bookmark,
  GraduationCap,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import type {
  CoachMessage,
  GroundingSource,
  SavedFieldAsset,
  SavedUniversityAsset,
} from '../types/universe';
import { GroundedSourcesList } from './GroundedSourcesList';

interface AiCoachWorkspaceProps {
  savedUniversities: SavedUniversityAsset[];
  savedFields: SavedFieldAsset[];
  prefillPrompt: string | null;
  onClearPrefill: () => void;
  onNavigateToExplore: () => void;
}

const QUICK_PROMPTS: Array<{ label: string; prompt: string }> = [
  {
    label: 'Write my Statement of Purpose (SOP)',
    prompt:
      'Write a tailored Statement of Purpose (SOP) structure and full draft aimed at my top saved universities and chosen field of study. Highlight concrete academic motivation, research fit, and post-graduation impact.',
  },
  {
    label: 'Draft a Cold Email to a Professor',
    prompt:
      'Draft a concise, high-reply-rate cold email to a professor at one of my saved target universities inquiring about research assistantship or thesis supervision. Keep it under 180 words with clear placeholders for my specific project.',
  },
  {
    label: 'Review my Motivation Letter',
    prompt:
      'Give me a sharp admissions-committee critique rubric and ask me to paste my Motivation Letter—or provide a strong model rewrite framework tailored to European/international scholarship committees.',
  },
  {
    label: 'Compare my Saved Universities',
    prompt:
      'Compare my saved universities across real admission odds, total cost of living + tuition, scholarship access, campus pressure, and post-graduation work visa rules. Recommend a balanced Reach / Target / Safety strategy.',
  },
];

/**
 * Safely renders structured markdown-like prose (headings, bullets, bold spans)
 * strictly via React elements without raw HTML injection.
 */
const StructuredCoachText: React.FC<{ text: string }> = ({ text }) => {
  const renderInlineBold = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={i} className="font-bold text-[#2B2D2A]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  const lines = text.split('\n');
  return (
    <div className="space-y-2 text-sm leading-relaxed text-[#2B2D2A]">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} className="h-1.5" />;
        }
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-sm font-bold text-[#2B2D2A] pt-2">
              {renderInlineBold(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith('## ') || line.startsWith('# ')) {
          const content = line.replace(/^#{1,3}\s+/, '');
          return (
            <h3 key={idx} className="text-base font-extrabold text-[#2B2D2A] pt-2">
              {renderInlineBold(content)}
            </h3>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="text-[#4A7C59] font-bold mt-0.5" aria-hidden="true">
                •
              </span>
              <span className="flex-1">{renderInlineBold(line.slice(2))}</span>
            </div>
          );
        }
        const numberedMatch = line.match(/^(\d+)\.\s+(.*)$/);
        if (numberedMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="font-mono-tabular text-xs font-bold text-[#4A7C59] mt-0.5 shrink-0">
                {numberedMatch[1]}.
              </span>
              <span className="flex-1">{renderInlineBold(numberedMatch[2])}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
};

export const AiCoachWorkspace: React.FC<AiCoachWorkspaceProps> = ({
  savedUniversities,
  savedFields,
  prefillPrompt,
  onClearPrefill,
  onNavigateToExplore,
}) => {
  const [messages, setMessages] = useState<CoachMessage[]>([
    {
      id: 'welcome-coach',
      role: 'model',
      text:
        'Welcome to your UniVerse Admissions Workspace. I automatically read every university and field of study saved in your **My Assets** shortlist to tailor Statements of Purpose, professor cold emails, and visa/ROI trade-off advice.\n\nChoose a quick-action prompt on the left or tell me your academic background (GPA, target degree, and research/work projects) to begin.',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefillPrompt) {
      setInputText(prefillPrompt);
      onClearPrefill();
    }
  }, [prefillPrompt, onClearPrefill]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isStreaming) return;

    setErrorMsg(null);
    const userMsg: CoachMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const assistantMsgId = `model-${Date.now() + 1}`;
    const placeholderAssistant: CoachMessage = {
      id: assistantMsgId,
      role: 'model',
      text: '',
      timestamp: new Date().toISOString(),
    };

    const historyForApi = [...messages, userMsg]
      .filter((m) => m.id !== 'welcome-coach')
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg, placeholderAssistant]);
    setInputText('');
    setIsStreaming(true);

    try {
      const response = await fetch('/api/coach/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyForApi,
          savedUniversities: savedUniversities.map((s) => ({
            name: s.university.name,
            country: s.university.country,
            annualTuitionDisplay: s.university.annualTuitionDisplay,
            gpaExpectation: s.university.howToGetIn.gpaExpectation,
            postGradWorkVisa: s.university.realConditions.postGradWorkVisa,
          })),
          savedFields: savedFields.map((f) => ({
            name: f.field.name,
            scopeScore: f.field.scopeScore,
            startingSalaryRange: f.field.startingSalaryRange,
          })),
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error || 'Unable to reach AI Application Coach.');
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Streaming response unavailable.');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          try {
            const payload = JSON.parse(jsonStr);
            if (payload.error) {
              throw new Error(payload.error);
            }
            if (payload.text) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId ? { ...m, text: m.text + payload.text } : m
                )
              );
            }
            if (Array.isArray(payload.sources) && payload.sources.length > 0) {
              const incomingSources = payload.sources as GroundingSource[];
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId ? { ...m, groundingSources: incomingSources } : m
                )
              );
            }
          } catch (innerErr) {
            if (innerErr instanceof Error && innerErr.message !== 'Unexpected end of JSON input') {
              throw innerErr;
            }
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Streaming failed.';
      setErrorMsg(msg);
      setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId || m.text.length > 0));
    } finally {
      setIsStreaming(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: 'welcome-coach',
        role: 'model',
        text:
          'Session cleared. Ask me to draft a Statement of Purpose, tailor a professor email, critique your motivation letter, or compare your saved target universities.',
        timestamp: new Date().toISOString(),
      },
    ]);
    setErrorMsg(null);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left Split Panel: Active Context + Quick-Action Pills */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="neu-raised p-6 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[#4A7C59]">Interactive Counselor</p>
              <h1 className="text-2xl font-extrabold text-[#2B2D2A] tracking-tight">
                AI Application &amp; Essay Coach
              </h1>
              <p className="text-xs text-[#63645F] leading-relaxed">
                Drafts and strategic advice automatically incorporate your saved universities and target fields.
              </p>
            </div>

            {/* Active My Assets Context */}
            <div className="neu-inset p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-[#2B2D2A] flex items-center gap-1.5">
                  <Bookmark className="w-3.5 h-3.5 text-[#4A7C59]" aria-hidden="true" />
                  <span>Loaded My Assets Context</span>
                </h2>
                <span className="font-mono-tabular text-[11px] font-bold text-[#4A7C59]">
                  {savedUniversities.length} Unis · {savedFields.length} Fields
                </span>
              </div>

              {savedUniversities.length === 0 && savedFields.length === 0 ? (
                <div className="space-y-2">
                  <p className="text-xs text-[#63645F]">
                    No universities or fields shortlisted yet. Save target schools to personalize essays automatically.
                  </p>
                  <button
                    type="button"
                    onClick={onNavigateToExplore}
                    className="neu-btn px-3 py-1.5 text-xs font-semibold text-[#4A7C59]"
                  >
                    Browse Universities
                  </button>
                </div>
              ) : (
                <div className="space-y-2 text-xs text-[#63645F]">
                  {savedUniversities.length > 0 && (
                    <div>
                      <span className="font-semibold text-[#2B2D2A]">Target Universities:</span>{' '}
                      {savedUniversities.map((u) => u.university.shortName).join(', ')}
                    </div>
                  )}
                  {savedFields.length > 0 && (
                    <div className="flex items-start gap-1">
                      <GraduationCap className="w-3.5 h-3.5 text-[#4A7C59] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        <strong className="text-[#2B2D2A]">Fields:</strong>{' '}
                        {savedFields.map((f) => f.field.name).join(', ')}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick-Action Prompt Pills */}
            <div className="space-y-2.5">
              <h2 className="text-xs font-bold text-[#2B2D2A]">Quick-Action Prompts</h2>
              <div className="flex flex-col gap-2.5">
                {QUICK_PROMPTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    disabled={isStreaming}
                    onClick={() => sendMessage(item.prompt)}
                    className="neu-btn px-4 py-3 text-left text-xs font-semibold text-[#2B2D2A] hover:text-[#4A7C59] min-h-[42px] disabled:opacity-60"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Right Split Panel: Streaming Counselor Conversation */}
        <div className="lg:col-span-8 neu-raised p-5 sm:p-6 flex flex-col h-[74vh] min-h-[540px]">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#dedbd2]/70">
            <div>
              <h2 className="text-base font-bold text-[#2B2D2A]">Admissions Coaching Session</h2>
              <p className="text-xs text-[#63645F]">
                Google Search Grounding active for live tuition, test requirements, and scholarship deadlines.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetChat}
              className="neu-btn px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Session</span>
            </button>
          </div>

          {/* Messages Viewport */}
          <div className="flex-1 overflow-y-auto py-5 space-y-5 pr-1">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[92%] sm:max-w-[84%] p-4 sm:p-5 ${
                      isUser
                        ? 'bg-[#4A7C59] text-white rounded-[18px] shadow-[5px_5px_12px_#cfcbc0,-4px_-4px_10px_#ffffff]'
                        : 'neu-inset text-[#2B2D2A]'
                    }`}
                  >
                    {isUser ? (
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    ) : msg.text ? (
                      <>
                        <StructuredCoachText text={msg.text} />
                        <GroundedSourcesList sources={msg.groundingSources} compact />
                      </>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-[#63645F]">
                        <Loader2 className="w-4 h-4 animate-spin text-[#4A7C59]" aria-hidden="true" />
                        <span>Drafting tailored admissions guidance...</span>
                      </div>
                    )}
                  </div>

                  {!isUser && msg.text && msg.id !== 'welcome-coach' && (
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.text)}
                      className="mt-2 px-2.5 py-1 text-[11px] font-semibold text-[#63645F] hover:text-[#4A7C59] inline-flex items-center gap-1"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-[#4A7C59]" aria-hidden="true" />
                          <span className="text-[#4A7C59]">Copied Draft</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" aria-hidden="true" />
                          <span>Copy Response</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-3 neu-inset-sm px-4 py-2.5 flex items-start gap-2 text-xs text-[#DC2626]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(inputText);
            }}
            className="pt-3 border-t border-[#dedbd2]/70 flex items-end gap-3"
          >
            <div className="flex-1 neu-inset px-4 py-2.5">
              <textarea
                rows={2}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(inputText);
                  }
                }}
                placeholder="Ask about SOP structure, scholarship essays, or paste your draft..."
                aria-label="Message AI Application Coach"
                className="w-full bg-transparent text-sm text-[#2B2D2A] placeholder-[#63645F]/75 resize-none focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isStreaming || !inputText.trim()}
              className="neu-btn-primary px-5 py-3.5 text-sm font-semibold min-h-[52px] inline-flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
