const sections: [string, string[]][] = [
  ["Objetivo", ["Quedarte sin cartas (cortar) y ser el último que no supere los 101 puntos."]],
  ["Reparto", ["Dos mazos franceses y 4 comodines (108 cartas). 9 cartas por jugador y una boca arriba para el pozo."]],
  [
    "Tu turno",
    [
      "1. Robás del mazo, o levantás la carta de arriba del pozo (solo si la usás en ese mismo turno).",
      "2. Si querés, bajás juegos y acomodás cartas.",
      "3. Tirás una carta al pozo.",
    ],
  ],
  [
    "Juegos",
    [
      "Se bajan SIEMPRE de a 3 cartas: trica o escalera. Las demás se acomodan después, de a una.",
      "Trica (pierna): 3 cartas del mismo número y de 3 palos distintos. Sin comodín. Solo admite más cartas de esos mismos 3 palos.",
      "Escalera: 3 cartas seguidas del mismo palo. Admite un solo comodín. El As va antes del 2 o después de la K, sin dar la vuelta (K-A-2 no vale).",
      "Podés acomodar cartas en cualquier juego de la mesa, sea tuyo o de otro.",
    ],
  ],
  ["Comodín", ["En una escalera se puede mover solo si no está tapado, es decir, si está en una punta. Tocalo para pasarlo a la otra, o poné la carta que representa y se corre. Encerrado entre cartas queda fijo.", "No se puede tirar al pozo, salvo para cortar (o si en la mano solo te quedan comodines)."]],
  [
    "Puntos",
    [
      "El que corta no suma. Los demás suman sus cartas: 2 al 9 su número, 10-J-Q-K valen 10, As 11 y comodín 25.",
      "Si cortás de una (sin haber bajado nada en turnos anteriores), restás 10.",
      "Con más de 101 quedás afuera. Podés reengancharte una vez con el puntaje más alto de los que siguen, si quedan al menos dos.",
    ],
  ],
];

export default function Rules({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Reglas"
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-stone-50 p-6 text-stone-800"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-3 text-2xl font-bold">Reglas de La Loba</h2>
        {sections.map(([title, items]) => (
          <section key={title} className="mb-3">
            <h3 className="font-bold text-emerald-800">{title}</h3>
            {items.map((t) => (
              <p key={t} className="text-sm">
                {t}
              </p>
            ))}
          </section>
        ))}
        <button onClick={onClose} className="mt-2 w-full rounded-lg bg-emerald-700 py-2 font-bold text-white">
          Entendido
        </button>
      </div>
    </div>
  );
}
