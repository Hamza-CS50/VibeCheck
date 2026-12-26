export type ThinkingLevel = 'minimal' | 'low' | 'medium' | 'high';

export type MessageReaction = 'up' | 'down' | null;

export interface ChatAttachment {
  id: string;
  kind: 'image' | 'text';
  name: string;
  mimeType: string;
  data: string; // base64 (without data URI prefix) for images, plain text for text files
  previewUrl?: string; // data URI for safe image preview
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  attachments?: ChatAttachment[];
  reaction?: MessageReaction;
  error?: string;
  streaming?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface UserProfile {
  name: string;
  avatarDataUrl: string | null;
  thinkingLevel: ThinkingLevel;
}

export interface SuggestionCardItem {
  id: string;
  prompt: string;
  icon: 'layers' | 'pin';
  layout: 'tall' | 'compact';
}
