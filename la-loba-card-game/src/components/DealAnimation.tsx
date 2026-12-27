import { useEffect, useLayoutEffect, useState } from "react";
import PlayingCard from "./PlayingCard";

const STEP = 90;

interface Props {
  seats: number[];
  cardsEach: number;
  onProgress: (dealt: number) => void;
  onDone: () => void;
}

/** Cartas que vuelan desde el mazo a cada jugador, de a una por vuelta. */
export default function DealAnimation({ seats, cardsEach, onProgress, onDone }: Props) {
  const [flights, setFlights] = useState<{ x: number; y: number; dx: number; dy: number }[]>([]);
  const total = seats.length * cardsEach;

  useLayoutEffect(() => {
    const center = (sel: string) => {
      const r = document.querySelector(sel)!.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, window.innerHeight - r.top - 40) };
    };
    const from = center("[data-deck]");
    const to = seats.map((s) => center(`[data-seat="${s}"]`));
    setFlights(
      Array.from({ length: total }, (_, i) => {
        const t = to[i % to.length];
        return { x: from.x, y: from.y, dx: t.x - from.x, dy: t.y - from.y };
      }),
    );
  }, []);

  useEffect(() => {
    const started = performance.now();
    const t = setInterval(() => {
      const elapsed = performance.now() - started;
      // cada carta "llega" cuando termina su vuelo
      onProgress(Math.max(0, Math.min(total, Math.floor((elapsed - 350) / STEP) + 1)));
      if (elapsed > total * STEP + 500) {
        clearInterval(t);
        onDone();
      }
    }, 45);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden>
      {flights.map((f, i) => (
        <div
          key={i}
          className="deal-card absolute"
          style={
            {
              left: f.x - 24,
              top: f.y - 36,
              animationDelay: `${i * STEP}ms`,
              "--dx": `${f.dx}px`,
              "--dy": `${f.dy}px`,
            } as React.CSSProperties
          }
        >
          <PlayingCard />
        </div>
      ))}
    </div>
  );
}
