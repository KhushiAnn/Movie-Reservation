// Curated gradient pairs so generated posters always look intentional,
// never like a random/ugly color clash. Picked deterministically per
// movie title so the same movie always gets the same look.
const PALETTES: [string, string][] = [
  ["#3a1c71", "#d76d77"], // violet -> rose
  ["#0f2027", "#2c5364"], // deep teal
  ["#1a2980", "#26d0ce"], // indigo -> cyan
  ["#6a0572", "#ab236f"], // magenta
  ["#232526", "#414345"], // graphite
  ["#0f0c29", "#302b63"], // midnight indigo
  ["#8e0e00", "#1f1c18"], // ember
  ["#134e5e", "#71b280"], // forest teal
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function wrapTitle(title: string): string[] {
  const words = title.split(" ");
  if (words.length <= 2) return [title.toUpperCase()];

  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(" ").toUpperCase(), words.slice(mid).join(" ").toUpperCase()];
}

interface GeneratedPosterProps {
  title: string;
  genre?: string | null;
  className?: string;
}

export function GeneratedPoster({ title, genre, className = "" }: GeneratedPosterProps) {
  const hash = hashString(title);
  const [colorA, colorB] = PALETTES[hash % PALETTES.length];
  const gradientId = `poster-grad-${hash}`;
  const lines = wrapTitle(title);

  return (
    <svg viewBox="0 0 400 600" className={className} role="img" aria-label={`${title} poster art`}>
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={colorA} />
          <stop offset="100%" stopColor={colorB} />
        </linearGradient>
        <radialGradient id={`${gradientId}-glow`} cx="50%" cy="30%" r="60%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="vignette" cx="50%" cy="50%" r="75%">
          <stop offset="60%" stopColor="black" stopOpacity="0" />
          <stop offset="100%" stopColor="black" stopOpacity="0.55" />
        </radialGradient>
      </defs>

      <rect width="400" height="600" fill={`url(#${gradientId})`} />
      <rect width="400" height="600" fill={`url(#${gradientId}-glow)`} />

      {/* Diagonal light streaks for a cinematic "spotlight" feel */}
      <g opacity="0.12" stroke="#ffffff" strokeWidth="40">
        <line x1="-50" y1="650" x2="250" y2="-50" />
        <line x1="50" y1="650" x2="350" y2="-50" />
      </g>

      {/* Vignette */}
      <rect width="400" height="600" fill="black" opacity="0.15" />
      <rect width="400" height="600" fill="url(#vignette)" />

      {genre && (
        <g>
          <rect x="20" y="24" width={genre.length * 8 + 24} height="26" rx="13" fill="rgba(0,0,0,0.35)" />
          <text
            x={20 + (genre.length * 8 + 24) / 2}
            y="42"
            textAnchor="middle"
            fill="#f3eee3"
            fontSize="12"
            fontFamily="Inter, sans-serif"
            fontWeight="600"
            letterSpacing="1.5"
          >
            {genre.toUpperCase()}
          </text>
        </g>
      )}

      <g transform="translate(200, 470)" textAnchor="middle">
        {lines.map((line, i) => (
          <text key={i} y={i * 46} fontFamily="'Bebas Neue', sans-serif" fontSize="42" fill="#f3eee3" letterSpacing="2">
            {line}
          </text>
        ))}
      </g>

      <line x1="60" y1="510" x2="340" y2="510" stroke="#f3eee3" strokeOpacity="0.4" strokeWidth="1" />
      <text x="200" y="535" textAnchor="middle" fill="#f3eee3" fillOpacity="0.7" fontSize="11" fontFamily="Inter, sans-serif" letterSpacing="3">
        NOW IN THEATERS
      </text>
    </svg>
  );
}
