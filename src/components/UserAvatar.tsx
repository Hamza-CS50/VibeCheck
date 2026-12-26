import { getInitials } from '../utils/chatHelpers';

interface UserAvatarProps {
  name: string;
  avatarDataUrl: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  sm: 'w-8 h-8 text-[11px]',
  md: 'w-9 h-9 text-xs',
  lg: 'w-16 h-16 text-lg',
};

export function UserAvatar({
  name,
  avatarDataUrl,
  size = 'md',
  className = '',
}: UserAvatarProps) {
  const safeSrc =
    avatarDataUrl && avatarDataUrl.startsWith('data:image/') ? avatarDataUrl : null;

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-amber-200 via-orange-300 to-violet-500 font-semibold tracking-tight text-zinc-950 ring-1 ring-white/25 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {safeSrc ? (
        <img
          src={safeSrc}
          alt={`${name} avatar`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </span>
  );
}
