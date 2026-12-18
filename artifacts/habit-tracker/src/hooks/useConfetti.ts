import confetti from "canvas-confetti";

export function useConfetti() {
  const fire = (originX = 0.5, originY = 0.6) => {
    const colors = ["#f97316", "#22c55e", "#3b82f6", "#a855f7", "#fbbf24"];
    confetti({
      particleCount: 60,
      spread: 70,
      origin: { x: originX, y: originY },
      colors,
      scalar: 0.9,
      gravity: 1.2,
      drift: 0,
      ticks: 200,
    });
  };

  const celebrate = () => {
    const duration = 1800;
    const end = Date.now() + duration;
    const colors = ["#f97316", "#fbbf24", "#22c55e"];
    (function frame() {
      confetti({ particleCount: 3, angle: 60, spread: 55, origin: { x: 0 }, colors });
      confetti({ particleCount: 3, angle: 120, spread: 55, origin: { x: 1 }, colors });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  };

  return { fire, celebrate };
}
