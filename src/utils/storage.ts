import type { Conversation, SuggestionCardItem, UserProfile } from '../types/chat';

const CONVERSATIONS_KEY = 'vibecheck_conversations_v1';
const PROFILE_KEY = 'vibecheck_profile_v1';

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Ansh',
  avatarDataUrl: null,
  thinkingLevel: 'low',
};

export const HOME_SUGGESTIONS: SuggestionCardItem[] = [
  {
    id: 'road-trip',
    prompt: 'Suggest beautiful places to see on an upcoming road trip',
    icon: 'layers',
    layout: 'tall',
  },
  {
    id: 'petrol-pump',
    prompt: 'Nearest Petrol Pump',
    icon: 'pin',
    layout: 'compact',
  },
];

export const SAMPLE_CONVERSATION: Conversation = {
  id: 'sample_algebra_demo',
  title: '(a+b)^2=?',
  createdAt: 1735200000000,
  updatedAt: 1735200005000,
  messages: [
    {
      id: 'sample_msg_user_1',
      role: 'user',
      content: '(a+b)^2=?',
      createdAt: 1735200000000,
    },
    {
      id: 'sample_msg_ai_1',
      role: 'assistant',
      content: '(a+b)^2 = a^2+2ab+b^2',
      createdAt: 1735200005000,
      reaction: null,
    },
  ],
};

export function loadConversations(): Conversation[] {
  try {
    const raw = window.localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item): item is Conversation =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        Array.isArray(item.messages),
    );
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  try {
    // Strip large base64 data blobs beyond what localStorage comfortably holds if needed
    const serializable = conversations.slice(0, 40).map((conv) => ({
      ...conv,
      messages: conv.messages.map((msg) => ({
        ...msg,
        streaming: false,
        attachments: msg.attachments?.map((att) =>
          att.kind === 'image' && att.data.length > 250000
            ? { ...att, previewUrl: undefined }
            : att,
        ),
      })),
    }));
    window.localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadProfile(): UserProfile {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) {
      return DEFAULT_PROFILE;
    }
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim().slice(0, 40) : DEFAULT_PROFILE.name,
      avatarDataUrl:
        typeof parsed.avatarDataUrl === 'string' && parsed.avatarDataUrl.startsWith('data:image/')
          ? parsed.avatarDataUrl
          : null,
      thinkingLevel:
        parsed.thinkingLevel === 'minimal' ||
        parsed.thinkingLevel === 'low' ||
        parsed.thinkingLevel === 'medium' ||
        parsed.thinkingLevel === 'high'
          ? parsed.thinkingLevel
          : 'low',
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}
