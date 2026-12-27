export type Suit = "♠" | "♥" | "♦" | "♣";
export const SUITS: Suit[] = ["♠", "♥", "♦", "♣"];

/** rank: 1 (As) a 13 (K). rank 0 = comodín */
export interface Card {
  id: number;
  rank: number;
  suit: Suit | null;
}

export interface Meld {
  id: number;
  type: "pierna" | "escalera";
  /** En escaleras, ordenadas de menor a mayor */
  cards: Card[];
  /** Escaleras: valor de la primera posición (1..14, 14 = As alto) */
  start: number;
}

export type Shape = Omit<Meld, "id">;

export const isJoker = (c: Card) => c.rank === 0;
export const rankLabel = (r: number) =>
  ({ 0: "★", 1: "A", 11: "J", 12: "Q", 13: "K", 14: "A" } as Record<number, string>)[r] ?? String(r);
export const cardName = (c: Card) => (isJoker(c) ? "Comodín" : `${rankLabel(c.rank)}${c.suit}`);

export const points = (c: Card) => (isJoker(c) ? 25 : c.rank === 1 ? 11 : c.rank >= 10 ? 10 : c.rank);

export function buildDeck(): Card[] {
  const deck: Card[] = [];
  let id = 1;
  for (let d = 0; d < 2; d++) {
    for (const suit of SUITS) for (let rank = 1; rank <= 13; rank++) deck.push({ id: id++, rank, suit });
    deck.push({ id: id++, rank: 0, suit: null }, { id: id++, rank: 0, suit: null });
  }
  return deck;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Trica: 3 cartas del mismo número y de 3 palos distintos, sin comodín. */
function asPierna(cards: Card[]): Shape | null {
  if (cards.some(isJoker)) return null;
  if (cards.some((c) => c.rank !== cards[0].rank)) return null;
  if (new Set(cards.map((c) => c.suit)).size !== 3) return null;
  return { type: "pierna", cards: [...cards], start: 0 };
}

/**
 * Todas las formas válidas de ordenar estas cartas como escalera.
 * Con comodín puede haber dos (va al principio o al final).
 */
function asEscaleras(cards: Card[]): Shape[] {
  const n = cards.length;
  const jokers = cards.filter(isJoker);
  const naturals = cards.filter((c) => !isJoker(c));
  if (n < 3 || n > 13 || jokers.length > 1) return [];
  if (naturals.some((c) => c.suit !== naturals[0].suit)) return [];
  const out: Shape[] = [];
  for (let start = 1; start + n - 1 <= 14; start++) {
    const slots: (Card | null)[] = Array(n).fill(null);
    let ok = true;
    for (const c of naturals) {
      const options = c.rank === 1 ? [1, 14] : [c.rank];
      const pos = options.map((v) => v - start).find((p) => p >= 0 && p < n && !slots[p]);
      if (pos === undefined) {
        ok = false;
        break;
      }
      slots[pos] = c;
    }
    if (!ok) continue;
    out.push({ type: "escalera", start, cards: slots.map((s) => s ?? jokers[0]) });
  }
  return out;
}

/** Bajar un juego nuevo: SIEMPRE exactamente 3 cartas. */
export function newMeldOptions(cards: Card[]): Shape[] {
  if (cards.length !== 3) return [];
  const p = asPierna(cards);
  return p ? [p] : asEscaleras(cards);
}

/** Agregar (acomodar) una carta a un juego ya bajado. */
export function addOptions(meld: Meld, card: Card): Shape[] {
  if (meld.type === "pierna") {
    const ok = !isJoker(card) && card.rank === meld.cards[0].rank && meld.cards.some((c) => c.suit === card.suit);
    return ok ? [{ type: "pierna", start: 0, cards: [...meld.cards, card] }] : [];
  }
  const n = meld.cards.length;
  if (n >= 13) return [];
  const suit = meld.cards.find((c) => !isJoker(c))!.suit;
  if (isJoker(card)) {
    if (meld.cards.some(isJoker)) return [];
  } else if (card.suit !== suit) return [];

  const end = meld.start + n; // valor siguiente al último
  const before = meld.start - 1;
  const fits = (v: number) => v >= 1 && v <= 14 && (isJoker(card) || card.rank === v || (card.rank === 1 && v === 14));
  const out: Shape[] = [];
  // Comodín en una punta (sin tapar): la carta que representa puede ocupar su lugar y él se corre
  const j = meld.cards.findIndex(isJoker);
  if (!isJoker(card) && (j === 0 || j === n - 1) && fits(meld.start + j)) {
    const rest = meld.cards.filter((c) => !isJoker(c));
    const low = j === 0 ? meld.start + 1 : meld.start;
    const run = j === 0 ? [card, ...rest] : [...rest, card];
    const first = j === 0 ? low - 1 : low;
    const joker = meld.cards[j];
    if (first + run.length <= 14) out.push({ type: "escalera", start: first, cards: [...run, joker] });
    if (first > 1) out.push({ type: "escalera", start: first - 1, cards: [joker, ...run] });
  }
  if (fits(end)) out.push({ type: "escalera", start: meld.start, cards: [...meld.cards, card] });
  if (fits(before)) out.push({ type: "escalera", start: before, cards: [card, ...meld.cards] });
  return out;
}

/** Pasa a la otra punta un comodín que no está tapado. null si está encerrado o no entra. */
export function moveJoker(meld: Meld): Shape | null {
  const n = meld.cards.length;
  const j = meld.cards.findIndex(isJoker);
  if (meld.type !== "escalera" || (j !== 0 && j !== n - 1)) return null;
  const joker = meld.cards[j];
  const rest = meld.cards.filter((c) => c !== joker);
  if (j === 0) return meld.start + n <= 14 ? { type: "escalera", start: meld.start + 1, cards: [...rest, joker] } : null;
  return meld.start > 1 ? { type: "escalera", start: meld.start - 1, cards: [joker, ...rest] } : null;
}

export function acceptsAfterMove(meld: Meld, card: Card): boolean {
  const moved = moveJoker(meld);
  return !!moved && addOptions({ ...moved, id: meld.id }, card).length > 0;
}

/** Primer trío válido de la mano (que incluya mustId si se indica). Prefiere no gastar comodines. */
export function findTriple(hand: Card[], mustId?: number): Card[] | null {
  let withJoker: Card[] | null = null;
  for (let i = 0; i < hand.length; i++)
    for (let j = i + 1; j < hand.length; j++)
      for (let k = j + 1; k < hand.length; k++) {
        const t = [hand[i], hand[j], hand[k]];
        if (mustId !== undefined && !t.some((c) => c.id === mustId)) continue;
        if (!newMeldOptions(t).length) continue;
        if (!t.some(isJoker)) return t;
        withJoker ??= t;
      }
  return withJoker;
}

export function canUseCard(card: Card, hand: Card[], melds: Meld[]): boolean {
  return melds.some((m) => addOptions(m, card).length > 0 || acceptsAfterMove(m, card)) || findTriple([...hand, card], card.id) !== null;
}
