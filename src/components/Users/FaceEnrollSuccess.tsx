const ENROLL_PARTICLES = [
  { angle:   0, dist: 36, color: '#2dd4bf' },
  { angle:  45, dist: 40, color: '#14b8a6' },
  { angle:  90, dist: 36, color: '#0d9488' },
  { angle: 135, dist: 44, color: '#5eead4' },
  { angle: 180, dist: 36, color: '#2dd4bf' },
  { angle: 225, dist: 40, color: '#99f6e4' },
  { angle: 270, dist: 36, color: '#14b8a6' },
  { angle: 315, dist: 44, color: '#0d9488' },
];

interface FaceEnrollSuccessProps {
  name: string;
}

export function FaceEnrollSuccess({ name }: FaceEnrollSuccessProps) {
  return (
    <div className="flex flex-col items-center justify-center py-8 gap-5 select-none">
      {/* Animated circle + checkmark + particles */}
      <div className="relative flex items-center justify-center w-24 h-24">
        {ENROLL_PARTICLES.map((p, i) => {
          const rad = (p.angle * Math.PI) / 180;
          const tx = Math.round(Math.cos(rad) * p.dist);
          const ty = Math.round(Math.sin(rad) * p.dist);
          return (
            <span
              key={i}
              aria-hidden
              className="absolute top-1/2 left-1/2 w-2.5 h-2.5 rounded-full pointer-events-none"
              style={{
                backgroundColor: p.color,
                '--tx': `${tx}px`,
                '--ty': `${ty}px`,
                animation: `face-enroll-particle 1.1s cubic-bezier(0.22,1,0.36,1) ${i * 30}ms forwards`,
              } as React.CSSProperties}
            />
          );
        })}
        <svg
          viewBox="0 0 80 80"
          className="w-24 h-24 overflow-visible"
          aria-hidden
          style={{ animation: 'face-enroll-pop 0.75s cubic-bezier(0.34,1.56,0.64,1) both' }}
        >
          <circle cx="40" cy="40" r="36" fill="#0d9488" />
          <path
            d="M22 41 L33 52 L58 28"
            fill="none"
            stroke="white"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              strokeDasharray: 22,
              strokeDashoffset: 22,
              animation: 'face-enroll-check 0.55s cubic-bezier(0.16,1,0.3,1) 0.3s forwards',
            }}
          />
        </svg>
      </div>

      {/* Text */}
      <div
        className="flex flex-col items-center gap-1 text-center"
        style={{ animation: 'face-enroll-text 0.45s ease-out 0.5s both' }}
      >
        <p className="text-lg font-semibold text-teal-700">Face Enrolled!</p>
        <p className="text-sm text-muted-foreground">{name} can now log in with face recognition.</p>
      </div>
    </div>
  );
}
