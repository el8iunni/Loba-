import { addToMeld, canTakePozo, discard, discardError, drawStock, Game, layMeld, shiftJoker, takePozo } from "./engine";
import { acceptsAfterMove, addOptions, Card, findTriple, isJoker, points } from "./rules";

/** Cuánto "sirve" quedarse con una carta: pares y vecinas del mismo palo. */
function usefulness(c: Card, hand: Card[]) {
  let v = 0;
  for (const o of hand) {
    if (o.id === c.id || isJoker(o)) continue;
    if (o.rank === c.rank && o.suit !== c.suit) v += 3;
    if (o.suit === c.suit) {
      const a = Math.abs(o.rank - c.rank);
      const d = Math.min(a, c.rank === 1 ? 14 - o.rank : a, o.rank === 1 ? 14 - c.rank : a);
      if (d === 1) v += 3;
      else if (d === 2) v += 2;
    }
  }
  return v;
}

/** Hace UNA acción de la computadora, así se ve jugar paso a paso. */
export function aiStep(g: Game): Game {
  if (g.phase === "draw") {
    if (canTakePozo(g)) return takePozo(g);
    return drawStock(g);
  }
  const hand = g.players[g.current].hand;
  const must = g.mustUse ?? undefined;

  // 1) usar primero la carta del pozo
  if (must !== undefined) {
    const card = hand.find((c) => c.id === must)!;
    const meld = g.melds.find((m) => addOptions(m, card).length);
    if (meld) return addToMeld(g, must, meld.id);
    const t = findTriple(hand, must);
    if (t) return layMeld(g, t.map((c) => c.id));
    const movable = g.melds.find((m) => acceptsAfterMove(m, card));
    if (movable) return shiftJoker(g, movable.id);
  }
  // 2) bajar juegos
  const triple = findTriple(hand);
  if (triple) return layMeld(g, triple.map((c) => c.id));
  // 3) acomodar
  for (const c of hand) {
    const meld = g.melds.find((m) => addOptions(m, c).length);
    if (meld) return addToMeld(g, c.id, meld.id);
  }
  // 4) tirar la menos útil (con un poco de azar)
  const options = hand.filter((c) => !discardError(g, c.id));
  const score = new Map(options.map((c) => [c.id, points(c) * 0.25 - usefulness(c, hand) + Math.random() * 1.5]));
  const worst = options.sort((a, b) => score.get(b.id)! - score.get(a.id)!)[0];
  return discard(g, worst.id);
}
