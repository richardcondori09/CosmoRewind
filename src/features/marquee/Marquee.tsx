const ITEMS = [
  'Kusuriya no Hitorigoto',
  'Classroom of the Elite',
  'Black Clover',
  'Mushoku Tensei',
  'Horimiya',
  'Oshi no Ko',
  'Re:Zero',
];

/** Cinta marquee con los animes del rewind (decorativa, aria-hidden). */
export function Marquee() {
  const row = [...ITEMS, ...ITEMS];
  return (
    <div aria-hidden className="relative overflow-hidden border-y border-white/[0.05] bg-matte-950/80 py-4">
      <div className="animate-marquee flex w-max items-center gap-10 pr-10">
        {row.map((name, i) => (
          <span key={i} className="flex items-center gap-10 font-display text-sm font-medium tracking-[0.18em] text-pearl-400 uppercase">
            {name}
            <span className="text-turq-400">▸</span>
          </span>
        ))}
      </div>
    </div>
  );
}
