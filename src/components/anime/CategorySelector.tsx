import { cn } from '@/lib/cn';

interface Props<Id extends string> {
  options: readonly { id: Id; label: string }[];
  value: Id;
  onChange: (id: Id) => void;
  /** Nombre accesible del grupo, ej. "Categoría del torneo". */
  ariaLabel: string;
}

/** Selector segmentado de categoría reutilizable (torneo + tierlist). */
export function CategorySelector<Id extends string>({ options, value, onChange, ariaLabel }: Props<Id>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="inline-flex flex-wrap justify-center gap-1.5 rounded-full border border-white/[0.08] bg-matte-900/80 p-1.5 backdrop-blur"
    >
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.id)}
            className={cn(
              'rounded-full px-4 py-2 font-display text-sm font-semibold tracking-wide transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-turq-400/70',
              active
                ? 'bg-space-500 text-pearl-100 shadow-[0_0_18px_rgba(124,58,237,0.45)]'
                : 'text-pearl-400 hover:bg-white/[0.04] hover:text-turq-300',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
