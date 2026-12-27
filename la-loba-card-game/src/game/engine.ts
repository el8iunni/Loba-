import { addOptions, buildDeck, Card, canUseCard, isJoker, Meld, moveJoker, newMeldOptions, points, shuffle } from "./rules";

export const LIMIT = 101;
export const HAND_SIZE = 9;

export interface Player {
  name: string;
  human: boolean;
  hand: Card[];
  score: number;
  out: boolean;
  reentered: boolean;
  hasMelded: boolean;
}

export interface RoundResult {
  winner: number;
  clean: boolean; // cortó de una: -10
  rows: { player: number; delta: number; total: number; cards: Card[] }[];
}

export interface Game {
  players: Player[];
  stock: Card[];
  pozo: Card[];
  melds: Meld[];
  nextMeldId: number;
  current: number;
  dealer: number;
  round: number;
  phase: "draw" | "play" | "roundEnd";
  /** Carta levantada del pozo que todavía hay que usar */
  mustUse: number | null;
  meldedBeforeTurn: boolean;
  result: RoundResult | null;
  log: string[];
  snapshot: Game | null;
}

export const activePlayers = (g: Game) => g.players.map((p, i) => ({ p, i })).filter((x) => !x.p.out);

function nextActive(players: Player[], from: number) {
  let i = from;
  do i = (i + 1) % players.length;
  while (players[i].out);
  return i;
}

function addLog(g: Game, msg: string): string[] {
  return [msg, ...g.log].slice(0, 60);
}

function deal(players: Player[], dealer: number, round: number): Game {
  const deck = shuffle(buildDeck());
  const dealt = players.map((p) => ({ ...p, hasMelded: false, hand: p.out ? [] : deck.splice(0, HAND_SIZE) }));
  const pozo = [deck.pop()!];
  const current = nextActive(dealt, dealer);
  return {
    players: dealt,
    stock: deck,
    pozo,
    melds: [],
    nextMeldId: 1,
    current,
    dealer,
    round,
    phase: "draw",
    mustUse: null,
    meldedBeforeTurn: false,
    result: null,
    log: [`Mano ${round}: empieza ${dealt[current].name}.`],
    snapshot: null,
  };
}

export function newGame(name: string, rivals: number): Game {
  const names = [name || "Jugador", "Rosa", "Tito", "Nacho"].slice(0, rivals + 1);
  const players: Player[] = names.map((n, i) => ({
    name: n,
    human: i === 0,
    hand: [],
    score: 0,
    out: false,
    reentered: false,
    hasMelded: false,
  }));
  return deal(players, Math.floor(Math.random() * players.length), 1);
}

export function nextRound(g: Game): Game {
  return deal(g.players, nextActive(g.players, g.dealer), g.round + 1);
}

function setPlayer(g: Game, patch: Partial<Player>): Player[] {
  return g.players.map((p, i) => (i === g.current ? { ...p, ...patch } : p));
}

/** Si el mazo está vacío, se mezcla el pozo (menos la carta de arriba). */
function refill(g: Game): Game {
  if (g.stock.length || g.pozo.length <= 1) return g;
  return {
    ...g,
    stock: shuffle(g.pozo.slice(0, -1)),
    pozo: g.pozo.slice(-1),
    log: addLog(g, "Se acabó el mazo: se mezcla el pozo."),
  };
}

function startPlay(g: Game): Game {
  const s: Game = { ...g, phase: "play", meldedBeforeTurn: g.players[g.current].hasMelded };
  return { ...s, snapshot: { ...s, snapshot: null } };
}

export function drawStock(g: Game): Game {
  if (g.phase !== "draw") return g;
  const r = refill(g);
  const p = r.players[r.current];
  const stock = [...r.stock];
  const card = stock.pop();
  return startPlay({
    ...r,
    stock,
    players: card ? setPlayer(r, { hand: [...p.hand, card] }) : r.players,
    log: addLog(r, `${p.name} robó del mazo.`),
  });
}

export function canTakePozo(g: Game): boolean {
  const top = g.pozo[g.pozo.length - 1];
  return g.phase === "draw" && !!top && canUseCard(top, g.players[g.current].hand, g.melds);
}

export function takePozo(g: Game): Game {
  if (!canTakePozo(g)) return g;
  const p = g.players[g.current];
  const card = g.pozo[g.pozo.length - 1];
  const s = startPlay({
    ...g,
    pozo: g.pozo.slice(0, -1),
    players: setPlayer(g, { hand: [...p.hand, card] }),
    mustUse: card.id,
    log: addLog(g, `${p.name} levantó del pozo.`),
  });
  // Deshacer vuelve a antes de levantar
  return { ...s, snapshot: g };
}

export function undo(g: Game): Game {
  return g.phase === "play" && g.snapshot ? { ...g.snapshot, snapshot: g.snapshot.phase === "play" ? g.snapshot : null } : g;
}

function afterPlacing(g: Game, used: Card[]): Game {
  const hand = g.players[g.current].hand.filter((c) => !used.some((u) => u.id === c.id));
  const s: Game = {
    ...g,
    players: setPlayer(g, { hand, hasMelded: true }),
    mustUse: used.some((c) => c.id === g.mustUse) ? null : g.mustUse,
  };
  return hand.length === 0 ? endRound(s) : s;
}

export function layMeld(g: Game, ids: number[], option = 0): Game {
  if (g.phase !== "play") return g;
  const p = g.players[g.current];
  const cards = p.hand.filter((c) => ids.includes(c.id));
  const shape = newMeldOptions(cards)[option];
  if (!shape) return g;
  return afterPlacing(
    {
      ...g,
      melds: [...g.melds, { ...shape, id: g.nextMeldId }],
      nextMeldId: g.nextMeldId + 1,
      log: addLog(g, `${p.name} bajó una ${shape.type === "pierna" ? "trica" : "escalera"}.`),
    },
    cards,
  );
}

export function addToMeld(g: Game, cardId: number, meldId: number, option = 0): Game {
  if (g.phase !== "play") return g;
  const p = g.players[g.current];
  const card = p.hand.find((c) => c.id === cardId);
  const meld = g.melds.find((m) => m.id === meldId);
  const shape = card && meld && addOptions(meld, card)[option];
  if (!card || !shape) return g;
  return afterPlacing(
    {
      ...g,
      melds: g.melds.map((m) => (m.id === meldId ? { ...shape, id: meldId } : m)),
      log: addLog(
        g,
        meld.type === "pierna" ? `${p.name} bajó una carta en trica.` : `${p.name} acomodó una carta en escalera.`,
      ),
    },
    [card],
  );
}

export function shiftJoker(g: Game, meldId: number): Game {
  const meld = g.melds.find((m) => m.id === meldId);
  const shape = meld && moveJoker(meld);
  if (g.phase !== "play" || !shape) return g;
  return {
    ...g,
    melds: g.melds.map((m) => (m.id === meldId ? { ...shape, id: meldId } : m)),
    log: addLog(g, `${g.players[g.current].name} movió un comodín.`),
  };
}

/** El comodín solo se puede tirar para cortar (o si no te queda otra cosa). */
export function discardError(g: Game, cardId: number): string | null {
  const hand = g.players[g.current].hand;
  const card = hand.find((c) => c.id === cardId);
  if (!card) return "Elegí una carta.";
  if (g.mustUse !== null) return "Primero tenés que usar la carta que levantaste del pozo (o deshacer).";
  if (isJoker(card) && !hand.every(isJoker)) return "El comodín no se puede tirar al pozo, salvo para cortar.";
  return null;
}

export function discard(g: Game, cardId: number): Game {
  if (g.phase !== "play" || discardError(g, cardId)) return g;
  const p = g.players[g.current];
  const card = p.hand.find((c) => c.id === cardId)!;
  const hand = p.hand.filter((c) => c.id !== cardId);
  const s: Game = {
    ...g,
    pozo: [...g.pozo, card],
    players: setPlayer(g, { hand }),
    log: addLog(g, `${p.name} tiró al pozo.`),
    snapshot: null,
  };
  if (!hand.length) return endRound(s);
  return { ...s, current: nextActive(s.players, s.current), phase: "draw" };
}

function endRound(g: Game): Game {
  const winner = g.current;
  const clean = !g.meldedBeforeTurn;
  let players = g.players.map((p, i) => {
    if (p.out) return p;
    const delta = i === winner ? (clean ? -10 : 0) : p.hand.reduce((a, c) => a + points(c), 0);
    return { ...p, score: p.score + delta };
  });
  const rows = activePlayers(g).map(({ p, i }) => ({
    player: i,
    delta: players[i].score - p.score,
    total: players[i].score,
    cards: p.hand,
  }));

  players = players.map((p) => (p.score > LIMIT ? { ...p, out: true } : p));
  // Las computadoras se reenganchan una vez, si la partida sigue
  const alive = players.filter((p) => !p.out);
  if (alive.length >= 2) {
    const top = Math.max(...alive.map((p) => p.score));
    players = players.map((p, i) =>
      p.out && !p.human && !p.reentered && g.players[i].out === false ? { ...p, out: false, reentered: true, score: top } : p,
    );
  }

  return {
    ...g,
    players,
    phase: "roundEnd",
    mustUse: null,
    snapshot: null,
    result: { winner, clean, rows },
    log: addLog(g, `¡${g.players[winner].name} cortó!`),
  };
}

export function canReenter(g: Game): boolean {
  const me = g.players[0];
  return me.out && !me.reentered && g.players.filter((p) => !p.out).length >= 2;
}

export function reenter(g: Game): Game {
  if (!canReenter(g)) return g;
  const top = Math.max(...g.players.filter((p) => !p.out).map((p) => p.score));
  return { ...g, players: g.players.map((p, i) => (i === 0 ? { ...p, out: false, reentered: true, score: top } : p)) };
}
