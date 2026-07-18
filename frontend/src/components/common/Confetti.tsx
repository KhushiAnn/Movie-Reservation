const COLORS = ["#ffb3ad", "#ff5451", "#efc200", "#bcc7de", "#dae2fd"];
const PIECES = 28;

export function Confetti() {
  const pieces = Array.from({ length: PIECES }, (_, i) => {
    const left = Math.random() * 100;
    const delay = Math.random() * 0.4;
    const duration = 1.8 + Math.random() * 1.2;
    const rotation = Math.random() * 360;
    const color = COLORS[i % COLORS.length];
    const size = 6 + Math.random() * 6;

    return (
      <span
        key={i}
        className="confetti-piece"
        style={{
          left: `${left}%`,
          backgroundColor: color,
          width: size,
          height: size * 0.4,
          animationDelay: `${delay}s`,
          animationDuration: `${duration}s`,
          transform: `rotate(${rotation}deg)`,
        }}
      />
    );
  });

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden" aria-hidden="true">
      {pieces}
      <style>{`
        .confetti-piece {
          position: absolute;
          top: -10px;
          border-radius: 1px;
          opacity: 0.9;
          animation-name: confettiFall;
          animation-timing-function: ease-in;
          animation-fill-mode: forwards;
        }
        @keyframes confettiFall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(360deg); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .confetti-piece { display: none; }
        }
      `}</style>
    </div>
  );
}
