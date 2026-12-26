interface AuroraCanvasProps {
  mode: 'home' | 'chat';
}

/**
 * Ultra-fast GPU-composited living aurora background.
 * Uses pure feathered radial gradients (zero expensive blur() filters) so it
 * drifts seamlessly at 60–120fps on every device while fading into pure OLED black.
 */
export function AuroraCanvas({ mode }: AuroraCanvasProps) {
  const isChat = mode === 'chat';
  const homePlayState = isChat ? 'paused' : 'running';
  const chatPlayState = isChat ? 'running' : 'paused';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-black"
    >
      {/* HOME STATE — Living Violet / Orchid / Amethyst Aurora */}
      <div
        className={`absolute inset-x-0 top-0 h-[76%] transition-opacity duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] sm:h-[80%] ${
          isChat ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, #521eb0 0%, #3a1478 36%, #180834 64%, #000000 96%)',
          }}
        />

        {/* Primary drifting royal violet orb */}
        <div
          className="vc-aurora-orb absolute -left-[22%] -top-[34%] h-[135%] w-[104%]"
          style={{
            background:
              'radial-gradient(closest-side at 48% 48%, rgba(139, 92, 246, 0.92) 0%, rgba(109, 40, 217, 0.56) 44%, rgba(76, 29, 149, 0) 100%)',
            animation: 'vc-aurora-drift-a 16s ease-in-out infinite',
            animationPlayState: homePlayState,
            willChange: 'transform',
          }}
        />

        {/* Luminous orchid-magenta crest orb */}
        <div
          className="vc-aurora-orb absolute -right-[24%] -top-[38%] h-[132%] w-[98%]"
          style={{
            background:
              'radial-gradient(closest-side at 50% 48%, rgba(232, 121, 249, 0.85) 0%, rgba(192, 132, 252, 0.48) 38%, rgba(147, 51, 234, 0.18) 68%, rgba(88, 28, 135, 0) 100%)',
            animation: 'vc-aurora-drift-b 19s ease-in-out infinite',
            animationPlayState: homePlayState,
            willChange: 'transform',
          }}
        />

        {/* Center breathing amethyst glow */}
        <div
          className="vc-aurora-orb absolute left-[8%] -top-[22%] h-[112%] w-[86%]"
          style={{
            background:
              'radial-gradient(closest-side at 50% 50%, rgba(167, 139, 250, 0.55) 0%, rgba(109, 40, 217, 0.22) 52%, rgba(0, 0, 0, 0) 100%)',
            animation: 'vc-aurora-drift-c 13s ease-in-out infinite',
            animationPlayState: homePlayState,
            willChange: 'transform, opacity',
          }}
        />

        {/* Subtle flowing horizontal aurora ribbon */}
        <div
          className="vc-aurora-orb absolute -inset-x-[18%] top-[6%] h-[58%]"
          style={{
            background:
              'radial-gradient(closest-side at 50% 50%, rgba(216, 180, 254, 0.34) 0%, rgba(192, 132, 252, 0.14) 55%, rgba(124, 58, 237, 0) 100%)',
            animation: 'vc-aurora-wave 14s ease-in-out infinite',
            animationPlayState: homePlayState,
            willChange: 'transform, opacity',
          }}
        />
      </div>

      {/* CHAT STATE — Living Cobalt / Sapphire / Cerulean Aurora */}
      <div
        className={`absolute inset-x-0 top-0 h-[72%] transition-opacity duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] sm:h-[76%] ${
          isChat ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, #163ea8 0%, #0e2669 36%, #050f2e 66%, #000000 96%)',
          }}
        />

        {/* Primary drifting royal cobalt orb */}
        <div
          className="vc-aurora-orb absolute -left-[22%] -top-[34%] h-[132%] w-[102%]"
          style={{
            background:
              'radial-gradient(closest-side at 46% 48%, rgba(59, 130, 246, 0.92) 0%, rgba(29, 78, 216, 0.56) 46%, rgba(23, 37, 84, 0) 100%)',
            animation: 'vc-aurora-drift-b 18s ease-in-out infinite',
            animationPlayState: chatPlayState,
            willChange: 'transform',
          }}
        />

        {/* Luminous cerulean crest orb */}
        <div
          className="vc-aurora-orb absolute -right-[22%] -top-[36%] h-[128%] w-[96%]"
          style={{
            background:
              'radial-gradient(closest-side at 50% 48%, rgba(96, 165, 250, 0.85) 0%, rgba(37, 99, 235, 0.48) 42%, rgba(30, 64, 175, 0.16) 72%, rgba(15, 23, 42, 0) 100%)',
            animation: 'vc-aurora-drift-a 15s ease-in-out infinite',
            animationPlayState: chatPlayState,
            willChange: 'transform',
          }}
        />

        {/* Center breathing sky-sapphire ribbon */}
        <div
          className="vc-aurora-orb absolute left-[10%] -top-[20%] h-[110%] w-[84%]"
          style={{
            background:
              'radial-gradient(closest-side at 50% 50%, rgba(56, 189, 248, 0.42) 0%, rgba(37, 99, 235, 0.2) 54%, rgba(0, 0, 0, 0) 100%)',
            animation: 'vc-aurora-drift-c 12s ease-in-out infinite',
            animationPlayState: chatPlayState,
            willChange: 'transform, opacity',
          }}
        />

        <div
          className="vc-aurora-orb absolute -inset-x-[18%] top-[6%] h-[54%]"
          style={{
            background:
              'radial-gradient(closest-side at 50% 50%, rgba(147, 197, 253, 0.28) 0%, rgba(56, 189, 248, 0.12) 55%, rgba(37, 99, 235, 0) 100%)',
            animation: 'vc-aurora-wave 16s ease-in-out infinite',
            animationPlayState: chatPlayState,
            willChange: 'transform, opacity',
          }}
        />
      </div>

      {/* Seamless OLED fade mask into pitch #000000 black */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.04) 28%, rgba(0,0,0,0.5) 48%, rgba(0,0,0,0.92) 60%, #000000 68%)',
        }}
      />

      {/* Ultra-fine micro-grain overlay to eliminate OLED gradient banding */}
      <div className="vc-grain absolute inset-0" />
    </div>
  );
}
