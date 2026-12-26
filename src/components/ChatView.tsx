import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Camera,
  Check,
  Copy,
  FileText,
  Mic,
  MicOff,
  MoreVertical,
  PencilLine,
  RotateCcw,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ChatAttachment, ChatMessage, MessageReaction } from '../types/chat';
import { VibeCheckMark } from './VibeCheckMark';
import { UserAvatar } from './UserAvatar';
import { MarkdownMessage } from './MarkdownMessage';

interface ChatViewProps {
  messages: ChatMessage[];
  userName: string;
  userAvatarUrl: string | null;
  prompt: string;
  attachments: ChatAttachment[];
  isStreaming: boolean;
  isListening: boolean;
  onPromptChange: (value: string) => void;
  onSubmit: () => void;
  onStopStreaming: () => void;
  onUploadClick: () => void;
  onCameraClick: () => void;
  onMicClick: () => void;
  onRemoveAttachment: (id: string) => void;
  onReaction: (messageId: string, reaction: MessageReaction) => void;
  onEditTurn: (assistantMessageId: string) => void;
  onRegenerateTurn: (assistantMessageId: string) => void;
  onDeleteTurn: (assistantMessageId: string) => void;
}

export function ChatView({
  messages,
  userName,
  userAvatarUrl,
  prompt,
  attachments,
  isStreaming,
  isListening,
  onPromptChange,
  onSubmit,
  onStopStreaming,
  onUploadClick,
  onCameraClick,
  onMicClick,
  onRemoveAttachment,
  onReaction,
  onEditTurn,
  onRegenerateTurn,
  onDeleteTurn,
}: ChatViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const canSend = prompt.trim().length > 0 || attachments.length > 0;

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: isStreaming ? 'auto' : 'smooth' });
  }, [messages, isStreaming]);

  useEffect(() => {
    const handleOutside = () => setOpenMenuId(null);
    if (!openMenuId) return;
    window.addEventListener('click', handleOutside);
    return () => window.removeEventListener('click', handleOutside);
  }, [openMenuId]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleCopy = async (message: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedId(message.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard unavailable
    }
    setOpenMenuId(null);
  };

  const handleSpeak = (message: ChatMessage) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setOpenMenuId(null);
      return;
    }
    if (speakingId === message.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      setOpenMenuId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message.content);
    utterance.rate = 1;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(message.id);
    window.speechSynthesis.speak(utterance);
    setOpenMenuId(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (canSend && !isStreaming) {
        onSubmit();
      }
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Scrollable conversation thread aligned naturally toward lower canvas */}
      <div
        ref={scrollRef}
        className="vc-scroll flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-4 pt-6 sm:px-8"
      >
        <div className="mt-auto flex flex-col gap-6 pt-16 sm:gap-7">
          {messages.map((message) => {
            const isUser = message.role === 'user';

            return (
              <article
                key={message.id}
                className="animate-vc-msg-in flex flex-col gap-2.5"
              >
                {/* Speaker header */}
                <div className="flex items-center gap-2.5">
                  {isUser ? (
                    <>
                      <UserAvatar name={userName} avatarDataUrl={userAvatarUrl} size="sm" />
                      <span className="font-display text-[15.5px] font-semibold tracking-[-0.015em] text-white">
                        You
                      </span>
                    </>
                  ) : (
                    <>
                      <VibeCheckMark className="h-[26px] w-[26px] drop-shadow-[0_2px_10px_rgba(255,255,255,0.2)]" />
                      <span className="font-display text-[15.5px] font-semibold tracking-[-0.015em] text-white">
                        VibeCheck
                      </span>
                    </>
                  )}
                </div>

                {/* Message attachments */}
                {message.attachments && message.attachments.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {message.attachments.map((att) =>
                      att.kind === 'image' && att.previewUrl ? (
                        <img
                          key={att.id}
                          src={att.previewUrl}
                          alt={att.name}
                          referrerPolicy="no-referrer"
                          className="max-h-52 rounded-2xl object-cover ring-1 ring-white/15"
                        />
                      ) : (
                        <span
                          key={att.id}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1a1a1c] px-3 py-1.5 text-xs text-zinc-200 ring-1 ring-white/10"
                        >
                          <FileText className="h-3.5 w-3.5 text-blue-300" />
                          <span>{att.name}</span>
                        </span>
                      ),
                    )}
                  </div>
                ) : null}

                {/* Body */}
                {isUser ? (
                  <p className="whitespace-pre-wrap break-words text-[15.5px] leading-relaxed text-[#f2f2f7]">
                    {message.content}
                  </p>
                ) : message.error ? (
                  <div className="flex flex-col gap-3 rounded-2xl bg-[#1a1416] p-3.5 text-sm text-rose-200 ring-1 ring-rose-500/30">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                      <p className="leading-relaxed">{message.error}</p>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => onRegenerateTurn(message.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Try again</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-[15.5px] leading-relaxed text-[#f2f2f7]">
                    <MarkdownMessage content={message.content} streaming={message.streaming} />
                  </div>
                )}

                {/* Assistant action row (exact 4 icons from reference) */}
                {!isUser && !message.streaming && !message.error ? (
                  <div className="relative mt-1 flex items-center gap-1 text-white/90">
                    <button
                      type="button"
                      onClick={() =>
                        onReaction(message.id, message.reaction === 'up' ? null : 'up')
                      }
                      aria-label="Thumbs up"
                      aria-pressed={message.reaction === 'up'}
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-all duration-150 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                        message.reaction === 'up'
                          ? 'animate-vc-pop bg-blue-500/20 text-blue-300'
                          : 'text-white/90 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <ThumbsUp
                        className={`h-[19px] w-[19px] ${message.reaction === 'up' ? 'fill-blue-300' : ''}`}
                        strokeWidth={1.75}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onReaction(message.id, message.reaction === 'down' ? null : 'down')
                      }
                      aria-label="Thumbs down"
                      aria-pressed={message.reaction === 'down'}
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-all duration-150 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                        message.reaction === 'down'
                          ? 'animate-vc-pop bg-rose-500/20 text-rose-300'
                          : 'text-white/90 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <ThumbsDown
                        className={`h-[19px] w-[19px] ${message.reaction === 'down' ? 'fill-rose-300' : ''}`}
                        strokeWidth={1.75}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onEditTurn(message.id);
                        inputRef.current?.focus();
                      }}
                      aria-label="Edit prompt"
                      title="Edit previous prompt"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                    >
                      <PencilLine className="h-[19px] w-[19px]" strokeWidth={1.75} />
                    </button>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId((prev) => (prev === message.id ? null : message.id));
                        }}
                        aria-label="More response actions"
                        aria-expanded={openMenuId === message.id}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                      >
                        <MoreVertical className="h-[19px] w-[19px]" strokeWidth={1.75} />
                      </button>

                      {openMenuId === message.id ? (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="animate-vc-fade-in absolute bottom-11 left-0 z-30 min-w-[176px] overflow-hidden rounded-2xl bg-[#1c1c1f] p-1.5 shadow-2xl ring-1 ring-white/12"
                        >
                          <button
                            type="button"
                            onClick={() => handleCopy(message)}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-zinc-100 transition-colors hover:bg-white/10"
                          >
                            {copiedId === message.id ? (
                              <Check className="h-4 w-4 text-emerald-300" />
                            ) : (
                              <Copy className="h-4 w-4 text-zinc-300" />
                            )}
                            <span>{copiedId === message.id ? 'Copied' : 'Copy response'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              onRegenerateTurn(message.id);
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-zinc-100 transition-colors hover:bg-white/10"
                          >
                            <RotateCcw className="h-4 w-4 text-zinc-300" />
                            <span>Regenerate</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSpeak(message)}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-zinc-100 transition-colors hover:bg-white/10"
                          >
                            {speakingId === message.id ? (
                              <VolumeX className="h-4 w-4 text-blue-300" />
                            ) : (
                              <Volume2 className="h-4 w-4 text-zinc-300" />
                            )}
                            <span>{speakingId === message.id ? 'Stop reading' : 'Read aloud'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              onDeleteTurn(message.id);
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-rose-300 transition-colors hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-4 w-4" />
                            <span>Delete turn</span>
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>

      {/* Compact single-row pill bottom composer (exact Screen 2 match) */}
      <div className="px-4 pb-5 pt-2 sm:px-8 sm:pb-7">
        {attachments.length > 0 ? (
          <div className="mb-2.5 flex flex-wrap gap-2 px-1">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="inline-flex max-w-[200px] items-center gap-2 rounded-xl bg-[#1a1a1c] px-2.5 py-1.5 text-xs text-zinc-100 ring-1 ring-white/10"
              >
                {att.kind === 'image' && att.previewUrl ? (
                  <img
                    src={att.previewUrl}
                    alt={att.name}
                    referrerPolicy="no-referrer"
                    className="h-6 w-6 shrink-0 rounded-md object-cover"
                  />
                ) : (
                  <FileText className="h-4 w-4 shrink-0 text-blue-300" />
                )}
                <span className="truncate">{att.name}</span>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.id)}
                  aria-label={`Remove ${att.name}`}
                  className="rounded-md p-0.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (isStreaming) {
              onStopStreaming();
            } else if (canSend) {
              onSubmit();
            }
          }}
          className="vc-composer vc-composer-chat flex min-h-[54px] items-center gap-1 rounded-full pl-5 pr-2 transition-all duration-250 ease-[cubic-bezier(0.16,1,0.3,1)]"
        >
          <label htmlFor="chat-prompt-input" className="sr-only">
            Enter a prompt
          </label>
          <input
            ref={inputRef}
            id="chat-prompt-input"
            type="text"
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isListening ? 'Listening…' : 'Enter a prompt here'}
            className="min-w-0 flex-1 bg-transparent text-[15px] text-white placeholder:text-[#8e8e9a] focus:outline-none"
          />

          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={onUploadClick}
              aria-label="Upload file"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <Upload className="h-[17px] w-[17px]" strokeWidth={1.9} />
            </button>
            <button
              type="button"
              onClick={onCameraClick}
              aria-label="Attach photo"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <Camera className="h-[17px] w-[17px]" strokeWidth={1.9} />
            </button>
            <button
              type="button"
              onClick={onMicClick}
              aria-label={isListening ? 'Stop voice dictation' : 'Start voice dictation'}
              aria-pressed={isListening}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                isListening
                  ? 'bg-blue-500/30 text-blue-200'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              {isListening ? (
                <MicOff className="h-[17px] w-[17px]" strokeWidth={1.9} />
              ) : (
                <Mic className="h-[17px] w-[17px]" strokeWidth={1.9} />
              )}
            </button>

            {isStreaming ? (
              <button
                type="submit"
                aria-label="Stop generating"
                className="ml-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-black transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
              >
                <Square className="h-3.5 w-3.5 fill-black" />
              </button>
            ) : canSend ? (
              <button
                type="submit"
                aria-label="Send prompt"
                className="ml-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-black transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
              >
                <ArrowUp className="h-[17px] w-[17px]" strokeWidth={2.4} />
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
