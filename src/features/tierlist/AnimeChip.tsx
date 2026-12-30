import type { DragEvent } from 'react';
import type { CompetitionItem } from '@/domain/animes/competition';
import { cn } from '@/lib/cn';

interface Props {
  item: CompetitionItem;
  selected: boolean;
  compact?: boolean;
  onSelect: (itemId: string) => void;
  onDragStart: (e: DragEvent, itemId: string) => void;
}

/**
 * Card vertical de tierlist: portada retrato completa arriba (encaja con el
 * formato 2:3 de AniList) y título debajo envolviendo a varias líneas —
 * nunca truncado con "…". Sin número de temporada.
 * Clic (o Enter/Espacio) selecciona para mover; también drag-and-drop HTML5.
 */
export function AnimeChip({ item, selected, compact = false, onSelect, onDragStart }: Props) {
  return (
    <div
      role="button"
      tabIndex={0}
      draggable
      aria-pressed={selected}
      aria-label={`${item.title}. ${selected ? 'Seleccionado: elige una fila destino. ' : ''}Pulsa para ${selected ? 'deseleccionar' : 'seleccionar y mover'}.`}
      onClick={() => onSelect(item.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(item.id);
        }
      }}
      onDragStart={(e) => onDragStart(e, item.id)}
      className={cn(
        'group flex shrink-0 cursor-grab flex-col overflow-hidden rounded-xl border bg-matte-900 transition-all duration-200 select-none active:cursor-grabbing',
        compact ? 'w-16 sm:w-20' : 'w-24 sm:w-28',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-turq-400/80',
        selected
          ? '-translate-y-0.5 border-turq-400 shadow-[0_0_16px_rgba(46,196,182,0.5)]'
          : 'border-white/[0.08] hover:border-lav-300/40',
      )}
    >
      <span className="relative block aspect-[3/4] w-full bg-night-800">
        {item.imageUrl ? (
          <img src={item.imageUrl} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover object-top" />
        ) : (
          <span className="flex h-full w-full items-center justify-center font-display text-2xl font-bold text-white/20">
            {item.title.charAt(0)}
          </span>
        )}
      </span>
      <span className={cn('flex flex-col', compact ? 'px-1.5 py-1' : 'px-2 py-2')}>
        <span
          className={cn(
            'font-semibold break-words text-pearl-100',
            compact ? 'line-clamp-2 text-[10px] leading-tight' : 'text-[11px] leading-snug',
          )}
        >
          {item.title}
        </span>
        {!compact && item.subtitle && (
          <span className="mt-0.5 text-[9px] leading-tight tracking-[0.1em] break-words text-pearl-400 uppercase">
            {item.subtitle}
          </span>
        )}
      </span>
    </div>
  );
}
