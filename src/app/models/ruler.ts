import { CategoryModifiers } from './ruler-traits';

export type RulerTrait =
  | 'vain'
  | 'paranoid'
  | 'ambitious'
  | 'indulgent'
  | 'shrewd';

export type TraitReveal = {
  trait: RulerTrait;
  hint: string;
  revealed: boolean;
};

export interface Ruler {
  name: string;
  trait: RulerTrait;
  reveals: TraitReveal[];
  categoryModifiers: CategoryModifiers;
}
