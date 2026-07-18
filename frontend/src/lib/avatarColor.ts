// Hex colors (not Tailwind classes) since these need to be usable as raw
// values for SVG/inline-style presence dots on the seat map, not just
// className strings.
const AVATAR_HEX_COLORS = ["#ffb3ad", "#efc200", "#bcc7de", "#ffb4ab", "#71b280", "#26d0ce"];

export function colorForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash << 5) - hash + name.charCodeAt(i);
  return AVATAR_HEX_COLORS[Math.abs(hash) % AVATAR_HEX_COLORS.length];
}

export function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
