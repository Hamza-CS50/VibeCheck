import { useRef, useState, type ChangeEvent } from 'react';
import { Camera, RotateCcw, X } from 'lucide-react';
import type { ThinkingLevel, UserProfile } from '../types/chat';
import { UserAvatar } from './UserAvatar';
import { MAX_IMAGE_BYTES } from '../utils/chatHelpers';

interface ProfileModalProps {
  open: boolean;
  profile: UserProfile;
  onClose: () => void;
  onSave: (next: UserProfile) => void;
}

const DEPTH_OPTIONS: Array<{ value: ThinkingLevel; label: string; desc: string }> = [
  { value: 'minimal', label: 'Instant', desc: 'Fastest replies' },
  { value: 'low', label: 'Balanced', desc: 'Quick and thoughtful' },
  { value: 'medium', label: 'Deep', desc: 'Extra reasoning' },
];

export function ProfileModal({ open, profile, onClose, onSave }: ProfileModalProps) {
  const [name, setName] = useState(profile.name);
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(profile.avatarDataUrl);
  const [thinkingLevel, setThinkingLevel] = useState<ThinkingLevel>(profile.thinkingLevel);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) {
    return null;
  }

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose a valid image file (PNG, JPEG, or WebP).');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Avatar image must be smaller than 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        setAvatarDataUrl(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Display name cannot be empty.');
      return;
    }
    onSave({
      name: trimmed.slice(0, 40),
      avatarDataUrl,
      thinkingLevel,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Profile settings">
      <div
        className="animate-vc-fade-in fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="animate-vc-modal-in relative z-10 w-full max-w-sm rounded-3xl bg-[#101014]/95 p-6 shadow-2xl backdrop-blur-xl ring-1 ring-white/12">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-white">Profile</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Avatar picker */}
        <div className="mt-5 flex items-center gap-4">
          <UserAvatar name={name || 'VC'} avatarDataUrl={avatarDataUrl} size="lg" />
          <div className="flex flex-col gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handlePhotoChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-[#1f1f24] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#2a2a30]"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Upload photo</span>
            </button>
            {avatarDataUrl ? (
              <button
                type="button"
                onClick={() => setAvatarDataUrl(null)}
                className="inline-flex items-center gap-1.5 px-1 text-xs text-zinc-400 transition-colors hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset to initials</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Name field */}
        <div className="mt-5">
          <label htmlFor="profile-name-input" className="block text-xs font-medium text-zinc-400">
            Display name
          </label>
          <input
            id="profile-name-input"
            type="text"
            value={name}
            maxLength={40}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            className="mt-1.5 h-11 w-full rounded-xl bg-[#1b1b1f] px-3.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-purple-400"
            placeholder="Your name"
          />
        </div>

        {/* Response depth */}
        <div className="mt-5">
          <span className="block text-xs font-medium text-zinc-400">Response style</span>
          <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl bg-[#1b1b1f] p-1">
            {DEPTH_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setThinkingLevel(opt.value)}
                className={`min-h-[44px] rounded-lg px-2 py-1.5 text-center transition-colors ${
                  thinkingLevel === opt.value
                    ? 'bg-white text-black font-semibold'
                    : 'text-zinc-300 hover:text-white'
                }`}
                title={opt.desc}
              >
                <span className="block text-xs">{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <p className="mt-3 text-xs text-rose-300">{error}</p>
        ) : null}

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl px-4 text-sm font-medium text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="min-h-[42px] rounded-xl bg-white px-5 text-sm font-semibold text-black transition-opacity hover:opacity-90"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
