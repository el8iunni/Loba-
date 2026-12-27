import { useState } from "react";
import wolf from "../assets/loba.jpg";
import { Suit, SUITS } from "../game/rules";
import { cn } from "../utils/cn";
import PlayingCard, { SuitIcon } from "./PlayingCard";

const BOTS = ["Rosa", "Tito", "Nacho"];
const fanCards: { rank: number; suit: Suit | null }[] = [
  { rank: 1, suit: "♠" },
  { rank: 13, suit: "♥" },
  { rank: 0, suit: null },
  { rank: 12, suit: "♣" },
  { rank: 11, suit: "♦" },
];

interface Props {
  name: string;
  setName: (v: string) => void;
  rivals: number;
  setRivals: (v: number) => void;
  onStart: () => void;
  onRules: () => void;
}

export default function Menu({ name, setName, rivals, setRivals, onStart, onRules }: Props) {
  const [setup, setSetup] = useState(false);
  const main = "w-full rounded-full px-6 py-3 font-serif text-lg font-bold tracking-wide transition hover:scale-[1.03]";
  const gold = "bg-gradient-to-b from-amber-200 to-amber-500 text-emerald-950 shadow-lg shadow-black/40";
  const ghost = "border border-amber-300/50 text-amber-100 hover:bg-amber-300/10";

  return (
    <main className="felt relative flex min-h-screen items-center justify-center overflow-hidden p-4 text-amber-50">
      {Array.from({ length: 12 }, (_, i) => (
        <span
          key={i}
          className="float absolute text-amber-200/10"
          style={{ left: `${(i * 37 + 4) % 95}%`, top: `${(i * 53 + 7) % 92}%`, animationDelay: `${-i * 0.9}s` }}
        >
          <SuitIcon suit={SUITS[i % 4]} className={i % 3 ? "h-10 w-10" : "h-20 w-20"} />
        </span>
      ))}

      <div className="relative w-full max-w-3xl rounded-3xl border-4 border-double border-amber-400/70 bg-black/45 p-6 shadow-2xl md:grid md:grid-cols-2 md:gap-8 md:p-8">
        <div className="flex flex-col items-center justify-center">
          <img
            src={wolf}
            alt="Loba aullando"
            className="h-44 w-44 rounded-full border-4 border-amber-400/80 object-cover shadow-2xl md:h-64 md:w-64"
          />
          <div className="relative mt-2 h-28 w-20">
            {fanCards.map((c, i) => (
              <div key={i} className="fan absolute inset-x-0 top-4 flex justify-center" style={{ rotate: `${(i - 2) * 16}deg`, transformOrigin: "50% 160%" }}>
                <PlayingCard card={{ id: -i, ...c }} />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-col justify-center text-center md:mt-0">
          <h1 className="bg-gradient-to-b from-amber-100 to-amber-500 bg-clip-text font-serif text-6xl font-black text-transparent">
            La Loba
          </h1>
          <div className="my-3 flex items-center justify-center gap-3 text-amber-300">
            {SUITS.map((s) => (
              <SuitIcon key={s} suit={s} className="h-4 w-4" />
            ))}
          </div>

          {!setup ? (
            <div className="mt-4 space-y-3">
              <button className={cn(main, gold)} onClick={() => setSetup(true)}>
                Nueva partida
              </button>
              <button className={cn(main, ghost)} onClick={onRules}>
                Reglas del juego
              </button>
            </div>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                onStart();
              }}
            >
              <label className="block text-left text-sm font-bold text-amber-200">
                Tu nombre
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={12}
                  placeholder="Jugador"
                  className="mt-1 w-full rounded-xl border border-amber-300/40 bg-black/40 px-4 py-2 text-base text-white"
                />
              </label>
              <fieldset>
                <legend className="mb-1 text-sm font-bold text-amber-200">Mesa</legend>
                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3].map((n) => (
                    <button
                      type="button"
                      key={n}
                      aria-pressed={rivals === n}
                      onClick={() => setRivals(n)}
                      className={cn("rounded-xl border p-2", rivals === n ? "border-amber-300 bg-amber-300/20" : "border-white/15")}
                    >
                      <span className="block font-serif text-2xl font-black">{n + 1}</span>
                      <span className="block text-xs">jugadores</span>
                      <span className="block text-[10px] opacity-60">{BOTS.slice(0, n).join(", ")}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <button type="submit" className={cn(main, gold)}>
                Repartir cartas
              </button>
              <button type="button" className={cn(main, ghost, "py-2 text-sm")} onClick={() => setSetup(false)}>
                Volver
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
