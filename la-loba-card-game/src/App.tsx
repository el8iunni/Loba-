import { PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from "react";
import Chat from "./components/Chat";
import DealAnimation from "./components/DealAnimation";
import Menu from "./components/Menu";
import PlayingCard from "./components/PlayingCard";
import Rules from "./components/Rules";
import { aiStep } from "./game/ai";
import * as E from "./game/engine";
import { addOptions, Card, cardName, isJoker, Meld, newMeldOptions, rankLabel, Shape, SUITS } from "./game/rules";
import { cn } from "./utils/cn";

const btn = "rounded-full px-4 py-2 text-sm font-bold shadow transition active:scale-95";

interface Choice {
  options: Shape[];
  apply: (i: number) => void;
}

const describe = (s: Shape) =>
  s.cards.map((c, i) => (isJoker(c) ? `🃏(${rankLabel(s.start + i)})` : cardName(c))).join("  ");

export default function App() {
  const [game, setGame] = useState<E.Game | null>(null);
  const [name, setName] = useState("");
  const [rivals, setRivals] = useState(2);
  const [showRules, setShowRules] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [order, setOrder] = useState<number[]>([]);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [dealt, setDealt] = useState<number | null>(null);
  const [shaking, setShaking] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: number; x: number; y: number } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const dropRef = useRef<(id: number, x: number, y: number) => void>(() => {});

  const dealing = dealt !== null;
  const aiTurn = !!game && !dealing && game.phase !== "roundEnd" && !game.players[game.current].human;

  useEffect(() => {
    if (!aiTurn) return;
    const t = setTimeout(() => setGame((g) => g && aiStep(g)), 900);
    return () => clearTimeout(t);
  }, [game, aiTurn]);

  // Mantiene el orden que el jugador le dio a su mano; lo nuevo va al final
  const myHand = game?.players[0].hand;
  useEffect(() => {
    if (!myHand) return;
    setOrder((prev) => [
      ...prev.filter((id) => myHand.some((c) => c.id === id)),
      ...myHand.filter((c) => !prev.includes(c.id)).map((c) => c.id),
    ]);
  }, [myHand]);

  useEffect(() => {
    if (!shaking) return;
    const t = setTimeout(() => setShaking(null), 350);
    return () => clearTimeout(t);
  }, [shaking]);

  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => setLeaving(false), 2500);
    return () => clearTimeout(t);
  }, [leaving]);

  const begin = (next: E.Game) => {
    setSelected([]);
    setOrder([]);
    setChoice(null);
    setDealt(0);
    setGame(next);
    window.scrollTo(0, 0);
  };

  if (!game) {
    return (
      <>
        <Menu
          name={name}
          setName={setName}
          rivals={rivals}
          setRivals={setRivals}
          onStart={() => begin(E.newGame(name.trim(), rivals))}
          onRules={() => setShowRules(true)}
        />
        {showRules && <Rules onClose={() => setShowRules(false)} />}
      </>
    );
  }

  const me = game.players[0];
  const myTurn = !dealing && game.current === 0 && game.phase !== "roundEnd";
  const playing = myTurn && game.phase === "play";
  const top = game.pozo[game.pozo.length - 1];

  // Orden de reparto: empieza el que tiene la mano
  const seats = game.players
    .map((_, i) => (game.current + i) % game.players.length)
    .filter((i) => !game.players[i].out);
  const visible = (i: number, cards: Card[]) => {
    if (dealt === null) return cards;
    const k = seats.indexOf(i);
    return cards.slice(0, Math.max(0, Math.floor((dealt - k + seats.length - 1) / seats.length)));
  };

  const ids = [
    ...order.filter((id) => me.hand.some((c) => c.id === id)),
    ...me.hand.filter((c) => !order.includes(c.id)).map((c) => c.id),
  ];
  const hand = visible(0, ids.map((id) => me.hand.find((c) => c.id === id)!));

  const update = (next: E.Game) => {
    setSelected([]);
    setGame(next);
  };

  const pick = (options: Shape[], apply: (i: number) => void, rejected: string) => {
    if (options.length > 1) setChoice({ options, apply });
    else if (options.length === 1) apply(0);
    else setShaking(rejected);
  };

  const toggle = (id: number) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const lay = (cardIds: number[]) => {
    if (!playing) return setShaking("actions");
    const cards = me.hand.filter((c) => cardIds.includes(c.id));
    pick(newMeldOptions(cards), (i) => update(E.layMeld(game, cardIds, i)), "actions");
  };

  const attach = (cardId: number, meld: Meld) => {
    const card = me.hand.find((c) => c.id === cardId);
    if (!playing || !card) return setShaking(`meld:${meld.id}`);
    pick(addOptions(meld, card), (i) => update(E.addToMeld(game, cardId, meld.id, i)), `meld:${meld.id}`);
  };

  const throwCard = (cardId: number) => {
    if (!playing || E.discardError(game, cardId)) return setShaking("pozo");
    update(E.discard(game, cardId));
  };

  const clickPozo = () => {
    if (playing && selected.length === 1) return throwCard(selected[0]);
    if (myTurn && E.canTakePozo(game)) return update(E.takePozo(game));
    setShaking("pozo");
  };

  const sortHand = (by: "palo" | "numero") => {
    const suit = (c: Card) => (isJoker(c) ? 9 : SUITS.indexOf(c.suit!));
    const rank = (c: Card) => (isJoker(c) ? 99 : c.rank);
    setOrder(
      [...me.hand]
        .sort((a, b) =>
          by === "palo" ? suit(a) - suit(b) || rank(a) - rank(b) : rank(a) - rank(b) || suit(a) - suit(b),
        )
        .map((c) => c.id),
    );
  };

  dropRef.current = (id, x, y) => {
    const el = document.elementFromPoint(x, y);
    const zone = el?.closest<HTMLElement>("[data-drop]")?.dataset.drop;
    if (!zone) return;
    if (zone === "hand") {
      const over = el!.closest<HTMLElement>("[data-card]");
      const target = over ? Number(over.dataset.card) : null;
      if (target === id) return;
      const next = ids.filter((i) => i !== id);
      if (target === null) next.push(id);
      else {
        const r = over!.getBoundingClientRect();
        next.splice(next.indexOf(target) + (x > r.left + r.width / 2 ? 1 : 0), 0, id);
      }
      setOrder(next);
    } else if (zone === "pozo") throwCard(id);
    else if (zone === "table") {
      if (selected.length === 3 && selected.includes(id)) lay(selected);
      else setShaking("actions");
    } else {
      const meld = game.melds.find((m) => `meld:${m.id}` === zone);
      if (meld) attach(id, meld);
    }
  };

  const startDrag = (e: ReactPointerEvent, id: number) => {
    if (e.button !== 0 || dealing) return;
    e.preventDefault();
    const { clientX: x0, clientY: y0, pointerId } = e;
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      moved ||= Math.hypot(ev.clientX - x0, ev.clientY - y0) > 7;
      if (moved) setDrag({ id, x: ev.clientX, y: ev.clientY });
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      setDrag(null);
      if (ev.type === "pointercancel") return;
      if (moved) dropRef.current(id, ev.clientX, ev.clientY);
      else toggle(id);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const alive = game.players.filter((p) => !p.out);
  const reenter = E.canReenter(game);
  const gameOver = game.phase === "roundEnd" && (alive.length <= 1 || (me.out && !reenter));
  const champion = [...alive].sort((a, b) => a.score - b.score)[0];
  const tricaExtras = game.melds.filter((m) => m.type === "pierna").flatMap((m) => m.cards.slice(3));
  const dragged = drag && me.hand.find((c) => c.id === drag.id);

  return (
    <main className="felt grid h-auto min-h-screen grid-cols-1 grid-rows-[auto_auto_1fr] gap-3 p-3 text-white lg:h-screen lg:grid-cols-[minmax(0,1fr)_18rem] lg:grid-rows-[auto_minmax(0,1fr)]">
      <header className="flex items-center justify-between lg:col-span-2">
        <h1 className="font-serif text-xl font-black text-amber-300">
          La Loba <span className="text-sm font-normal text-white/60">· Mano {game.round}</span>
        </h1>
        <div className="flex gap-2">
          <button onClick={() => setShowRules(true)} className={cn(btn, "bg-white/15")}>
            Reglas
          </button>
          <button
            onClick={() => {
              if (!leaving) return setLeaving(true);
              setLeaving(false);
              setDealt(null);
              setGame(null);
            }}
            className={cn(btn, leaving ? "bg-red-600" : "bg-white/15")}
          >
            {leaving ? "¿Abandonar?" : "Menú"}
          </button>
        </div>
      </header>

      <Chat log={game.log} className="h-28 lg:order-last lg:h-full" />

      <div className="flex min-w-0 flex-col gap-3 lg:overflow-y-auto">
        <section className="flex flex-wrap justify-center gap-3">
          {game.players.map(
            (p, i) =>
              !p.human && (
                <div
                  key={i}
                  data-seat={i}
                  className={cn(
                    "min-w-36 rounded-xl bg-black/30 px-3 py-2 text-center",
                    !dealing && game.current === i && "ring-2 ring-amber-300",
                    p.out && "opacity-40",
                  )}
                >
                  <p className="text-sm font-bold">
                    {p.name} · {p.score} pts
                  </p>
                  <div className="mt-1 flex h-12 justify-center -space-x-5">
                    {visible(i, p.hand).map((c) => (
                      <PlayingCard key={c.id} size="sm" />
                    ))}
                  </div>
                </div>
              ),
          )}
        </section>

        {/* Mesa: solo cartas */}
        <section
          data-drop="table"
          className={cn(
            "relative flex min-h-80 flex-1 flex-col items-center gap-4 rounded-[2rem] border-4 border-amber-900/70 bg-black/10 p-4 shadow-[inset_0_0_60px_rgba(0,0,0,0.45)]",
            tricaExtras.length > 0 && "pb-24",
          )}
        >
          <div className="flex justify-center gap-6">
            <button
              data-deck
              onClick={() => (myTurn && game.phase === "draw" ? update(E.drawStock(game)) : setShaking("deck"))}
              aria-label="Mazo"
              className={cn("relative", shaking === "deck" && "shake")}
            >
              <div className="absolute left-1 top-1">
                <PlayingCard size="lg" />
              </div>
              <PlayingCard size="lg" />
            </button>
            <button data-drop="pozo" onClick={clickPozo} aria-label="Pozo" className={cn(shaking === "pozo" && "shake")}>
              {top && !dealing ? (
                <PlayingCard size="lg" card={top} />
              ) : (
                <div className="h-20 w-14 rounded-lg border-2 border-dashed border-white/30 sm:h-28 sm:w-[4.75rem]" />
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-start justify-center gap-4">
            {game.melds.map((m) => (
              <div
                key={m.id}
                data-drop={`meld:${m.id}`}
                role="group"
                tabIndex={0}
                aria-label={`${m.type === "pierna" ? "Trica" : "Escalera"}: ${describe(m)}`}
                onClick={() => selected.length === 1 && attach(selected[0], m)}
                onKeyDown={(e) => e.key === "Enter" && selected.length === 1 && attach(selected[0], m)}
                className={cn("flex rounded-lg p-1 -space-x-4", shaking === `meld:${m.id}` && "shake")}
              >
                {(m.type === "pierna" ? m.cards.slice(0, 3) : m.cards).map((c) =>
                  isJoker(c) ? (
                    <button
                      key={c.id}
                      aria-label="Comodín"
                      className="relative"
                      onClick={(e) => {
                        if (selected.length) return;
                        e.stopPropagation();
                        const next = playing ? E.shiftJoker(game, m.id) : game;
                        if (next === game) setShaking(`meld:${m.id}`);
                        else update(next);
                      }}
                    >
                      <PlayingCard card={c} />
                    </button>
                  ) : (
                    <PlayingCard key={c.id} card={c} />
                  ),
                )}
              </div>
            ))}
          </div>

          {tricaExtras.length > 0 && (
            <div className="absolute bottom-3 right-4 flex max-w-[80%] flex-wrap justify-end gap-0.5" aria-label="Cartas bajadas en tricas">
              {tricaExtras.map((c) => (
                <PlayingCard key={c.id} card={c} size="sm" />
              ))}
            </div>
          )}
        </section>

        <section
          data-seat={0}
          data-drop="hand"
          className={cn("rounded-2xl bg-black/35 p-3", myTurn && "ring-2 ring-amber-300")}
        >
          <p className="text-center text-sm font-bold">
            {me.name} · {me.score} pts
          </p>
          <div className="flex min-h-24 flex-wrap justify-center gap-1 pt-4 sm:min-h-32">
            {hand.map((c) => (
              <button
                key={c.id}
                data-card={c.id}
                onPointerDown={(e) => startDrag(e, c.id)}
                onClick={(e) => e.detail === 0 && toggle(c.id)}
                aria-pressed={selected.includes(c.id)}
                className={cn("cursor-grab touch-none", drag?.id === c.id && "opacity-30")}
              >
                <PlayingCard card={c} size="lg" selected={selected.includes(c.id)} />
              </button>
            ))}
          </div>
          <div className={cn("mt-3 flex flex-wrap justify-center gap-2", shaking === "actions" && "shake")}>
            <button onClick={() => lay(selected)} className={cn(btn, "bg-amber-400 text-stone-900")}>
              Bajar juego
            </button>
            <button
              onClick={() => (selected.length === 1 ? throwCard(selected[0]) : setShaking("actions"))}
              className={cn(btn, "bg-red-700")}
            >
              Tirar al pozo
            </button>
            <button
              onClick={() => (playing && game.snapshot ? update(E.undo(game)) : setShaking("actions"))}
              className={cn(btn, "bg-white/20")}
            >
              Deshacer
            </button>
            <button onClick={() => sortHand("palo")} className={cn(btn, "bg-white/20")}>
              Ordenar por palo
            </button>
            <button onClick={() => sortHand("numero")} className={cn(btn, "bg-white/20")}>
              Ordenar por número
            </button>
          </div>
        </section>
      </div>

      {dragged && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rotate-6"
          style={{ left: drag!.x, top: drag!.y }}
        >
          <PlayingCard card={dragged} size="lg" />
        </div>
      )}

      {dealing && (
        <DealAnimation
          key={game.round}
          seats={seats}
          cardsEach={E.HAND_SIZE}
          onProgress={setDealt}
          onDone={() => setDealt(null)}
        />
      )}

      {choice && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <div role="dialog" aria-label="Comodín" className="w-full max-w-xs rounded-2xl bg-stone-50 p-5 text-center text-stone-900">
            {choice.options.map((o, i) => (
              <button
                key={i}
                onClick={() => {
                  choice.apply(i);
                  setChoice(null);
                }}
                className={cn(btn, "mb-2 w-full whitespace-pre-wrap bg-emerald-800 text-white")}
              >
                {describe(o)}
              </button>
            ))}
            <button onClick={() => setChoice(null)} className="text-sm underline">
              Cancelar
            </button>
          </div>
        </div>
      )}

      {game.phase === "roundEnd" && game.result && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
          <div role="dialog" className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-stone-50 p-5 text-stone-900">
            <h2 className="text-center font-serif text-2xl font-black">
              {gameOver ? `🏆 ${champion.name} ganó la partida` : `¡${game.players[game.result.winner].name} cortó!`}
            </h2>
            {game.result.clean && (
              <p className="text-center text-sm font-bold text-emerald-700">
                {game.players[game.result.winner].name} cortó de una: -10
              </p>
            )}
            {game.result.rows.map((r) => {
              const p = game.players[r.player];
              return (
                <div key={r.player} className="mt-3 border-t pt-2">
                  <p className="flex justify-between text-sm font-bold">
                    <span>
                      {p.name}
                      {p.out && " (afuera)"}
                      {p.reentered && !p.out && " (reenganchado)"}
                    </span>
                    <span>
                      {r.delta > 0 ? "+" : ""}
                      {r.delta} → {p.score}
                    </span>
                  </p>
                  {r.player !== game.result!.winner && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {r.cards.map((c) => (
                        <PlayingCard key={c.id} card={c} size="sm" />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {reenter && (
              <button onClick={() => setGame(E.reenter(game))} className={cn(btn, "mt-4 w-full bg-sky-600 text-white")}>
                Reengancharme
              </button>
            )}
            <button
              onClick={() => (gameOver || me.out ? setGame(null) : begin(E.nextRound(game)))}
              className={cn(btn, "mt-3 w-full bg-amber-400")}
            >
              {gameOver ? "Volver al menú" : me.out ? "Abandonar" : "Siguiente mano"}
            </button>
          </div>
        </div>
      )}
      {showRules && <Rules onClose={() => setShowRules(false)} />}
    </main>
  );
}
