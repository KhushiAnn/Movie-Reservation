/**
 * Ambient background. Deliberately simple and fully static now — an
 * earlier version used drifting blurred color blobs + floating particles +
 * a film-grain overlay (mix-blend-overlay), which looked fine on the dark
 * theme but read as muddy/harsh on light (blend modes behave very
 * differently against a light backdrop, and the colored blobs were loud
 * enough to compete with movie poster art).
 *
 * This version is two large, soft, static gradient washes pinned to
 * opposite corners at very low opacity — no motion, no blend modes,
 * nothing near the content area where cards render.
 */
export function AmbientBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden="true">
      <div className="absolute -top-56 -left-56 w-[560px] h-[560px] rounded-full bg-primary-container/10 blur-[140px]" />
      <div className="absolute -bottom-56 -right-56 w-[560px] h-[560px] rounded-full bg-secondary/10 blur-[140px]" />
    </div>
  );
}
