import { Injectable } from '@angular/core';
import { Action } from '../models/action';
import { DaySummaryEntry } from '../models/game-state';

export interface ActionResultParams {
  action: Action;
  leverageGained: number;
  riskIncurred: number;
  delayedRisk: number;
  favorGained: number;
  understandingGained: number;
  suspicionReduction?: number;
}

export interface RulerContext {
  title: string;        // 'the king' or 'the queen'
  pronoun: string;      // 'his' or 'her'
  formalTitle: string;  // 'His Majesty' or 'Her Majesty'
}

@Injectable({
  providedIn: 'root'
})
export class SummaryBuilderService {

  buildActionResult(params: ActionResultParams, ruler: RulerContext): DaySummaryEntry[] {
    const {
      action,
      leverageGained,
      riskIncurred,
      delayedRisk,
      favorGained,
      understandingGained,
      suspicionReduction
    } = params;

    const entries: DaySummaryEntry[] = [];

    entries.push({
      text: `You chose to ${action.name.toLowerCase()}.`,
      type: 'action'
    });

    if (leverageGained > 0) {
      entries.push({
        text: this.describeLeverageGain(leverageGained),
        type: 'action'
      });
    }

    if (riskIncurred > 0) {
      entries.push({
        text: this.describeRiskIncurred(riskIncurred),
        type: 'warning'
      });
    }

    if (delayedRisk > 0) {
      entries.push({
        text: 'The seeds have been planted. What grows from them remains to be seen.',
        type: 'warning'
      });
    }

    if (favorGained > 0) {
      entries.push({
        text: 'You sense a warmth from certain quarters of the court. Goodwill, carefully cultivated.',
        type: 'action'
      });
    }

    if (understandingGained > 0) {
      entries.push({
        text: `You observed something telling today. ${ruler.formalTitle} reveals ${ruler.pronoun}self in small ways.`,
        type: 'event'
      });
    }

    if (suspicionReduction) {
      entries.push({
        text: 'The weight of suspicion lifts slightly. Someone else has drawn the court\'s attention.',
        type: 'action'
      });
    }

    return entries;
  }

  buildDelayedRiskResult(delayedRisk: number, favorAbsorbed: number): DaySummaryEntry[] {
    const entries: DaySummaryEntry[] = [];
    const actualRisk = Math.max(0, delayedRisk - favorAbsorbed);

    if (actualRisk > 0) {
      entries.push({
        text: 'Yesterday\'s whispers have reached unfriendly ears.',
        type: 'warning'
      });
    } else if (delayedRisk > 0) {
      entries.push({
        text: 'The rumors circulating yesterday seem to have lost their edge. Your goodwill held.',
        type: 'action'
      });
    }

    return entries;
  }

  buildIdleDayResult(): DaySummaryEntry[] {
    return [{
      text: 'You spent the day in idle contemplation. The court noticed your absence.',
      type: 'passive'
    }];
  }

  buildSuspicionWarning(suspicion: number): DaySummaryEntry | null {
    if (suspicion >= 81) {
      return {
        text: 'The nobles avoid your gaze. The walls themselves seem to whisper your name.',
        type: 'warning'
      };
    } else if (suspicion >= 61) {
      return {
        text: 'The king seemed agitated with you today.',
        type: 'warning'
      };
    } else if (suspicion >= 41) {
      return {
        text: 'There are rumors flowing at the nearby tavern.',
        type: 'warning'
      };
    } else if (suspicion >= 26) {
      return {
        text: 'The king raised an eyebrow at your guidance today.',
        type: 'warning'
      };
    } else if (suspicion >= 11) {
      return {
        text: 'You catch a courtier watching you a moment too long.',
        type: 'warning'
      };
    }
    return null;
  }

  buildRulerReveal(hint: string): DaySummaryEntry {
    return {
      text: `Insight: ${hint}`,
      type: 'event'
    };
  }

  getSuspicionTier(suspicion: number): string {
    if (suspicion >= 81) return 'marked';
    if (suspicion >= 61) return 'endangered';
    if (suspicion >= 41) return 'suspected';
    if (suspicion >= 26) return 'watched';
    if (suspicion >= 11) return 'curious';
    return 'unremarkable';
  }

  buildSuspicionTierChange(
    previousTier: string,
    newTier: string,
    ruler: RulerContext
  ): DaySummaryEntry | null {
    if (previousTier === newTier) return null;

    // Tier increased — bad
    const tierOrder = [
      'unremarkable',
      'curious',
      'watched',
      'suspected',
      'endangered',
      'marked'
    ];

    const previousIndex = tierOrder.indexOf(previousTier);
    const newIndex = tierOrder.indexOf(newTier);

    if (newIndex > previousIndex) {
      const messages: Record<string, string> = {
        curious: `You catch a courtier watching you a moment too long.`,
        watched: `${ruler.formalTitle} raised an eyebrow at your guidance today.`,
        suspected: `There are rumors flowing at the nearby tavern.`,
        endangered: `${ruler.formalTitle} seemed agitated with you today.`,
        marked: `The nobles avoid your gaze. The walls themselves seem to whisper your name.`
      };
      return { text: messages[newTier], type: 'warning' };
    }

    // Tier decreased — good
    return {
      text: 'You sense the mood in court shifting. The heat, it seems, has lessened.',
      type: 'positive'
    };
  }

private describeLeverageGain(amount: number): string {
  if (amount >= 15) {
    return 'The exchange was remarkably fruitful. Your position feels considerably stronger.';
  } else if (amount >= 8) {
    return 'The endeavor bore solid fruit. Your leverage in the court has grown noticeably.';
  } else if (amount >= 4) {
    return 'A modest but welcome gain. Small steps forward are still steps forward.';
  }
  return 'The effort yielded little. A minor gain at best.';
}

  private describeRiskIncurred(amount: number): string {
    if (amount >= 10) {
      return 'You felt the temperature in the room change. Several eyes followed you as you departed.';
    } else if (amount >= 5) {
      return 'The king\'s expression flickered briefly. He may be filing this away.';
    }
    return 'A minor ripple in the court. Probably nothing.';
  }
}
