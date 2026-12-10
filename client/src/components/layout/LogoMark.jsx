// The Community Hub mark (D-79): a roof over three neighbours joined by one line.
// The roof stands for home and trust; the line through the people is the hub that
// connects them. Two colours only: forest green (--color-forest) and white.
// The same drawing is in public/favicon.svg and docs/brand/.
const FOREST = '#0f5a3c';
const WHITE = '#ffffff';

export default function LogoMark({ size = 36, light = false, className = '' }) {
  // light = green drawing on white, for light backgrounds and print.
  const ground = light ? WHITE : FOREST;
  const ink = light ? FOREST : WHITE;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      {light ? (
        <rect x="1" y="1" width="38" height="38" rx="10.5" fill={WHITE} stroke={FOREST} strokeWidth="2" />
      ) : (
        <rect width="40" height="40" rx="11" fill={FOREST} />
      )}
      {/* roof */}
      <path d="M9 19.5 20 10.5 31 19.5" fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* the line that connects the neighbours */}
      <path d="M12.5 27.5H27.5" stroke={ink} strokeWidth="2.2" strokeOpacity="0.7" strokeLinecap="round" />
      {/* three neighbours; the middle one is the hub, with a small gap around it */}
      <circle cx="12.5" cy="27.5" r="3" fill={ink} />
      <circle cx="27.5" cy="27.5" r="3" fill={ink} />
      <circle cx="20" cy="27.5" r="4.4" fill={ground} />
      <circle cx="20" cy="27.5" r="3.6" fill={ink} />
    </svg>
  );
}
