import { PHYSICS, POCKETS, TABLE } from '../physics/constants.js';

/**
 * Smart Physics-Aware 8-Ball AI Opponent
 * Evaluates ghost-ball cuts, line-of-sight obstructions, and break shots.
 */
export class PoolAI {
  /**
   * Choose a cue ball position when AI has ball-in-hand
   */
  chooseCuePlacement(balls, rules, aiIndex) {
    const targets = balls.filter((b) => !b.pocketed && rules.isTargetLegal(aiIndex, b.id, balls));
    let bestPos = { x: TABLE.HEAD_STRING_X, z: 0 };
    let bestScore = -1e9;

    const R = PHYSICS.R;
    for (const t of targets) {
      for (const p of POCKETS) {
        const dx = p.x - t.x;
        const dz = p.z - t.z;
        const dTP = Math.hypot(dx, dz) || 1;
        // Place cue ball straight behind target ball ~0.35m back for an easy straight-in shot
        const cx = t.x - (dx / dTP) * 0.36;
        const cz = t.z - (dz / dTP) * 0.36;

        if (rules.kitchenOnly && cx > TABLE.HEAD_STRING_X) continue;
        if (Math.abs(cx) > TABLE.HALF_L - R * 2 || Math.abs(cz) > TABLE.HALF_W - R * 2) continue;
        if (this._overlapsAny(cx, cz, balls)) continue;

        const pathBlocked = this._isPathBlocked(t.x, t.z, p.x, p.z, balls, [0, t.id]);
        const cueBlocked = this._isPathBlocked(cx, cz, t.x, t.z, balls, [0, t.id]);
        const score = (pathBlocked ? -100 : 50) + (cueBlocked ? -100 : 50) - dTP * 15;
        if (score > bestScore) {
          bestScore = score;
          bestPos = { x: cx, z: cz };
        }
      }
    }
    return bestPos;
  }

  /**
   * Compute best shot parameters { angle, power, tipX, tipY, elevation }
   */
  computeShot(balls, rules, aiIndex) {
    const cue = balls.find((b) => b.id === 0);
    if (!cue || cue.pocketed) return { angle: 0, power: 0.5, tipX: 0, tipY: 0, elevation: 0 };

    // Break shot!
    if (rules.isBreakShot) {
      const apex = balls.find((b) => b.id === 1) || { x: TABLE.FOOT_SPOT_X, z: 0 };
      const angle = Math.atan2(apex.z - cue.z, apex.x - cue.x) + (Math.random() - 0.5) * 0.02;
      return { angle, power: 0.96, tipX: 0, tipY: 0.12, elevation: 0 };
    }

    const targets = balls.filter((b) => !b.pocketed && rules.isTargetLegal(aiIndex, b.id, balls));
    const R = PHYSICS.R;

    let bestShot = null;
    let bestScore = -1e9;

    for (const t of targets) {
      for (const p of POCKETS) {
        const tpX = p.x - t.x;
        const tpZ = p.z - t.z;
        const dTP = Math.hypot(tpX, tpZ);
        if (dTP < 0.02) continue;
        const uX = tpX / dTP;
        const uZ = tpZ / dTP;

        // Ghost ball impact center
        const gx = t.x - uX * (2 * R);
        const gz = t.z - uZ * (2 * R);

        const cgX = gx - cue.x;
        const cgZ = gz - cue.z;
        const dCG = Math.hypot(cgX, cgZ);
        if (dCG < 0.01) continue;
        const vX = cgX / dCG;
        const vZ = cgZ / dCG;

        // Alignment dot product (1 = dead straight, 0 = impossible 90 deg cut)
        const align = vX * uX + vZ * uZ;
        if (align < 0.28) continue;

        const cueBlocked = this._isPathBlocked(cue.x, cue.z, gx, gz, balls, [0, t.id]);
        const objBlocked = this._isPathBlocked(t.x, t.z, p.x, p.z, balls, [0, t.id]);
        if (cueBlocked || objBlocked) continue;

        const score = align * 120 - (dCG + dTP) * 22;
        if (score > bestScore) {
          bestScore = score;
          const angle = Math.atan2(cgZ, cgX);
          const distTotal = dCG + dTP;
          const power = Math.max(0.28, Math.min(0.76, 0.24 + distTotal * 0.18 + (1 - align) * 0.22));
          bestShot = {
            angle: angle + (Math.random() - 0.5) * 0.018, // Slight natural human variance
            power,
            tipX: 0,
            tipY: align > 0.85 ? 0.15 : 0.05,
            elevation: 0,
          };
        }
      }
    }

    if (bestShot) return bestShot;

    // Fallback: hit closest legal target cleanly to avoid foul
    if (targets.length > 0) {
      targets.sort((a, b) => Math.hypot(a.x - cue.x, a.z - cue.z) - Math.hypot(b.x - cue.x, b.z - cue.z));
      const t = targets[0];
      return {
        angle: Math.atan2(t.z - cue.z, t.x - cue.x),
        power: 0.45,
        tipX: 0,
        tipY: 0,
        elevation: 0,
      };
    }

    return { angle: 0, power: 0.4, tipX: 0, tipY: 0, elevation: 0 };
  }

  _overlapsAny(x, z, balls) {
    const minD = PHYSICS.R * 2.15;
    for (const b of balls) {
      if (b.id === 0 || b.pocketed) continue;
      if (Math.hypot(x - b.x, z - b.z) < minD) return true;
    }
    return false;
  }

  _isPathBlocked(x1, z1, x2, z2, balls, ignoreIds) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 1e-4) return false;
    const ux = dx / len;
    const uz = dz / len;
    const minClear = PHYSICS.R * 2.02;

    for (const b of balls) {
      if (b.pocketed || ignoreIds.includes(b.id)) continue;
      const px = b.x - x1;
      const pz = b.z - z1;
      const proj = px * ux + pz * uz;
      if (proj <= 0 || proj >= len) continue;
      const perp = Math.abs(px * (-uz) + pz * ux);
      if (perp < minClear) return true;
    }
    return false;
  }
}
