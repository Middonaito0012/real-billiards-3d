import { BALL_SPECS } from '../physics/constants.js';

/**
 * Standard 8-Ball Match Rules Engine
 * Handles Break legality, Open Table -> Solid/Stripe assignment,
 * Foul detection (scratch, no hit, wrong first hit, no rail),
 * Ball-in-Hand awarding, and 8-ball Win / Loss adjudication.
 */
export class Rules8Ball {
  constructor() {
    this.reset(0);
  }

  reset(firstTurn = 0) {
    this.turn = firstTurn;       // 0 or 1
    this.groups = [null, null];  // null | 'solid' | 'stripe'
    this.isBreakShot = true;
    this.ballInHand = false;
    this.kitchenOnly = false;
    this.winner = null;          // null | 0 | 1
    this.winReason = '';
    this.lastSummary = '开球局';
  }

  exportState() {
    return {
      turn: this.turn,
      groups: [...this.groups],
      isBreakShot: this.isBreakShot,
      ballInHand: this.ballInHand,
      kitchenOnly: this.kitchenOnly,
      winner: this.winner,
      winReason: this.winReason,
      lastSummary: this.lastSummary,
    };
  }

  importState(st) {
    this.turn = st.turn;
    this.groups = [...st.groups];
    this.isBreakShot = st.isBreakShot;
    this.ballInHand = st.ballInHand;
    this.kitchenOnly = st.kitchenOnly;
    this.winner = st.winner;
    this.winReason = st.winReason;
    this.lastSummary = st.lastSummary;
  }

  getRemainingCount(balls, group) {
    if (!group) return 7;
    return balls.filter((b) => !b.pocketed && b.group === group).length;
  }

  isTargetLegal(playerIdx, ballId, balls) {
    if (ballId === 0) return false;
    const spec = BALL_SPECS[ballId];
    if (!spec) return false;
    const myGroup = this.groups[playerIdx];
    if (!myGroup) {
      // Open table: any solid or stripe is legal (not 8-ball first)
      return spec.group === 'solid' || spec.group === 'stripe';
    }
    const rem = this.getRemainingCount(balls, myGroup);
    if (rem === 0) {
      return spec.group === 'eight';
    }
    return spec.group === myGroup;
  }

  /**
   * Evaluate shot outcome after all balls come to rest
   */
  evaluateShot(balls, shotEvents) {
    const shooter = this.turn;
    const opponent = 1 - shooter;

    const firstHitEv = shotEvents.find((e) => e.type === 'cue-hit');
    const firstHitId = firstHitEv ? firstHitEv.ballId : null;
    const pocketedIds = shotEvents.filter((e) => e.type === 'pocket').map((e) => e.ballId);
    const railBalls = new Set(shotEvents.filter((e) => e.type === 'cushion').map((e) => e.ballId));

    const scratched = pocketedIds.includes(0);
    const eightPocketed = pocketedIds.includes(8);
    const solidsPocketed = pocketedIds.filter((id) => id >= 1 && id <= 7);
    const stripesPocketed = pocketedIds.filter((id) => id >= 9 && id <= 15);
    const objPocketed = [...solidsPocketed, ...stripesPocketed];

    const myGroupBefore = this.groups[shooter];
    // Remaining balls of shooter's group BEFORE checking if 8 was legally shot:
    // Note: if shooter's group was already cleared before this shot, remaining count is 0.
    const remOwnAfter = myGroupBefore ? this.getRemainingCount(balls, myGroupBefore) : 7;
    const wasOnEight = myGroupBefore !== null && remOwnAfter === 0 && !objPocketed.some((id) => BALL_SPECS[id].group === myGroupBefore);

    let foul = false;
    let foulReason = '';

    // 1. Handle Break Shot
    if (this.isBreakShot) {
      this.isBreakShot = false;
      if (eightPocketed) {
        if (scratched) {
          this.winner = opponent;
          this.winReason = '开球黑八与母球同时落袋，判负';
          this.lastSummary = this.winReason;
          return this.exportState();
        } else {
          this.winner = shooter;
          this.winReason = '开球一杆打进黑八，直接获胜！';
          this.lastSummary = this.winReason;
          return this.exportState();
        }
      }

      if (scratched) {
        foul = true;
        foulReason = '开球母球落袋犯规';
      } else if (!firstHitId) {
        foul = true;
        foulReason = '开球未击中目标球犯规';
      } else if (objPocketed.length === 0 && railBalls.size < 4) {
        foul = true;
        foulReason = '开球不足4颗球碰库犯规';
      }

      if (foul) {
        this.turn = opponent;
        this.ballInHand = true;
        this.kitchenOnly = true;
        this.lastSummary = `${foulReason}，对手获开球区自由球`;
      } else if (objPocketed.length > 0) {
        // Legal break with ball pocketed -> shooter continues on open table
        this.ballInHand = false;
        this.kitchenOnly = false;
        this.lastSummary = `开球进袋！球局开放，继续击球`;
      } else {
        this.turn = opponent;
        this.ballInHand = false;
        this.kitchenOnly = false;
        this.lastSummary = '开球有效，换对手击球';
      }
      return this.exportState();
    }

    // 2. Normal Shot Foul Checks
    if (scratched) {
      foul = true;
      foulReason = '母球落袋 (洗袋犯规)';
    } else if (!firstHitId) {
      foul = true;
      foulReason = '未击中任何目标球';
    } else {
      const firstSpec = BALL_SPECS[firstHitId];
      if (!myGroupBefore) {
        // Open table: hitting 8-ball first is a foul
        if (firstSpec.group === 'eight') {
          foul = true;
          foulReason = '开放球局先击中黑八犯规';
        }
      } else if (wasOnEight) {
        if (firstSpec.group !== 'eight') {
          foul = true;
          foulReason = '必须先击中 8 号黑球';
        }
      } else {
        if (firstSpec.group !== myGroupBefore) {
          foul = true;
          foulReason = `先击中非本方花色球犯规`;
        }
      }
    }

    // Check cushion rule after contact (if no ball pocketed)
    if (!foul && pocketedIds.length === 0 && railBalls.size === 0) {
      foul = true;
      foulReason = '击球后无球进袋且无球碰库犯规';
    }

    // 3. Check 8-Ball Pocketed (Game Ending!)
    if (eightPocketed) {
      if (wasOnEight && !foul) {
        this.winner = shooter;
        this.winReason = '精准打进黑八，赢得本局胜利！';
        this.lastSummary = this.winReason;
      } else {
        this.winner = opponent;
        this.winReason = wasOnEight
          ? `击打黑八时犯规 (${foulReason})，判负`
          : '未清完本方球提前打进黑八，判负';
        this.lastSummary = this.winReason;
      }
      this.ballInHand = false;
      return this.exportState();
    }

    // 4. Foul Resolution
    if (foul) {
      this.turn = opponent;
      this.ballInHand = true;
      this.kitchenOnly = false;
      this.lastSummary = `${foulReason}，对手获得全场自由球`;
      return this.exportState();
    }

    // 5. Legal Shot Resolution & Group Assignment
    this.ballInHand = false;
    this.kitchenOnly = false;

    if (!myGroupBefore) {
      // Assign group if player legally pocketed solids or stripes
      if (solidsPocketed.length > 0 && stripesPocketed.length === 0) {
        this.groups[shooter] = 'solid';
        this.groups[opponent] = 'stripe';
        this.lastSummary = '确定花色：全色球 (1-7)，继续击球！';
        return this.exportState();
      } else if (stripesPocketed.length > 0 && solidsPocketed.length === 0) {
        this.groups[shooter] = 'stripe';
        this.groups[opponent] = 'solid';
        this.lastSummary = '确定花色：花色球 (9-15)，继续击球！';
        return this.exportState();
      } else if (solidsPocketed.length > 0 && stripesPocketed.length > 0) {
        // Both pocketed on open table: assign group of first contacted ball
        const firstG = BALL_SPECS[firstHitId]?.group === 'stripe' ? 'stripe' : 'solid';
        this.groups[shooter] = firstG;
        this.groups[opponent] = firstG === 'solid' ? 'stripe' : 'solid';
        this.lastSummary = `确定花色：${firstG === 'solid' ? '全色球' : '花色球'}，继续击球！`;
        return this.exportState();
      } else {
        this.turn = opponent;
        this.lastSummary = '未进袋，换对手击球';
        return this.exportState();
      }
    }

    // Groups already assigned
    const ownPocketed = myGroupBefore === 'solid' ? solidsPocketed.length : stripesPocketed.length;
    if (ownPocketed > 0) {
      const rem = this.getRemainingCount(balls, myGroupBefore);
      this.lastSummary = rem === 0 ? '本方球已清完！下一杆进攻黑八！' : '漂亮进袋！继续击球';
    } else {
      this.turn = opponent;
      this.lastSummary = '未进本方球，换对手击球';
    }

    return this.exportState();
  }
}
