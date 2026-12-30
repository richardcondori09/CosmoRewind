import { useState, type DragEvent, type ReactNode } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import type { TierDefinition, TierId } from '@/domain/animes/competition';
import { cn } from '@/lib/cn';

export type { TierId };
export type { TierDefinition };

interface Props {
  tier: TierDefinition;
  count: number;
  isDropTarget: boolean;
  /** Hay un chip seleccionado esperando destino (modo clic rápido). */
  hasSelection: boolean;
  canRemove: boolean;
  onDragOver: (e: DragEvent, tierId: TierId) => void;
  onDrop: (e: DragEvent, tierId: TierId) => void;
  onAssignSelected: (tierId: TierId) => void;
  onRename: (tierId: TierId, label: string) => void;
  onRemove: (tierId: TierId) => void;
  children: ReactNode;
}

/** Fila de tier: destino de drop/clic rápido, con renombre y borrado inline. */
export function TierRow({
  tier,
  count,
  isDropTarget,
  hasSelection,
  canRemove,
  onDragOver,
  onDrop,
  onAssignSelected,
  onRename,
  onRemove,
  children,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(tier.label);

  const stop = (e: { stopPropagation(): void }): void => e.stopPropagation();

  const commitRename = (): void => {
    onRename(tier.id, draft);
    setEditing(false);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Fila ${tier.label}, ${count} elementos${hasSelection ? '. Pulsa para mover la selección aquí' : ''}`}
      onDragOver={(e) => onDragOver(e, tier.id)}
      onDrop={(e) => onDrop(e, tier.id)}
      onClick={() => onAssignSelected(tier.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onAssignSelected(tier.id);
        }
      }}
      className={cn(
        'flex min-h-24 items-stretch gap-3 rounded-2xl border p-2.5 transition-all duration-200 sm:gap-4 sm:p-3',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-turq-400/70',
        tier.rowClass,
        isDropTarget && 'ring-2 ring-turq-400/70 ring-inset',
        hasSelection && 'cursor-pointer hover:ring-1 hover:ring-turq-400/50',
      )}
    >
      <div className="flex w-[4.25rem] shrink-0 flex-col items-center justify-center gap-1 text-center sm:w-28">
        {editing ? (
          <form
            onClick={stop}
            onSubmit={(e) => {
              e.preventDefault();
              commitRename();
            }}
            className="flex w-full flex-col items-center gap-1.5"
          >
            <label className="sr-only" htmlFor={`tier-label-${tier.id}`}>
              Nuevo nombre para {tier.label}
            </label>
            <input
              id={`tier-label-${tier.id}`}
              value={draft}
              autoFocus
              maxLength={24}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitRename}
              className="w-full min-w-0 rounded-md border border-turq-400/60 bg-night-950 px-2 py-1 text-center font-display text-sm font-bold text-pearl-100 uppercase focus:outline-none"
            />
          </form>
        ) : (
          <>
            <span className={cn('font-display text-sm font-bold tracking-wider break-words sm:text-lg', tier.labelClass)}>
              {tier.label}
            </span>
            <span className="flex items-center gap-1">
              <button
                type="button"
                aria-label={`Renombrar tier ${tier.label}`}
                onClick={(e) => {
                  stop(e);
                  setDraft(tier.label);
                  setEditing(true);
                }}
                className="rounded p-1 text-pearl-400 transition-colors hover:text-turq-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-turq-400/70"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden />
              </button>
              {canRemove && (
                <button
                  type="button"
                  aria-label={`Eliminar tier ${tier.label} (sus ítems vuelven a Sin clasificar)`}
                  onClick={(e) => {
                    stop(e);
                    onRemove(tier.id);
                  }}
                  className="rounded p-1 text-pearl-400 transition-colors hover:text-turq-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-turq-400/70"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </button>
              )}
            </span>
          </>
        )}
        <span className="font-mono text-[10px] tracking-[0.2em] text-pearl-400/70 uppercase">
          {count} {count === 1 ? 'item' : 'items'}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap content-start gap-2.5">
        {count === 0 ? (
          <span className="flex h-16 items-center font-mono text-[11px] tracking-[0.18em] text-pearl-400/50 uppercase">
            Arrastra o haz clic aquí
          </span>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
