import { cn } from '@/lib/cn';

interface Props {
  eyebrow: string;
  title: string;
  lead?: string;
  align?: 'left' | 'center';
}

/** Cabecera reutilizable de sección (SRP: solo presentación). */
export function SectionHeading({ eyebrow, title, lead, align = 'center' }: Props) {
  const centered = align === 'center';
  return (
    <div className={cn('max-w-2xl', centered && 'mx-auto text-center')} data-reveal>
      <p className="font-mono text-[11px] tracking-[0.35em] uppercase text-turq-300">
        {eyebrow}
      </p>
      <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-pearl-100 sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      {lead && <p className="mt-4 text-base leading-relaxed text-pearl-400">{lead}</p>}
    </div>
  );
}
