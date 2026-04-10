import { ActionCategory } from './action';
import { RulerTrait } from './ruler';

export type CategoryModifiers = {
  [key in ActionCategory]: {
    riskModifier: number;
    rewardModifier: number;
  };
};

export interface RulerTraitConfig {
  categoryModifiers: CategoryModifiers;
  reveals: { hint: string }[];
}

export const RULER_TRAIT_CONFIGS: Record<RulerTrait, RulerTraitConfig> = {
  paranoid: {
    categoryModifiers: {
      counsel:  { riskModifier: 1.0, rewardModifier: 0.9 },
      maneuver: { riskModifier: 1.3, rewardModifier: 0.9 },
      scheme:   { riskModifier: 1.8, rewardModifier: 0.8 }
    },
    reveals: [
      { hint: '{RulerTitle} startles easily at unexpected counsel.' },
      { hint: '{Pronoun} keeps a personal guard outside {possessive} study at all hours.' },
      { hint: '{rulerName} trusts no one who rises too quickly in {possessive} favor.' },
      { hint: '{Possessive} paranoia makes {object} predictable — {pronoun} suspects everyone equally.' }
    ]
  },
  vain: {
    categoryModifiers: {
      counsel:  { riskModifier: 0.7, rewardModifier: 1.4 },
      maneuver: { riskModifier: 0.9, rewardModifier: 1.2 },
      scheme:   { riskModifier: 1.1, rewardModifier: 1.0 }
    },
    reveals: [
      { hint: 'The ruler responds warmly to flattery and public praise.' },
      { hint: 'Bold counsel that reflects well on the crown is welcomed.' },
      { hint: '{Pronoun} is blind to schemes that do not threaten {possessive} image.' },
      { hint: 'Vanity is a reliable shield — keep {object} looking glorious.' }
    ]
  },
  ambitious: {
    categoryModifiers: {
      counsel:  { riskModifier: 1.1, rewardModifier: 0.9 },
      maneuver: { riskModifier: 0.9, rewardModifier: 1.2 },
      scheme:   { riskModifier: 0.8, rewardModifier: 1.4 }
    },
    reveals: [
      { hint: 'The ruler rewards counsel that expands the kingdom\'s reach.' },
      { hint: '{Pronoun} grows restless during periods of peace.' },
      { hint: 'Schemes that serve {possessive} ambitions are rarely questioned.' },
      { hint: '{Possessive} ambition outpaces {possessive} wisdom — use this.' }
    ]
  },
  indulgent: {
    categoryModifiers: {
      counsel:  { riskModifier: 0.8, rewardModifier: 1.0 },
      maneuver: { riskModifier: 0.7, rewardModifier: 1.1 },
      scheme:   { riskModifier: 0.9, rewardModifier: 1.2 }
    },
    reveals: [
      { hint: 'The ruler is easily distracted by comfort and entertainment.' },
      { hint: 'Suspicion builds slowly but erupts suddenly when it does.' },
      { hint: '{Pronoun} rarely attends to court matters before midday.' },
      { hint: 'Keep {object} comfortable and {pronoun} will not look too closely.' }
    ]
  },
  shrewd: {
    categoryModifiers: {
      counsel:  { riskModifier: 1.1, rewardModifier: 0.9 },
      maneuver: { riskModifier: 1.3, rewardModifier: 0.85 },
      scheme:   { riskModifier: 1.5, rewardModifier: 0.8 }
    },
    reveals: [
      { hint: 'The ruler misses very little. Tread carefully.' },
      { hint: '{Pronoun} questions counsel that benefits the advisor more than the crown.' },
      { hint: 'Building genuine trust early pays dividends later.' },
      { hint: '{Possessive} shrewdness can be turned against the nobles if you are patient.' }
    ]
  }
};
