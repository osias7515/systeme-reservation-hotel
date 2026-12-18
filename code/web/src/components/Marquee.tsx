const WORDS = [
  'Suites',
  'Spa',
  'Table',
  'Océan',
  'Villas',
  'Jardin',
  'Sérénité',
  'Cotonou',
];

export function Marquee() {
  return (
    <div className="overflow-hidden border-y border-paper/10 bg-night py-5 text-paper">
      <div className="marquee-track flex w-max items-center gap-10 whitespace-nowrap">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex items-center gap-10" aria-hidden={copy === 1}>
            {WORDS.map((word) => (
              <span key={`${copy}-${word}`} className="flex items-center gap-10">
                <span className="font-display text-lg tracking-wide text-paper/85">
                  {word}
                </span>
                <span className="h-1 w-1 rotate-45 bg-brass" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
