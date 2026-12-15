// The ShinelightAI mark: a sun whose rays draw in once when the app loads.
export default function Logo({ size = 24, animate = false }) {
  const rays = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg
      className={`logo${animate ? ' logo--draw' : ''}`}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="6.2" fill="var(--gold)" />
      {rays.map((deg, i) => (
        <line
          key={deg}
          x1="16"
          y1="3"
          x2="16"
          y2={i % 2 ? 6.5 : 7.5}
          stroke="var(--gold)"
          strokeWidth="2.4"
          strokeLinecap="round"
          transform={`rotate(${deg} 16 16)`}
          style={{ '--i': i }}
        />
      ))}
    </svg>
  );
}
