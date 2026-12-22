// ─── Completion checkbox with celebration animation ───────────────────────────

interface CompletionCheckboxProps {
  resolved: boolean;
  pending: boolean;
  celebrating: boolean;
  onToggle: () => void;
}

const PARTICLE_CONFIG = [
  { angle:   0, dist: 18, color: '#4ade80' },
  { angle:  45, dist: 20, color: '#34d399' },
  { angle:  90, dist: 18, color: '#2dd4bf' },
  { angle: 135, dist: 22, color: '#86efac' },
  { angle: 180, dist: 18, color: '#4ade80' },
  { angle: 225, dist: 20, color: '#6ee7b7' },
  { angle: 270, dist: 18, color: '#34d399' },
  { angle: 315, dist: 22, color: '#a7f3d0' },
];

export function CompletionCheckbox({
  resolved,
  pending,
  celebrating,
  onToggle,
}: CompletionCheckboxProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={pending}
      aria-label={resolved ? 'Mark as open' : 'Mark as resolved'}
      className="relative shrink-0 w-6 h-6 flex items-center justify-center disabled:opacity-40 group"
    >
      {/* Particle burst — only while celebrating */}
      {celebrating && PARTICLE_CONFIG.map((p, i) => {
        const rad = (p.angle * Math.PI) / 180;
        const tx = Math.round(Math.cos(rad) * p.dist);
        const ty = Math.round(Math.sin(rad) * p.dist);
        return (
          <span
            key={i}
            aria-hidden
            className="absolute top-1/2 left-1/2 w-1.5 h-1.5 rounded-full pointer-events-none animate-todo-particle"
            style={{ backgroundColor: p.color, '--tx': `${tx}px`, '--ty': `${ty}px`, animationDelay: `${i * 18}ms` } as React.CSSProperties}
          />
        );
      })}

      {/* SVG circle + animated checkmark */}
      <svg
        viewBox="0 0 20 20"
        className={`w-5 h-5 overflow-visible ${celebrating ? 'animate-todo-circle-spring' : ''}`}
        aria-hidden
      >
        {/* Ring / filled circle */}
        <circle
          cx="10" cy="10" r="8.5"
          strokeWidth="1.5"
          fill={resolved ? '#22c55e' : 'none'}
          stroke={resolved ? '#22c55e' : 'currentColor'}
          className={`transition-colors duration-200 ${!resolved ? 'text-muted-foreground group-hover:text-foreground' : ''}`}
        />
        {/* Checkmark — draws itself in when celebrating, static otherwise */}
        {resolved && (
          <path
            d="M5 10.5 L8.5 14 L15 7.5"
            fill="none"
            stroke="white"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={celebrating ? 'animate-todo-check-draw' : ''}
            style={{ strokeDasharray: 16, strokeDashoffset: celebrating ? 16 : 0 }}
          />
        )}
      </svg>
    </button>
  );
}
