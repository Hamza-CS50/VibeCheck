import { useMemo, useState } from 'react';
import {
  Download,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { Conversation, UserProfile } from '../types/chat';
import { VibeCheckMark } from './VibeCheckMark';
import { UserAvatar } from './UserAvatar';

interface HistoryDrawerProps {
  open: boolean;
  conversations: Conversation[];
  activeConversationId: string | null;
  profile: UserProfile;
  onClose: () => void;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onLoadSample: () => void;
  onExportActive: () => void;
  onOpenProfile: () => void;
}

export function HistoryDrawer({
  open,
  conversations,
  activeConversationId,
  profile,
  onClose,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  onLoadSample,
  onExportActive,
  onOpenProfile,
}: HistoryDrawerProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q)),
    );
  }, [conversations, query]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Conversations menu">
      <div
        className="animate-vc-fade-in fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      <aside className="animate-vc-drawer-in relative z-10 flex h-full w-[min(320px,86vw)] flex-col bg-[#0a0a0d]/95 p-4 shadow-2xl backdrop-blur-xl ring-1 ring-white/10">
        {/* Header */}
        <div className="flex items-center justify-between px-1 pb-4">
          <div className="flex items-center gap-2.5">
            <VibeCheckMark className="h-6 w-6" />
            <span className="font-display text-lg font-semibold tracking-[-0.02em] text-white">VibeCheck</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* New Chat CTA */}
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onClose();
          }}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 text-sm font-semibold text-black transition-transform hover:opacity-90 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
        >
          <Plus className="h-4 w-4" strokeWidth={2.4} />
          <span>New chat</span>
        </button>

        {/* Search */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <label htmlFor="history-search" className="sr-only">
            Search conversations
          </label>
          <input
            id="history-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats"
            className="h-10 w-full rounded-xl bg-[#18181b] pl-10 pr-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-white/25"
          />
        </div>

        {/* Conversations list */}
        <div className="vc-scroll mt-4 flex-1 overflow-y-auto pr-1">
          <p className="px-2 pb-2 text-xs font-medium text-zinc-500">Recent</p>

          {filtered.length === 0 ? (
            <div className="rounded-2xl bg-[#141417] p-4 text-center">
              <p className="text-xs leading-relaxed text-zinc-400">
                {query ? 'No matching chats found.' : 'Your conversations appear here.'}
              </p>
              {!query ? (
                <button
                  type="button"
                  onClick={() => {
                    onLoadSample();
                    onClose();
                  }}
                  className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20"
                >
                  <Sparkles className="h-3.5 w-3.5 text-purple-300" />
                  <span>Preview sample chat</span>
                </button>
              ) : null}
            </div>
          ) : (
            <ul className="space-y-1">
              {filtered.map((conv) => {
                const isActive = conv.id === activeConversationId;
                return (
                  <li key={conv.id} className="group relative flex items-center">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectConversation(conv.id);
                        onClose();
                      }}
                      className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 pr-10 text-left text-sm transition-colors ${
                        isActive
                          ? 'bg-[#202026] font-medium text-white'
                          : 'text-zinc-300 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      <MessageSquare className="h-4 w-4 shrink-0 text-zinc-500" />
                      <span className="truncate">{conv.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteConversation(conv.id)}
                      aria-label={`Delete conversation "${conv.title}"`}
                      className="absolute right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 opacity-70 transition-colors hover:bg-rose-500/15 hover:text-rose-300 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer actions */}
        <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
          {activeConversationId ? (
            <button
              type="button"
              onClick={() => {
                onExportActive();
                onClose();
              }}
              className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-sm text-zinc-300 transition-colors hover:bg-white/8 hover:text-white"
            >
              <Download className="h-4 w-4 text-zinc-400" />
              <span>Export chat (.md)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onLoadSample();
                onClose();
              }}
              className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-sm text-zinc-300 transition-colors hover:bg-white/8 hover:text-white"
            >
              <Sparkles className="h-4 w-4 text-purple-300" />
              <span>Load example chat</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenProfile();
            }}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-2.5 text-left transition-colors hover:bg-white/8"
          >
            <UserAvatar name={profile.name} avatarDataUrl={profile.avatarDataUrl} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{profile.name}</p>
              <p className="text-xs text-zinc-500">Profile &amp; preferences</p>
            </div>
          </button>
        </div>
      </aside>
    </div>
  );
}
