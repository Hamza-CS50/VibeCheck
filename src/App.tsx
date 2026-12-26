import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import { Menu } from 'lucide-react';
import type {
  ChatAttachment,
  ChatMessage,
  Conversation,
  MessageReaction,
  UserProfile,
} from './types/chat';
import {
  MAX_ATTACHMENTS,
  buildApiMessages,
  createId,
  deriveConversationTitle,
  exportConversationMarkdown,
  validateAttachmentFile,
  validatePromptInput,
} from './utils/chatHelpers';
import {
  HOME_SUGGESTIONS,
  SAMPLE_CONVERSATION,
  loadConversations,
  loadProfile,
  saveConversations,
  saveProfile,
} from './utils/storage';
import { UserAvatar } from './components/UserAvatar';
import { HomeView } from './components/HomeView';
import { ChatView } from './components/ChatView';
import { HistoryDrawer } from './components/HistoryDrawer';
import { ProfileModal } from './components/ProfileModal';
import { AuroraCanvas } from './components/AuroraCanvas';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<{ 0: { transcript: string } }>;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations());
  const [activeConversationId, setActiveConversationId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('view') === 'chat' || params.get('demo') === '1') {
        return SAMPLE_CONVERSATION.id;
      }
    }
    return null;
  });
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [prompt, setPrompt] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const uploadInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  // Ensure demo conversation exists if opened via ?view=chat or ?demo=1
  useEffect(() => {
    if (activeConversationId === SAMPLE_CONVERSATION.id) {
      setConversations((prev) =>
        prev.some((c) => c.id === SAMPLE_CONVERSATION.id) ? prev : [SAMPLE_CONVERSATION, ...prev],
      );
    }
  }, [activeConversationId]);

  // Persist conversations & profile
  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
      noticeTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      recognitionRef.current?.stop();
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
        setProfileOpen(false);
      } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setDrawerOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId],
  );

  const isChatMode = activeConversation !== null && activeConversation.messages.length > 0;

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setConversations((prev) =>
      prev.map((conv) => ({
        ...conv,
        messages: conv.messages.map((msg) =>
          msg.streaming ? { ...msg, streaming: false } : msg,
        ),
      })),
    );
  }, []);

  const streamAssistantReply = useCallback(
    async (
      conversationId: string,
      assistantMessageId: string,
      historyForApi: ChatMessage[],
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsStreaming(true);

      const updateAssistant = (updater: (msg: ChatMessage) => ChatMessage) => {
        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === conversationId
              ? {
                  ...conv,
                  updatedAt: Date.now(),
                  messages: conv.messages.map((msg) =>
                    msg.id === assistantMessageId ? updater(msg) : msg,
                  ),
                }
              : conv,
          ),
        );
      };

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: buildApiMessages(historyForApi),
            userName: profile.name,
            thinkingLevel: profile.thinkingLevel,
          }),
          signal: controller.signal,
        });

        const contentType = response.headers.get('content-type') || '';
        if (!response.ok || !contentType.includes('text/event-stream')) {
          const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
          updateAssistant((msg) => ({
            ...msg,
            streaming: false,
            error:
              errorBody?.error ||
              'Could not reach VibeCheck right now. Please try again.',
          }));
          return;
        }

        if (!response.body) {
          updateAssistant((msg) => ({
            ...msg,
            streaming: false,
            error: 'Streaming response was unavailable. Please try again.',
          }));
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';
        let encounteredError: string | null = null;

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';

          for (const rawEvent of events) {
            const dataLine = rawEvent
              .split('\n')
              .find((line) => line.startsWith('data: '));
            if (!dataLine) continue;

            let payload: { type?: string; text?: string; message?: string };
            try {
              payload = JSON.parse(dataLine.slice(6));
            } catch {
              continue;
            }

            if (payload.type === 'delta' && typeof payload.text === 'string') {
              accumulated += payload.text;
              const snapshot = accumulated;
              updateAssistant((msg) => ({
                ...msg,
                content: snapshot,
                streaming: true,
              }));
            } else if (payload.type === 'error') {
              encounteredError =
                payload.message || 'An error occurred while generating the reply.';
            }
          }
        }

        if (encounteredError) {
          updateAssistant((msg) => ({
            ...msg,
            content: accumulated,
            streaming: false,
            error: accumulated ? undefined : encounteredError,
          }));
          if (accumulated) {
            showNotice(encounteredError);
          }
        } else {
          updateAssistant((msg) => ({
            ...msg,
            content: accumulated,
            streaming: false,
            error: accumulated ? undefined : 'No response received. Please try again.',
          }));
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          return;
        }
        updateAssistant((msg) => ({
          ...msg,
          streaming: false,
          error: 'Connection interrupted. Check your network and try again.',
        }));
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
          setIsStreaming(false);
        }
      }
    },
    [profile.name, profile.thinkingLevel, showNotice],
  );

  const handleSubmit = useCallback(
    (overridePrompt?: string) => {
      if (isStreaming) return;

      const textToSend = overridePrompt !== undefined ? overridePrompt : prompt;
      const pendingAttachments = overridePrompt !== undefined ? [] : attachments;
      const validation = validatePromptInput(textToSend, pendingAttachments);
      if (!validation.valid) {
        showNotice(validation.error);
        return;
      }

      if (isListening) {
        recognitionRef.current?.stop();
        setIsListening(false);
      }

      const now = Date.now();
      const userMessage: ChatMessage = {
        id: createId('msg'),
        role: 'user',
        content: textToSend.trim(),
        createdAt: now,
        attachments: pendingAttachments.length > 0 ? pendingAttachments : undefined,
      };
      const assistantMessage: ChatMessage = {
        id: createId('msg'),
        role: 'assistant',
        content: '',
        createdAt: now + 1,
        streaming: true,
        reaction: null,
      };

      setPrompt('');
      setAttachments([]);

      if (activeConversation) {
        const nextHistory = [...activeConversation.messages, userMessage];
        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === activeConversation.id
              ? {
                  ...conv,
                  updatedAt: now,
                  messages: [...conv.messages, userMessage, assistantMessage],
                }
              : conv,
          ),
        );
        void streamAssistantReply(activeConversation.id, assistantMessage.id, nextHistory);
      } else {
        const newConv: Conversation = {
          id: createId('chat'),
          title: deriveConversationTitle(
            userMessage.content || userMessage.attachments?.[0]?.name || 'New Chat',
          ),
          createdAt: now,
          updatedAt: now,
          messages: [userMessage, assistantMessage],
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(newConv.id);
        void streamAssistantReply(newConv.id, assistantMessage.id, [userMessage]);
      }
    },
    [
      activeConversation,
      attachments,
      isListening,
      isStreaming,
      prompt,
      showNotice,
      streamAssistantReply,
    ],
  );

  const handleFileSelection = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(event.target.files ?? []);
      event.target.value = '';
      if (files.length === 0) return;

      const remainingSlots = MAX_ATTACHMENTS - attachments.length;
      if (remainingSlots <= 0) {
        showNotice(`You can attach up to ${MAX_ATTACHMENTS} files per message.`);
        return;
      }

      for (const file of files.slice(0, remainingSlots)) {
        const check = validateAttachmentFile(file);
        if (!check.valid) {
          showNotice(check.error);
          continue;
        }

        const reader = new FileReader();
        if (check.kind === 'image') {
          reader.onload = () => {
            if (typeof reader.result !== 'string') return;
            const commaIdx = reader.result.indexOf(',');
            const base64 = commaIdx >= 0 ? reader.result.slice(commaIdx + 1) : '';
            if (!base64) return;
            setAttachments((prev) => [
              ...prev,
              {
                id: createId('att'),
                kind: 'image',
                name: file.name,
                mimeType: file.type || 'image/png',
                data: base64,
                previewUrl: reader.result as string,
              },
            ]);
          };
          reader.readAsDataURL(file);
        } else {
          reader.onload = () => {
            if (typeof reader.result !== 'string') return;
            setAttachments((prev) => [
              ...prev,
              {
                id: createId('att'),
                kind: 'text',
                name: file.name,
                mimeType: file.type || 'text/plain',
                data: reader.result as string,
              },
            ]);
          };
          reader.readAsText(file);
        }
      }
    },
    [attachments.length, showNotice],
  );

  const handleMicToggle = useCallback(() => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      showNotice('Voice dictation is not supported in this browser.');
      return;
    }

    const recognition = new Ctor();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = false;
    const basePrompt = prompt;

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
      }
      setPrompt(basePrompt ? `${basePrompt.trimEnd()} ${transcript}` : transcript);
    };
    recognition.onerror = () => {
      setIsListening(false);
      showNotice('Could not access the microphone. Check browser permissions.');
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      showNotice('Unable to start voice dictation.');
    }
  }, [isListening, prompt, showNotice]);

  const handleReaction = useCallback(
    (messageId: string, reaction: MessageReaction) => {
      if (!activeConversationId) return;
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === activeConversationId
            ? {
                ...conv,
                messages: conv.messages.map((msg) =>
                  msg.id === messageId ? { ...msg, reaction } : msg,
                ),
              }
            : conv,
        ),
      );
    },
    [activeConversationId],
  );

  const handleEditTurn = useCallback(
    (assistantMessageId: string) => {
      if (!activeConversation || isStreaming) return;
      const idx = activeConversation.messages.findIndex((m) => m.id === assistantMessageId);
      if (idx <= 0) return;
      const prevUser = activeConversation.messages[idx - 1];
      if (prevUser.role !== 'user') return;

      setPrompt(prevUser.content);
      setAttachments(prevUser.attachments ?? []);
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === activeConversation.id
            ? { ...conv, messages: conv.messages.slice(0, idx - 1) }
            : conv,
        ),
      );
    },
    [activeConversation, isStreaming],
  );

  const handleRegenerateTurn = useCallback(
    (assistantMessageId: string) => {
      if (!activeConversation || isStreaming) return;
      const idx = activeConversation.messages.findIndex((m) => m.id === assistantMessageId);
      if (idx <= 0) return;
      const historyUpToUser = activeConversation.messages.slice(0, idx);
      if (historyUpToUser[historyUpToUser.length - 1]?.role !== 'user') return;

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === activeConversation.id
            ? {
                ...conv,
                updatedAt: Date.now(),
                messages: conv.messages.map((msg, i) =>
                  i === idx
                    ? { ...msg, content: '', error: undefined, streaming: true, reaction: null }
                    : msg,
                ),
              }
            : conv,
        ),
      );
      void streamAssistantReply(activeConversation.id, assistantMessageId, historyUpToUser);
    },
    [activeConversation, isStreaming, streamAssistantReply],
  );

  const handleDeleteTurn = useCallback(
    (assistantMessageId: string) => {
      if (!activeConversation || isStreaming) return;
      const idx = activeConversation.messages.findIndex((m) => m.id === assistantMessageId);
      if (idx < 0) return;
      const startRemove =
        idx > 0 && activeConversation.messages[idx - 1].role === 'user' ? idx - 1 : idx;

      const remaining = [
        ...activeConversation.messages.slice(0, startRemove),
        ...activeConversation.messages.slice(idx + 1),
      ];

      if (remaining.length === 0) {
        setConversations((prev) => prev.filter((c) => c.id !== activeConversation.id));
        setActiveConversationId(null);
      } else {
        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === activeConversation.id
              ? { ...conv, updatedAt: Date.now(), messages: remaining }
              : conv,
          ),
        );
      }
    },
    [activeConversation, isStreaming],
  );

  const handleNewChat = useCallback(() => {
    stopStreaming();
    setActiveConversationId(null);
    setPrompt('');
    setAttachments([]);
  }, [stopStreaming]);

  const handleLoadSample = useCallback(() => {
    stopStreaming();
    setConversations((prev) =>
      prev.some((c) => c.id === SAMPLE_CONVERSATION.id) ? prev : [SAMPLE_CONVERSATION, ...prev],
    );
    setActiveConversationId(SAMPLE_CONVERSATION.id);
  }, [stopStreaming]);

  const handleDeleteConversation = useCallback(
    (id: string) => {
      if (id === activeConversationId) {
        stopStreaming();
        setActiveConversationId(null);
      }
      setConversations((prev) => prev.filter((c) => c.id !== id));
    },
    [activeConversationId, stopStreaming],
  );

  const handleExportActive = useCallback(() => {
    if (!activeConversation) return;
    const markdown = exportConversationMarkdown(activeConversation);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vibecheck-${activeConversation.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'chat'}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showNotice('Chat exported as Markdown.');
  }, [activeConversation, showNotice]);

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-black text-white">
      {/* Live moving GPU-composited aurora fading into pure OLED black */}
      <AuroraCanvas mode={isChatMode ? 'chat' : 'home'} />

      {/* Hidden file inputs for Upload & Camera buttons */}
      <input
        ref={uploadInputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/gif,.txt,.md,.csv,.json,.js,.ts,.tsx,.jsx,.py,.html,.css"
        onChange={handleFileSelection}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileSelection}
        className="hidden"
      />

      {/* Main app shell centered for balanced desktop + full-bleed mobile presence */}
      <div className="relative z-10 mx-auto flex h-full w-full max-w-[720px] flex-col">
        {/* Minimal top bar (exact mockup: hamburger left, circular avatar right) */}
        <header className="safe-top flex shrink-0 items-center justify-between px-4 pb-2 sm:px-7 sm:pt-6">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open conversations menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/12 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <Menu className="h-[26px] w-[26px]" strokeWidth={2.2} />
          </button>

          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            aria-label={`Open profile for ${profile.name}`}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <UserAvatar
              name={profile.name}
              avatarDataUrl={profile.avatarDataUrl}
              size="md"
            />
          </button>
        </header>

        {/* Active screen */}
        <main className="flex min-h-0 flex-1 flex-col">
          {isChatMode && activeConversation ? (
            <ChatView
              messages={activeConversation.messages}
              userName={profile.name}
              userAvatarUrl={profile.avatarDataUrl}
              prompt={prompt}
              attachments={attachments}
              isStreaming={isStreaming}
              isListening={isListening}
              onPromptChange={setPrompt}
              onSubmit={() => handleSubmit()}
              onStopStreaming={stopStreaming}
              onUploadClick={() => uploadInputRef.current?.click()}
              onCameraClick={() => cameraInputRef.current?.click()}
              onMicClick={handleMicToggle}
              onRemoveAttachment={(id) =>
                setAttachments((prev) => prev.filter((item) => item.id !== id))
              }
              onReaction={handleReaction}
              onEditTurn={handleEditTurn}
              onRegenerateTurn={handleRegenerateTurn}
              onDeleteTurn={handleDeleteTurn}
            />
          ) : (
            <HomeView
              userName={profile.name}
              suggestions={HOME_SUGGESTIONS}
              prompt={prompt}
              attachments={attachments}
              isListening={isListening}
              onPromptChange={setPrompt}
              onSubmit={handleSubmit}
              onUploadClick={() => uploadInputRef.current?.click()}
              onCameraClick={() => cameraInputRef.current?.click()}
              onMicClick={handleMicToggle}
              onRemoveAttachment={(id) =>
                setAttachments((prev) => prev.filter((item) => item.id !== id))
              }
              onOpenProfile={() => setProfileOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Subtle floating notice toast (no window.alert) */}
      {notice ? (
        <div
          role="status"
          aria-live="polite"
          className="animate-vc-fade-up fixed left-1/2 top-20 z-50 w-[min(90vw,360px)] -translate-x-1/2 rounded-2xl bg-[#1c1c20]/95 px-4 py-2.5 text-center text-xs font-medium text-white shadow-xl ring-1 ring-white/15 backdrop-blur-md"
        >
          {notice}
        </div>
      ) : null}

      {/* Slide-out navigation drawer */}
      <HistoryDrawer
        open={drawerOpen}
        conversations={conversations}
        activeConversationId={activeConversationId}
        profile={profile}
        onClose={() => setDrawerOpen(false)}
        onNewChat={handleNewChat}
        onSelectConversation={(id) => {
          stopStreaming();
          setActiveConversationId(id);
        }}
        onDeleteConversation={handleDeleteConversation}
        onLoadSample={handleLoadSample}
        onExportActive={handleExportActive}
        onOpenProfile={() => setProfileOpen(true)}
      />

      {/* Profile settings modal */}
      <ProfileModal
        open={profileOpen}
        profile={profile}
        onClose={() => setProfileOpen(false)}
        onSave={(next) => {
          setProfile(next);
          showNotice('Profile saved.');
        }}
      />
    </div>
  );
}
