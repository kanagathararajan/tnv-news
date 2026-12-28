import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  FileText,
  MessageCircle,
  Mic,
  MicOff,
  Minus,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAssistant } from '../../context/AssistantContext';
import { getDistrictName } from '../../mock/districts';
import { formatShortDate } from '../../utils/newsLogic';
import {
  ASSISTANT_INITIAL_VISIBLE_COUNT,
  ASSISTANT_SUGGESTED_QUESTIONS,
  ASSISTANT_WELCOME_MESSAGE,
  isReaderFacingPath,
} from '../../utils/assistantEngine';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';

export function TnvNewsAssistant() {
  const location = useLocation();
  const { articles } = useApp();
  const {
    isOpen,
    isMinimized,
    messages,
    activeArticle,
    language,
    setLanguage,
    openAssistant,
    closeAssistant,
    minimizeAssistant,
    toggleAssistant,
    clearArticleContext,
    sendMessage,
    showMoreResults,
    startNewChat,
  } = useAssistant();

  const [inputValue, setInputValue] = useState('');
  const endOfChatRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isReaderRoute = isReaderFacingPath(location.pathname);

  // Detect if the user is currently viewing a published article page so
  // clicking "Explain this article." on the welcome screen works immediately.
  const currentPageArticle = useMemo(() => {
    const match = location.pathname.match(/^\/article\/([^/]+)$/);
    if (!match) return null;
    const found = articles.find((a) => a.id === match[1]);
    return found && found.status === 'approved' ? found : null;
  }, [articles, location.pathname]);

  const effectiveArticle = activeArticle ?? currentPageArticle;

  const {
    isSupported: isSpeechSupported,
    isListening,
    voiceError,
    clearVoiceError,
    stopListening,
    toggleListening,
  } = useSpeechRecognition({
    language,
    onTranscript: (transcript) => {
      setInputValue(transcript);
    },
  });

  useEffect(() => {
    if (isOpen && !isMinimized) {
      endOfChatRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, isOpen, isMinimized]);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, isMinimized]);

  useEffect(() => {
    if (!isOpen || isMinimized) {
      if (isListening) stopListening();
    }
  }, [isOpen, isMinimized, isListening, stopListening]);

  // Hide completely on admin, super admin, author, and auth pages.
  if (!isReaderRoute) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    if (isListening) stopListening();
    clearVoiceError();
    sendMessage(trimmed, activeArticle ?? null);
    setInputValue('');
  };

  const handleSuggestedClick = (question: string) => {
    if (isListening) stopListening();
    clearVoiceError();
    const wantsCurrentArticle = question.toLowerCase().includes('this article');
    sendMessage(question, wantsCurrentArticle ? effectiveArticle : activeArticle);
  };

  const handleReadArticleClick = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      minimizeAssistant();
    }
  };

  const handleNewChat = () => {
    if (isListening) stopListening();
    clearVoiceError();
    setInputValue('');
    startNewChat();
  };

  return (
    <div
      className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end gap-2.5"
      aria-live="off"
    >
      {/* Expanded Chat Panel */}
      {isOpen && !isMinimized && (
        <section
          role="dialog"
          aria-label="TNV News Assistant"
          className="w-[min(388px,calc(100vw-2rem))] h-[min(560px,calc(100vh-5.5rem))] flex flex-col bg-[#FBF9F4] dark:bg-[#141A16] border border-[#D4CEBF] dark:border-[#2E3831] rounded-[8px] shadow-[0_18px_42px_rgba(4,41,21,0.22)] dark:shadow-[0_18px_42px_rgba(0,0,0,0.55)] overflow-hidden"
        >
          {/* Header */}
          <header className="shrink-0 bg-[#064B2F] dark:bg-[#0D2B1D] text-white px-3.5 py-2.5 border-b border-[#04341F] dark:border-[#1E3B2B] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-[6px] bg-[#F5C400] text-[#003D26] flex items-center justify-center shrink-0">
                <MessageCircle className="h-4.5 w-4.5" strokeWidth={2.2} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-serif text-[15px] font-bold leading-tight truncate text-white">
                  TNV News Assistant
                </h2>
                <p className="text-[10.5px] text-[#D7E6DC] truncate">
                  Approved Tamil Nadu reports
                </p>
              </div>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={handleNewChat}
                title="New Chat"
                aria-label="Start new chat"
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-[4px] text-[11px] font-semibold text-[#EAF3ED] hover:bg-white/15 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F5C400]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">New</span>
              </button>
              <button
                type="button"
                onClick={minimizeAssistant}
                title="Minimize"
                aria-label="Minimize TNV News Assistant"
                className="p-1.5 rounded-[4px] text-[#EAF3ED] hover:bg-white/15 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F5C400]"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={closeAssistant}
                title="Close"
                aria-label="Close TNV News Assistant"
                className="p-1.5 rounded-[4px] text-[#EAF3ED] hover:bg-white/15 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F5C400]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          {/* Active Article Context Bar */}
          {activeArticle && (
            <div className="shrink-0 px-3.5 py-2 bg-[#EEF3EE] dark:bg-[#19281E] border-b border-[#D6DED5] dark:border-[#2A3B2F] space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-1.5 min-w-0">
                  <FileText
                    className="h-3.5 w-3.5 text-[#064B2F] dark:text-[#F5C400] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#064B2F] dark:text-[#F5C400]">
                      Article Context
                    </p>
                    <p className="text-[11.5px] font-medium text-[#1D2A20] dark:text-[#E5ECE6] line-clamp-1">
                      {activeArticle.title}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearArticleContext}
                  aria-label="Clear article context"
                  title="Clear article context"
                  className="p-1 rounded-[3px] text-[#556357] dark:text-[#A3B0A5] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSuggestedClick('Short overview')}
                  className="px-2 py-1 text-[11px] font-semibold rounded-[4px] bg-white dark:bg-[#141A16] border border-[#C8D4C9] dark:border-[#344638] text-[#064B2F] dark:text-[#F5C400] hover:bg-[#F3EFE6] dark:hover:bg-[#1F2C23] cursor-pointer transition-colors"
                >
                  Short overview
                </button>
                <button
                  type="button"
                  onClick={() => handleSuggestedClick('Key points')}
                  className="px-2 py-1 text-[11px] font-semibold rounded-[4px] bg-white dark:bg-[#141A16] border border-[#C8D4C9] dark:border-[#344638] text-[#064B2F] dark:text-[#F5C400] hover:bg-[#F3EFE6] dark:hover:bg-[#1F2C23] cursor-pointer transition-colors"
                >
                  Key points
                </button>
              </div>
            </div>
          )}

          {/* Conversation Scroll Area */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3.5">
            {messages.length === 0 ? (
              <div className="space-y-4">
                <div className="bg-white dark:bg-[#1A211C] border border-[#DFD9CC] dark:border-[#2B352D] rounded-[6px] p-3.5 space-y-1.5">
                  <p className="font-serif text-[15px] font-bold leading-snug text-[#064B2F] dark:text-[#F5C400]">
                    {ASSISTANT_WELCOME_MESSAGE}
                  </p>
                  <p className="text-[12px] text-[#556357] dark:text-[#A9B5AB] leading-relaxed">
                    Search approved district reports, trending stories, breaking alerts, or ask about a published article using text or voice.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="px-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#626B64] dark:text-[#98A69B]">
                    Suggested questions
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {ASSISTANT_SUGGESTED_QUESTIONS.map((question) => (
                      <button
                        key={question}
                        type="button"
                        onClick={() => handleSuggestedClick(question)}
                        className="w-full text-left px-3 py-2 text-[12.5px] font-medium rounded-[5px] bg-white dark:bg-[#1A211C] border border-[#DDD7CA] dark:border-[#2D3830] text-[#1D2A20] dark:text-[#E2E8E3] hover:border-[#064B2F] dark:hover:border-[#F5C400] hover:bg-[#F3F6F2] dark:hover:bg-[#1F2A22] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span>{question}</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 text-[#064B2F] dark:text-[#F5C400] shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-[8px] rounded-br-[2px] bg-[#064B2F] dark:bg-[#1D5438] text-white px-3 py-2 text-[13px] leading-relaxed">
                        {msg.text}
                      </div>
                    </div>
                  );
                }

                const totalMatches = msg.articles?.length ?? 0;
                const visibleCount = Math.min(
                  msg.visibleCount ?? ASSISTANT_INITIAL_VISIBLE_COUNT,
                  totalMatches,
                );
                const visibleArticles = msg.articles?.slice(0, visibleCount) ?? [];
                const remainingCount = totalMatches - visibleCount;

                return (
                  <div key={msg.id} className="space-y-2">
                    <div
                      className={`max-w-[96%] rounded-[8px] rounded-bl-[2px] px-3 py-2.5 text-[13px] leading-relaxed border ${
                        msg.isEmptyState
                          ? 'bg-[#F6F3EC] dark:bg-[#1B221D] border-[#DDD7CA] dark:border-[#2F3A32] text-[#39473B] dark:text-[#CBD4CC]'
                          : 'bg-white dark:bg-[#1A211C] border-[#DFD9CC] dark:border-[#2B352D] text-[#1D2A20] dark:text-[#E5ECE6]'
                      }`}
                    >
                      <p>{msg.text}</p>

                      {msg.keyPoints && msg.keyPoints.length > 0 && (
                        <ul className="mt-2 space-y-1.5 list-disc pl-4 text-[12.5px] text-[#2B3A2E] dark:text-[#D7E0D8]">
                          {msg.keyPoints.map((point, idx) => (
                            <li key={idx} className="leading-snug">
                              {point}
                            </li>
                          ))}
                        </ul>
                      )}

                      {msg.note && (
                        <p className="mt-2 pt-1.5 border-t border-[#ECE7DA] dark:border-[#28332B] text-[10.5px] text-[#626B64] dark:text-[#98A69B]">
                          {msg.note}
                        </p>
                      )}
                    </div>

                    {/* Matching Article Cards (max 3 initially + Show More) */}
                    {visibleArticles.length > 0 && (
                      <div className="space-y-2">
                        {visibleArticles.map((art) => (
                          <article
                            key={art.id}
                            className="bg-white dark:bg-[#1A211C] border border-[#DDD7CA] dark:border-[#2D3830] rounded-[6px] p-3 space-y-1.5 hover:border-[#064B2F]/60 dark:hover:border-[#F5C400]/60 transition-colors"
                          >
                            <h3 className="font-serif text-[13.5px] font-bold leading-snug text-[#141A15] dark:text-white">
                              {art.title}
                            </h3>
                            <p className="text-[12px] text-[#4C5A4E] dark:text-[#B9C4BB] leading-relaxed line-clamp-3">
                              {art.summary || art.content[0] || ''}
                            </p>
                            <div className="pt-1 flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-[#5C695E] dark:text-[#9BA89D] truncate">
                                <strong className="font-semibold text-[#064B2F] dark:text-[#F5C400]">
                                  {getDistrictName(art.districtId)}
                                </strong>
                                {' · '}
                                <span className="tabular-nums">
                                  {formatShortDate(art.publishedAt)}
                                </span>
                              </span>
                              <Link
                                to={`/article/${art.id}`}
                                onClick={handleReadArticleClick}
                                className="inline-flex items-center gap-1 font-semibold text-[#064B2F] dark:text-[#F5C400] hover:underline whitespace-nowrap shrink-0"
                              >
                                Read Article
                                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                              </Link>
                            </div>
                          </article>
                        ))}

                        {remainingCount > 0 && (
                          <button
                            type="button"
                            onClick={() => showMoreResults(msg.id)}
                            className="w-full py-1.5 text-[12px] font-semibold rounded-[5px] border border-[#064B2F]/35 dark:border-[#F5C400]/45 text-[#064B2F] dark:text-[#F5C400] bg-white dark:bg-[#171E19] hover:bg-[#EAF1EC] dark:hover:bg-[#1E2E23] transition-colors cursor-pointer"
                          >
                            Show More ({remainingCount} more)
                          </button>
                        )}
                      </div>
                    )}

                    {/* Follow-up suggestions */}
                    {msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {msg.suggestedFollowUps.map((followUp) => (
                          <button
                            key={followUp}
                            type="button"
                            onClick={() => handleSuggestedClick(followUp)}
                            className="px-2.5 py-1 text-[11px] font-medium rounded-[4px] bg-[#F3EFE6] dark:bg-[#1D2620] border border-[#DED8CA] dark:border-[#2E3A32] text-[#28362B] dark:text-[#CFD8D0] hover:border-[#064B2F] dark:hover:border-[#F5C400] cursor-pointer transition-colors"
                          >
                            {followUp}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            <div ref={endOfChatRef} />
          </div>

          {/* Composer & Voice Controls */}
          <footer className="shrink-0 p-2.5 bg-white dark:bg-[#161D18] border-t border-[#DFD9CC] dark:border-[#2B352D] space-y-2">
            {(voiceError || isListening) && (
              <div
                role={voiceError ? 'alert' : 'status'}
                className={`text-[11px] px-2.5 py-1.5 rounded-[4px] flex items-center justify-between gap-2 ${
                  voiceError
                    ? 'bg-[#FEF2F2] dark:bg-[#341A1A] text-[#991B1B] dark:text-[#FCA5A5] border border-[#F2C3C3] dark:border-[#6F2A2A]'
                    : 'bg-[#EAF1EC] dark:bg-[#193022] text-[#064B2F] dark:text-[#F5C400] border border-[#B9D1C0] dark:border-[#2C4E37]'
                }`}
              >
                <span>
                  {voiceError ??
                    `Listening in ${language === 'ta-IN' ? 'Tamil' : 'English'}… speak now.`}
                </span>
                {voiceError && (
                  <button
                    type="button"
                    onClick={clearVoiceError}
                    aria-label="Dismiss voice notice"
                    className="p-0.5 cursor-pointer shrink-0"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 px-0.5">
              <div
                className="inline-flex items-center rounded-[4px] border border-[#DCD6C8] dark:border-[#313D34] overflow-hidden text-[10.5px] font-semibold"
                role="group"
                aria-label="Voice input language"
              >
                <button
                  type="button"
                  onClick={() => setLanguage('en-IN')}
                  aria-pressed={language === 'en-IN'}
                  className={`px-2 py-0.5 cursor-pointer transition-colors ${
                    language === 'en-IN'
                      ? 'bg-[#064B2F] text-white dark:bg-[#F5C400] dark:text-[#003D26]'
                      : 'bg-transparent text-[#556357] dark:text-[#A4B0A6] hover:bg-[#F2EEE4] dark:hover:bg-[#222C25]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('ta-IN')}
                  aria-pressed={language === 'ta-IN'}
                  className={`px-2 py-0.5 cursor-pointer transition-colors ${
                    language === 'ta-IN'
                      ? 'bg-[#064B2F] text-white dark:bg-[#F5C400] dark:text-[#003D26]'
                      : 'bg-transparent text-[#556357] dark:text-[#A4B0A6] hover:bg-[#F2EEE4] dark:hover:bg-[#222C25]'
                  }`}
                >
                  தமிழ்
                </button>
              </div>
              {!isSpeechSupported && (
                <span className="text-[10.5px] text-[#6A756C] dark:text-[#8E9B90]">
                  Voice unavailable — type below
                </span>
              )}
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
              <label htmlFor="tnv-assistant-input" className="sr-only">
                Ask TNV News Assistant
              </label>
              <input
                ref={inputRef}
                id="tnv-assistant-input"
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={
                  language === 'ta-IN'
                    ? 'செய்தி கேள்வியை உள்ளிடவும்…'
                    : 'Ask about Tamil Nadu news…'
                }
                className="flex-1 min-w-0 h-9 px-3 text-[13px] rounded-[5px] bg-[#FBF9F4] dark:bg-[#111613] border border-[#CFD8CE] dark:border-[#344036] text-[#141A15] dark:text-[#EEF2EC] placeholder:text-[#768278] dark:placeholder:text-[#7F8C81] focus:outline-none focus:border-[#064B2F] dark:focus:border-[#F5C400]"
              />
              <button
                type="button"
                onClick={toggleListening}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                aria-pressed={isListening}
                title={
                  isSpeechSupported
                    ? isListening
                      ? 'Stop voice input'
                      : `Voice input (${language === 'ta-IN' ? 'Tamil' : 'English'})`
                    : 'Voice input is not supported in this browser'
                }
                className={`h-9 w-9 shrink-0 rounded-[5px] border inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] ${
                  isListening
                    ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
                    : isSpeechSupported
                    ? 'bg-[#FBF9F4] dark:bg-[#111613] border-[#CFD8CE] dark:border-[#344036] text-[#064B2F] dark:text-[#F5C400] hover:bg-[#EAF1EC] dark:hover:bg-[#1D2B22]'
                    : 'bg-[#F2EFE8] dark:bg-[#1A201C] border-[#DBD6C9] dark:border-[#2C352E] text-[#8D988F] dark:text-[#6C776E]'
                }`}
              >
                {isListening ? (
                  <MicOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Mic className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="submit"
                disabled={!inputValue.trim()}
                aria-label="Send message"
                className="h-9 w-9 shrink-0 rounded-[5px] bg-[#064B2F] hover:bg-[#003D26] disabled:opacity-45 disabled:cursor-not-allowed text-white inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F5C400]"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </footer>
        </section>
      )}

      {/* Minimized Pill Bar */}
      {isOpen && isMinimized && (
        <div className="flex items-center gap-1 bg-[#064B2F] dark:bg-[#0D2B1D] text-white pl-3 pr-1.5 py-1.5 rounded-full shadow-[0_8px_24px_rgba(4,41,21,0.3)] border border-[#F5C400]/50">
          <button
            type="button"
            onClick={openAssistant}
            className="flex items-center gap-2 text-[12.5px] font-semibold cursor-pointer pr-1"
            aria-label="Restore TNV News Assistant"
          >
            <MessageCircle className="h-4 w-4 text-[#F5C400]" aria-hidden="true" />
            <span>TNV News Assistant</span>
          </button>
          <button
            type="button"
            onClick={closeAssistant}
            aria-label="Close TNV News Assistant"
            className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Floating Launch Button (shown when panel is closed) */}
      {!isOpen && (
        <button
          type="button"
          onClick={toggleAssistant}
          aria-label="Open TNV News Assistant"
          title="TNV News Assistant"
          className="group h-13 w-13 rounded-full bg-[#064B2F] hover:bg-[#003D26] text-white border-2 border-[#F5C400] shadow-[0_10px_28px_rgba(4,41,21,0.32)] flex items-center justify-center transition-transform hover:scale-[1.04] active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C400]"
        >
          <MessageCircle className="h-6 w-6 text-[#F5C400]" strokeWidth={2} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
