import assert from 'assert';
import { BilliardsPhysics } from '../src/physics/BilliardsPhysics.js';
import { getStandard8BallRack } from '../src/physics/constants.js';

function runUntilRest(phys, maxSeconds = 12) {
  const maxFrames = maxSeconds * 60;
  for (let f = 0; f < maxFrames; f++) {
    if (!phys.step(1 / 60)) break;
  }
}

console.log('=== Verifying Hyper-Realistic 3D Billiards Physics ===');

// 1. Draw Shot (Backspin pulls cue ball BACKWARDS after head-on hit!)
{
  const p = new BilliardsPhysics();
  p.resetRack([
    { id: 0, x: -0.35, z: 0 },
    { id: 1, x: 0.10, z: 0 },
  ]);
  p.strikeCueBall({ angle: 0, power: 0.58, tipX: 0, tipY: -0.56, elevation: 0 });
  runUntilRest(p);
  const cue = p.getCueBall();
  const obj = p.getBall(1);
  console.log(`[Draw Shot]   cue.x=${cue.x.toFixed(3)} (impact was ~0.043), obj.x=${obj.x.toFixed(3)}, obj.pocketed=${obj.pocketed}`);
  assert(cue.x < -0.15, `Expected draw shot to reverse cue ball backward, got x=${cue.x}`);
}

// 2. Follow Shot (Topspin drives cue ball FORWARD past impact!)
{
  const p = new BilliardsPhysics();
  p.resetRack([
    { id: 0, x: -0.35, z: 0 },
    { id: 1, x: 0.10, z: 0 },
  ]);
  p.strikeCueBall({ angle: 0, power: 0.52, tipX: 0, tipY: +0.55, elevation: 0 });
  runUntilRest(p);
  const cue = p.getCueBall();
  console.log(`[Follow Shot] cue.x=${cue.x.toFixed(3)} (impact was ~0.043)`);
  assert(cue.x > 0.35, `Expected follow shot to roll cue ball forward past impact, got x=${cue.x}`);
}

// 3. Running vs Check English off Head Cushion
{
  const pR = new BilliardsPhysics();
  pR.resetRack([{ id: 0, x: 0.4, z: 0 }]);
  pR.strikeCueBall({ angle: 0, power: 0.5, tipX: +0.55, tipY: 0, elevation: 0 });
  runUntilRest(pR);

  const pL = new BilliardsPhysics();
  pL.resetRack([{ id: 0, x: 0.4, z: 0 }]);
  pL.strikeCueBall({ angle: 0, power: 0.5, tipX: -0.55, tipY: 0, elevation: 0 });
  runUntilRest(pL);

  console.log(`[English Rail] Right English final z=${pR.getCueBall().z.toFixed(3)}, Left English final z=${pL.getCueBall().z.toFixed(3)}`);
  assert(pR.getCueBall().z > 0.12, `Expected Right English to kick +Z off head cushion, got ${pR.getCueBall().z}`);
  assert(pL.getCueBall().z < -0.12, `Expected Left English to kick -Z off head cushion, got ${pL.getCueBall().z}`);
}

// 4. Massé / Swerve Curve Shot (Elevated cue + side English curves cue ball laterally!)
{
  const p = new BilliardsPhysics();
  p.resetRack([{ id: 0, x: -0.7, z: 0 }]);
  p.strikeCueBall({ angle: 0, power: 0.55, tipX: +0.55, tipY: -0.1, elevation: 48 });
  runUntilRest(p);
  const cue = p.getCueBall();
  console.log(`[Massé Curve] final pos=(${cue.x.toFixed(3)}, ${cue.z.toFixed(3)})`);
  assert(cue.z > 0.10, `Expected elevated Right English massé to curve sharply in +Z, got z=${cue.z}`);
}

// 5. Spin-Induced Throw (SIT) on Straight Hit
{
  const p = new BilliardsPhysics();
  p.resetRack([
    { id: 0, x: -0.15, z: 0 },
    { id: 1, x: 0.15, z: 0 },
  ]);
  // Compensate squirt slightly or test pure side spin transfer: hit dead center with +tipX
  p.strikeCueBall({ angle: 0, power: 0.32, tipX: +0.52, tipY: 0, elevation: 0 });
  runUntilRest(p);
  const obj = p.getBall(1);
  console.log(`[SIT Throw]   obj final pos=(${obj.x.toFixed(3)}, ${obj.z.toFixed(3)}), z deviation=${obj.z.toFixed(4)}m`);
  assert(Math.abs(obj.z) > 0.005, 'Expected measurable throw/deflection with side English');
}

// 6. Full 15-Ball Break Stability & Determinism
{
  const p1 = new BilliardsPhysics();
  p1.resetRack(getStandard8BallRack());
  p1.strikeCueBall({ angle: 0.004, power: 0.98, tipX: 0, tipY: 0.15, elevation: 0 });
  runUntilRest(p1, 15);

  const p2 = new BilliardsPhysics();
  p2.resetRack(getStandard8BallRack());
  p2.strikeCueBall({ angle: 0.004, power: 0.98, tipX: 0, tipY: 0.15, elevation: 0 });
  runUntilRest(p2, 15);

  let pocketed = 0;
  for (let i = 0; i < p1.balls.length; i++) {
    const b1 = p1.balls[i];
    const b2 = p2.balls[i];
    assert(!Number.isNaN(b1.x) && !Number.isNaN(b1.z), `Ball ${b1.id} produced NaN`);
    assert(b1.x === b2.x && b1.z === b2.z, `Determinism mismatch on ball ${b1.id}`);
    if (b1.pocketed) pocketed++;
  }
  console.log(`[Full Break]  100% deterministic across runs! Pocketed=${pocketed}, events=${p1.shotEvents.length}`);
}

console.log('ALL PHYSICS TESTS PASSED!');
