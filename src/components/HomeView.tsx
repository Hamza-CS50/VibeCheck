import { useRef, useEffect, type KeyboardEvent } from 'react';
import {
  ArrowUp,
  Camera,
  Copy,
  FileText,
  MapPin,
  Mic,
  MicOff,
  Upload,
  X,
} from 'lucide-react';
import type { ChatAttachment, SuggestionCardItem } from '../types/chat';
import { VibeCheckMark } from './VibeCheckMark';

interface HomeViewProps {
  userName: string;
  suggestions: SuggestionCardItem[];
  prompt: string;
  attachments: ChatAttachment[];
  isListening: boolean;
  onPromptChange: (value: string) => void;
  onSubmit: (overridePrompt?: string) => void;
  onUploadClick: () => void;
  onCameraClick: () => void;
  onMicClick: () => void;
  onRemoveAttachment: (id: string) => void;
  onOpenProfile: () => void;
}

export function HomeView({
  userName,
  suggestions,
  prompt,
  attachments,
  isListening,
  onPromptChange,
  onSubmit,
  onUploadClick,
  onCameraClick,
  onMicClick,
  onRemoveAttachment,
  onOpenProfile,
}: HomeViewProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const tallCard = suggestions[0];
  const compactCard = suggestions[1];
  const canSend = prompt.trim().length > 0 || attachments.length > 0;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 108), 220)}px`;
  }, [prompt]);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (canSend) {
        onSubmit();
      }
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between px-5 pb-5 pt-4 sm:px-8 sm:pb-8">
      {/* Greeting in the upper living violet aurora zone */}
      <div className="animate-vc-fade-up pt-5 sm:pt-10 lg:pt-12">
        <h1 className="font-display text-balance text-[2.6rem] font-medium leading-[1.09] tracking-[-0.03em] text-white sm:text-[3.35rem] lg:text-[3.75rem]">
          Hello{' '}
          <button
            type="button"
            onClick={onOpenProfile}
            className="vc-name-gradient inline font-medium transition-opacity hover:opacity-85 focus-visible:rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300/70"
            title="Edit display name"
          >
            {userName}
          </button>
          <br />
          <span className="text-white/95">May I help you?</span>
        </h1>
      </div>

      {/* Lower OLED-black control stack */}
      <div className="mt-auto flex flex-col gap-3.5 pt-10 sm:gap-4">
        {/* Brand mark row */}
        <div
          className="animate-vc-fade-up flex items-center gap-2.5 px-0.5"
          style={{ animationDelay: '70ms' }}
        >
          <VibeCheckMark className="h-7 w-7 drop-shadow-[0_2px_10px_rgba(255,255,255,0.22)] sm:h-8 sm:w-8" />
          <span className="font-display text-[1.25rem] font-semibold tracking-[-0.02em] text-white sm:text-[1.4rem]">
            VibeCheck
          </span>
        </div>

        {/* Asymmetric bento suggestions grid (exact mockup layout with tactile OLED depth) */}
        <div className="grid grid-cols-[1.06fr_0.94fr] gap-3 sm:gap-3.5">
          {tallCard ? (
            <button
              type="button"
              onClick={() => onSubmit(tallCard.prompt)}
              style={{ animationDelay: '130ms' }}
              className="animate-vc-fade-up vc-card group flex min-h-[168px] flex-col justify-between rounded-[22px] p-4 text-left transition-all duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 active:scale-[0.982] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 sm:min-h-[192px] sm:p-5"
            >
              <span className="max-w-[16ch] text-[14.5px] font-normal leading-[1.42] tracking-[-0.005em] text-[#ececf1] transition-colors group-hover:text-white sm:max-w-[24ch] sm:text-[15.5px]">
                {tallCard.prompt}
              </span>
              <span className="mt-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#09090b] text-white ring-1 ring-white/10 transition-all duration-200 group-hover:scale-105 group-hover:bg-purple-500/20 group-hover:ring-purple-300/35">
                <Copy className="h-[17px] w-[17px]" strokeWidth={1.85} />
              </span>
            </button>
          ) : null}

          <div className="flex flex-col gap-3 sm:gap-3.5">
            {compactCard ? (
              <button
                type="button"
                onClick={() => onSubmit(compactCard.prompt)}
                style={{ animationDelay: '190ms' }}
                className="animate-vc-fade-up vc-card group flex min-h-[110px] flex-1 flex-col justify-between rounded-[22px] p-4 text-left transition-all duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 active:scale-[0.982] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 sm:min-h-[130px] sm:p-5"
              >
                <span className="text-[14.5px] font-normal leading-[1.35] tracking-[-0.005em] text-[#ececf1] transition-colors group-hover:text-white sm:text-[15.5px]">
                  {compactCard.prompt}
                </span>
                <span className="mt-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#09090b] text-white ring-1 ring-white/10 transition-all duration-200 group-hover:scale-105 group-hover:bg-purple-500/20 group-hover:ring-purple-300/35">
                  <MapPin className="h-[17px] w-[17px] fill-white text-[#09090b]" strokeWidth={1.8} />
                </span>
              </button>
            ) : null}

            {/* Horizontal Upload / Camera / Mic bar */}
            <div
              style={{ animationDelay: '240ms' }}
              className="animate-vc-fade-up vc-composer grid h-[48px] grid-cols-3 items-center rounded-[16px] px-1 sm:h-[50px]"
              role="toolbar"
              aria-label="Input tools"
            >
              <button
                type="button"
                onClick={onUploadClick}
                aria-label="Upload file"
                title="Upload image or text file"
                className="flex h-full min-h-[44px] items-center justify-center rounded-xl text-white/90 transition-all duration-150 hover:bg-white/10 hover:text-white active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
              >
                <Upload className="h-[18px] w-[18px]" strokeWidth={1.85} />
              </button>
              <button
                type="button"
                onClick={onCameraClick}
                aria-label="Capture or attach photo"
                title="Attach photo"
                className="flex h-full min-h-[44px] items-center justify-center rounded-xl text-white/90 transition-all duration-150 hover:bg-white/10 hover:text-white active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
              >
                <Camera className="h-[18px] w-[18px]" strokeWidth={1.85} />
              </button>
              <button
                type="button"
                onClick={onMicClick}
                aria-label={isListening ? 'Stop voice dictation' : 'Start voice dictation'}
                aria-pressed={isListening}
                title={isListening ? 'Stop listening' : 'Voice dictation'}
                className={`flex h-full min-h-[44px] items-center justify-center rounded-xl transition-all duration-150 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 ${
                  isListening
                    ? 'bg-purple-500/30 text-purple-200 ring-1 ring-purple-300/40'
                    : 'text-white/90 hover:bg-white/10 hover:text-white'
                }`}
              >
                {isListening ? (
                  <MicOff className="h-[18px] w-[18px]" strokeWidth={1.85} />
                ) : (
                  <Mic className="h-[18px] w-[18px]" strokeWidth={1.85} />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Large multi-line prompt input box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (canSend) {
              onSubmit();
            }
          }}
          style={{ animationDelay: '290ms' }}
          className="animate-vc-fade-up vc-composer vc-composer-home relative rounded-[22px] px-4 py-3.5 transition-all duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] sm:px-5 sm:py-4"
        >
          {attachments.length > 0 ? (
            <div className="mb-2.5 flex flex-wrap gap-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="animate-vc-fade-in inline-flex max-w-[210px] items-center gap-2 rounded-xl bg-[#26262d] px-2.5 py-1.5 text-xs text-zinc-100 ring-1 ring-white/10"
                >
                  {att.kind === 'image' && att.previewUrl ? (
                    <img
                      src={att.previewUrl}
                      alt={att.name}
                      referrerPolicy="no-referrer"
                      className="h-6 w-6 shrink-0 rounded-md object-cover"
                    />
                  ) : (
                    <FileText className="h-4 w-4 shrink-0 text-purple-300" />
                  )}
                  <span className="truncate">{att.name}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveAttachment(att.id)}
                    aria-label={`Remove ${att.name}`}
                    className="rounded-md p-0.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          <label htmlFor="home-prompt-input" className="sr-only">
            Enter a prompt
          </label>
          <textarea
            ref={textareaRef}
            id="home-prompt-input"
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={3}
            placeholder={isListening ? 'Listening… speak your prompt' : 'Enter a prompt here'}
            className="vc-scroll block w-full resize-none bg-transparent pr-12 text-[15px] leading-relaxed text-white placeholder:text-[#8e8e9a] focus:outline-none sm:text-[15.5px]"
          />

          {canSend ? (
            <button
              type="submit"
              aria-label="Send prompt"
              className="animate-vc-modal-in absolute bottom-3.5 right-3.5 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-lg shadow-purple-500/20 transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
            >
              <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.4} />
            </button>
          ) : null}
        </form>
      </div>
    </div>
  );
}
