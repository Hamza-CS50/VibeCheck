interface VibeCheckMarkProps {
  className?: string;
}

/**
 * Faceted white 3D isometric cube mark matching the VibeCheck brand identity.
 */
export function VibeCheckMark({ className = 'w-7 h-7' }: VibeCheckMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Top diamond face */}
      <path
        d="M16 3.5L26.8 9.75L16 16L5.2 9.75L16 3.5Z"
        fill="#FFFFFF"
      />
      {/* Left vertical face */}
      <path
        d="M4.2 11.45L14.9 17.65V28.7L4.2 22.5V11.45Z"
        fill="#E4E4E7"
      />
      {/* Right vertical face */}
      <path
        d="M27.8 11.45L17.1 17.65V28.7L27.8 22.5V11.45Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
