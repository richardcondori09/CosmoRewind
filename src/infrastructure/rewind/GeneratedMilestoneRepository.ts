import type { IMilestoneRepository, Milestone } from '@/domain/rewind/milestone';
import { MILESTONES } from '@/data/milestones';

/**
 * Adaptador sobre los datos generados (tools/parse-milestones.ts ← rutas.txt).
 * La timeline depende del puerto IMilestoneRepository, no de este archivo.
 */
export class GeneratedMilestoneRepository implements IMilestoneRepository {
  getAll(): readonly Milestone[] {
    return MILESTONES;
  }
}
