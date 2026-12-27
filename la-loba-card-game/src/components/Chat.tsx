import { useEffect, useRef } from "react";

export default function Chat({ log, className }: { log: string[]; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [log]);
  const items = [...log].reverse();

  return (
    <aside className={`flex min-h-0 flex-col rounded-2xl border border-amber-300/20 bg-black/40 p-3 ${className}`}>
      <h2 className="mb-2 font-serif text-sm font-bold text-amber-300">Jugadas</h2>
      <div ref={box} role="log" className="min-h-0 flex-1 space-y-1 overflow-y-auto text-sm">
        {items.map((l, i) => (
          <p key={i} className={i === items.length - 1 ? "rounded bg-white/10 px-2 py-1 font-bold" : "px-2 opacity-60"}>
            {l}
          </p>
        ))}
      </div>
    </aside>
  );
}
