import { useCallback, useEffect, useMemo, useState, type DragEvent } from 'react';
import { ArrowLeft, MousePointerClick, PencilLine, Plus, RotateCcw } from 'lucide-react';
import { MAX_TIERS, type TierId } from '@/domain/animes/competition';
import { useCompetition } from '@/state/competition/CompetitionContext';
import { cn } from '@/lib/cn';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Button } from '@/components/ui/Button';
import { ExportSummaryButton } from '@/features/export/ExportSummaryButton';
import { PoolManager } from '@/features/pool/PoolManager';
import { AnimeChip } from './AnimeChip';
import { TierRow } from './TierRow';

/**
 * Tierlist interactiva sobre el catálogo estático. El acomodo vive en
 * CompetitionProvider (por categoría, compartido con el resumen exportable);
 * aquí solo queda la interacción local: selección y drag-and-drop.
 * Mover = arrastrar o clic rápido (chip → fila destino / bandeja).
 */
export function TierList() {
  const {
    tierItems: items,
    getTierAssignments,
    assignTier,
    resetTierlist: resetTierlistFor,
    tiers,
    renameTier,
    addTier,
    removeTier,
  } = useCompetition();

  // Tierlist: SOLO animes, desde su pool independiente (categoría fija 'anime').
  const [editingPool, setEditingPool] = useState(false);
  const assignments = getTierAssignments('anime');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<TierId | 'pool' | null>(null);

  const byTier = useMemo(() => {
    const map = new Map<TierId | 'pool', typeof items[number][]>();
    map.set('pool', []);
    tiers.forEach((t) => map.set(t.id, []));
    for (const item of items) {
      const tier = assignments[item.id];
      map.get(tier ?? 'pool')?.push(item);
    }
    return map;
  }, [items, assignments, tiers]);

  const assign = useCallback(
    (itemId: string, tierId: TierId | null) => {
      assignTier('anime', itemId, tierId);
      setSelectedId(null);
    },
    [assignTier],
  );

  const toggleSelect = useCallback((itemId: string) => {
    setSelectedId((prev) => (prev === itemId ? null : itemId));
  }, []);

  const handleDragStart = useCallback((e: DragEvent, itemId: string) => {
    e.dataTransfer.setData('text/plain', itemId);
    e.dataTransfer.effectAllowed = 'move';
    setSelectedId(itemId);
  }, []);

  const handleDragOver = useCallback((e: DragEvent, target: TierId | 'pool') => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDropTarget(target);
  }, []);

  const handleDrop = useCallback(
    (e: DragEvent, target: TierId | 'pool') => {
      e.preventDefault();
      setDropTarget(null);
      const itemId = e.dataTransfer.getData('text/plain') || selectedId;
      if (itemId) assign(itemId, target === 'pool' ? null : target);
    },
    [assign, selectedId],
  );

  const reset = (): void => {
    resetTierlistFor('anime');
    setSelectedId(null);
  };

  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!isDragging) return;
    const onDragOverWindow = (e: globalThis.DragEvent): void => {
      const edge = 96;
      if (e.clientY < edge) {
        window.scrollBy({ top: -18, behavior: 'auto' });
      } else if (e.clientY > window.innerHeight - edge) {
        window.scrollBy({ top: 18, behavior: 'auto' });
      }
    };
    const stopDrag = (): void => setIsDragging(false);
    window.addEventListener('dragover', onDragOverWindow);
    window.addEventListener('dragend', stopDrag);
    window.addEventListener('drop', stopDrag);
    return () => {
      window.removeEventListener('dragover', onDragOverWindow);
      window.removeEventListener('dragend', stopDrag);
      window.removeEventListener('drop', stopDrag);
    };
  }, [isDragging]);

  const renderChip = (item: (typeof items)[number], compact = false) => (
    <AnimeChip
      key={item.id}
      item={item}
      selected={selectedId === item.id}
      compact={compact}
      onSelect={toggleSelect}
      onDragStart={(e, id) => {
        setIsDragging(true);
        handleDragStart(e, id);
      }}
    />
  );

  const pool = byTier.get('pool') ?? [];

  return (
    <section id="tierlist" className="relative border-t border-white/[0.05] bg-night-900/40 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Tu ranking"
          title="Elabora tu propia tierlist"
          lead="Arrastra o haz clic para ordenar los animes a tu gusto."
        />

        <div className="mx-auto mt-12 max-w-5xl" data-reveal>
          {editingPool ? (
            <div className="rounded-3xl border border-white/[0.09] bg-night-900/80 p-5 sm:p-8">
              <div className="mb-6 flex items-center justify-between gap-4 border-b border-white/[0.06] pb-4">
                <Button variant="ghost" onClick={() => setEditingPool(false)}>
                  <ArrowLeft className="h-4 w-4" aria-hidden /> Volver a la tierlist
                </Button>
              </div>
              <PoolManager poolKind="tierlist" />
            </div>
          ) : (
            <>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <p className="flex items-center gap-2 font-mono text-[11px] tracking-[0.22em] text-pearl-400 uppercase" aria-live="polite">
                  <MousePointerClick className="h-4 w-4 shrink-0 text-turq-400" aria-hidden />
                  {selectedId
                    ? 'Ahora pulsa la fila destino'
                    : `Animes · ${pool.length} sin clasificar`}
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button variant="ghost" onClick={() => setEditingPool(true)}>
                    <PencilLine className="h-4 w-4" aria-hidden /> Edición de pool
                  </Button>
                  <Button variant="ghost" onClick={addTier} disabled={tiers.length >= MAX_TIERS}>
                    <Plus className="h-4 w-4" aria-hidden /> Añadir tier ({tiers.length}/{MAX_TIERS})
                  </Button>
                  <Button variant="ghost" onClick={reset}>
                    <RotateCcw className="h-4 w-4" aria-hidden /> Resetear tierlist
                  </Button>
                  <ExportSummaryButton variant="tierlist" />
                </div>
              </div>

          <div className="flex flex-col gap-3">
            {tiers.map((tier) => (
              <TierRow
                key={tier.id}
                tier={tier}
                count={byTier.get(tier.id)?.length ?? 0}
                isDropTarget={dropTarget === tier.id}
                hasSelection={selectedId !== null}
                canRemove={tiers.length > 1}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onRename={renameTier}
                onRemove={removeTier}
                onAssignSelected={(tierId) => {
                  if (selectedId) assign(selectedId, tierId);
                }}
              >
                {(byTier.get(tier.id) ?? []).map((item) => renderChip(item, true))}
              </TierRow>
            ))}
          </div>

          {/* Bandeja inicial: también es destino de drop y de clic rápido */}
          <div
            role="button"
            tabIndex={0}
            aria-label={`Sin clasificar, ${pool.length} elementos${selectedId ? '. Pulsa para devolver la selección aquí' : ''}`}
            onDragOver={(e) => handleDragOver(e, 'pool')}
            onDragLeave={() => setDropTarget(null)}
            onDrop={(e) => handleDrop(e, 'pool')}
            onClick={() => {
              if (selectedId) assign(selectedId, null);
            }}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && selectedId) {
                e.preventDefault();
                assign(selectedId, null);
              }
            }}
            className={cn(
              'mt-5 rounded-2xl border border-dashed border-white/[0.12] bg-matte-950/60 p-4 transition-all duration-200',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-turq-400/70',
              dropTarget === 'pool' && 'ring-2 ring-turq-400/70 ring-inset',
              selectedId && 'cursor-pointer hover:border-turq-400/40',
            )}
          >
            <p className="mb-3 font-mono text-[11px] tracking-[0.25em] text-pearl-400 uppercase">
              Sin clasificar · {pool.length}
            </p>
            <div className="flex flex-wrap gap-2.5">
              {pool.length === 0 ? (
                <span className="font-mono text-[11px] tracking-[0.18em] text-pearl-400/50 uppercase">
                  Todo clasificado ▸ GG
                </span>
              ) : (
                pool.map((item) => renderChip(item, false))
              )}
            </div>
          </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
