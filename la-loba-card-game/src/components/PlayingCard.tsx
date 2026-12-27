import { Card, cardName, isJoker, rankLabel, Suit } from "../game/rules";
import { cn } from "../utils/cn";

const PATHS: Record<Suit, string> = {
  "♠": "M50 4C50 4 8 38 8 62c0 14 10 23 22 23 7 0 12-3 16-8-1 9-5 15-12 19h32c-7-4-11-10-12-19 4 5 9 8 16 8 12 0 22-9 22-23C92 38 50 4 50 4Z",
  "♥": "M50 92C22 70 5 52 5 32 5 18 16 8 29 8c10 0 17 5 21 13C54 13 61 8 71 8c13 0 24 10 24 24 0 20-17 38-45 60Z",
  "♦": "M50 3 90 50 50 97 10 50Z",
  "♣": "M50 5a21 21 0 0 0-17 33C31 37 28 36 25 36a21 21 0 1 0 0 42c9 0 16-4 21-11-1 14-5 23-13 29h34c-8-6-12-15-13-29 5 7 12 11 21 11a21 21 0 1 0 0-42c-3 0-6 1-8 2A21 21 0 0 0 50 5Z",
};

export function SuitIcon({ suit, className }: { suit: Suit; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="currentColor" aria-hidden>
      <path d={PATHS[suit]} />
    </svg>
  );
}

export type CardSize = "sm" | "md" | "lg";

const sizes: Record<CardSize, { box: string; rank: string; pip: string; center: string }> = {
  sm: { box: "w-8 h-12 rounded", rank: "text-xs", pip: "w-2.5 h-2.5", center: "w-4 h-4" },
  md: { box: "w-12 h-[4.5rem] rounded-md", rank: "text-base", pip: "w-3.5 h-3.5", center: "w-6 h-6" },
  lg: {
    box: "w-14 h-20 sm:w-[4.75rem] sm:h-28 rounded-lg",
    rank: "text-lg sm:text-2xl",
    pip: "w-3.5 h-3.5 sm:w-5 sm:h-5",
    center: "w-7 h-7 sm:w-11 sm:h-11",
  },
};

interface Props {
  card?: Card;
  size?: CardSize;
  selected?: boolean;
  className?: string;
}

export default function PlayingCard({ card, size = "md", selected, className }: Props) {
  const s = sizes[size];
  const base = cn("relative shrink-0 select-none shadow-md shadow-black/40", s.box, className);
  if (!card) {
    return (
      <div
        className={cn(base, "border-2 border-amber-100 bg-[repeating-linear-gradient(45deg,#7f1d1d_0_4px,#991b1b_4px_8px)]")}
      />
    );
  }
  const red = card.suit === "♥" || card.suit === "♦";
  const face = card.rank >= 11;
  return (
    <div
      role="img"
      aria-label={cardName(card)}
      className={cn(
        base,
        "border border-stone-400 bg-white font-serif font-black leading-none transition-transform",
        isJoker(card) ? "text-purple-700" : red ? "text-red-600" : "text-stone-950",
        selected && "-translate-y-4 ring-4 ring-amber-400",
      )}
    >
      <span className="absolute left-0.5 top-0.5 flex flex-col items-center sm:left-1">
        <span className={s.rank}>{rankLabel(card.rank)}</span>
        {card.suit && <SuitIcon suit={card.suit} className={s.pip} />}
      </span>
      <span className="absolute bottom-1 right-1 flex flex-col items-center">
        {isJoker(card) ? (
          <svg viewBox="0 0 100 100" className={s.center} fill="currentColor" aria-hidden>
            <path d="M22 74C20 52 14 44 4 42c14-12 30-6 36 10 0-20 2-30 10-42 8 12 10 22 10 42 6-16 22-22 36-10-10 2-16 10-18 32Z" />
            <path d="M20 78h60v14H20z" />
            <circle cx="6" cy="44" r="7" />
            <circle cx="50" cy="10" r="7" />
            <circle cx="94" cy="44" r="7" />
          </svg>
        ) : (
          <>
            {face && size !== "sm" && (
              <svg viewBox="0 0 24 14" className={cn(s.pip, "text-amber-500")} fill="currentColor" aria-hidden>
                <path d="M1 2l6 5 5-7 5 7 6-5-2 12H3Z" />
              </svg>
            )}
            <SuitIcon suit={card.suit!} className={s.center} />
          </>
        )}
      </span>
    </div>
  );
}
