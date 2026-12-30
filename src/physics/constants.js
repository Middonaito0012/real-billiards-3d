// Tournament 9-Foot Regulation Pool Table & Physics Constants (SI Units: m, kg, s)

export const TABLE = {
  LENGTH: 2.54,           // 100 inches playing surface (X axis)
  WIDTH: 1.27,            // 50 inches playing surface (Z axis)
  HALF_L: 1.27,
  HALF_W: 0.635,
  RAIL_HEIGHT: 0.042,     // Cushion top height above slate
  RAIL_WIDTH: 0.135,      // Wood rail frame width
  CORNER_CUT: 0.088,      // Cushion stop distance from corner
  SIDE_CUT: 0.068,        // Cushion stop half-width at side pocket
  HEAD_STRING_X: -0.635,  // Kitchen line (quarter table from left)
  FOOT_SPOT_X: 0.635,     // Rack apex spot
};

export const PHYSICS = {
  R: 0.028575,            // Ball radius (2.25 in / 57.15 mm diameter)
  MASS: 0.170,            // Ball mass (kg)
  G: 9.81,                // Gravity (m/s^2)
  MU_SLIDE: 0.20,         // Sliding friction coefficient (ball-cloth)
  MU_ROLL: 0.014,         // Rolling resistance coefficient (Simonis 860 cloth)
  MU_SPIN: 0.044,         // Vertical spin decay friction
  E_BB: 0.94,             // Ball-ball restitution
  MU_BB: 0.06,            // Ball-ball tangential friction (CIT & SIT throw!)
  E_CUSHION_BASE: 0.83,   // Cushion restitution at low speed
  E_CUSHION_MIN: 0.68,    // Cushion restitution floor at break speed
  MU_CUSHION: 0.18,       // Cushion tangential friction (running/check English!)
  CUSHION_CONTACT_H: 0.27,// Height offset above ball center (1.27R total height)
  CUE_MASS: 0.54,         // Cue mass (19 oz)
  CUE_E: 0.78,            // Cue tip-ball restitution
  MAX_TIP_OFFSET: 0.62,   // Max normalized tip offset before miscue
  MIN_SHOT_SPEED: 0.18,   // Minimum soft touch speed (m/s)
  MAX_SHOT_SPEED: 7.4,    // Monster pro break speed (m/s)
  SUBSTEP_DT: 1 / 480,    // Deterministic fixed physics substep (480 Hz)
  STOP_V: 0.0045,         // Linear velocity stop threshold (m/s)
  STOP_W: 0.06,           // Angular velocity stop threshold (rad/s)
  SLIP_EPS: 0.008,        // Sliding -> pure rolling transition threshold
};

// Pockets: 4 corners + 2 sides
export const POCKETS = [
  { id: 0, name: '左上角袋', x: -(TABLE.HALF_L + 0.022), z: -(TABLE.HALF_W + 0.022), r: 0.067, type: 'corner' },
  { id: 1, name: '中上袋',   x: 0,                       z: -(TABLE.HALF_W + 0.042), r: 0.064, type: 'side' },
  { id: 2, name: '右上角袋', x: +(TABLE.HALF_L + 0.022), z: -(TABLE.HALF_W + 0.022), r: 0.067, type: 'corner' },
  { id: 3, name: '左下角袋', x: -(TABLE.HALF_L + 0.022), z: +(TABLE.HALF_W + 0.022), r: 0.067, type: 'corner' },
  { id: 4, name: '中下袋',   x: 0,                       z: +(TABLE.HALF_W + 0.042), r: 0.064, type: 'side' },
  { id: 5, name: '右下角袋', x: +(TABLE.HALF_L + 0.022), z: +(TABLE.HALF_W + 0.022), r: 0.067, type: 'corner' },
];

// Build exact 6 main cushion segments + 12 angled pocket jaw segments
// Each segment has endpoints (ax, az) -> (bx, bz) and an inward-facing normal (nx, nz)
function makeSegment(ax, az, bx, bz, inwardX, inwardZ, kind = 'rail') {
  const dx = bx - ax;
  const dz = bz - az;
  const len = Math.hypot(dx, dz);
  // Two candidate normals
  let nx = -dz / len;
  let nz = dx / len;
  if (nx * inwardX + nz * inwardZ < 0) {
    nx = -nx;
    nz = -nz;
  }
  return { ax, az, bx, bz, dx, dz, len, nx, nz, kind };
}

export function buildCushionSegments() {
  const HL = TABLE.HALF_L;
  const HW = TABLE.HALF_W;
  const CC = TABLE.CORNER_CUT;
  const SC = TABLE.SIDE_CUT;
  const segs = [];

  // 6 Main Cushion Rails
  // Top-left (-Z rail, x from -HL+CC to -SC)
  segs.push(makeSegment(-HL + CC, -HW, -SC, -HW, 0, 1, 'rail'));
  // Top-right (-Z rail, x from +SC to +HL-CC)
  segs.push(makeSegment(SC, -HW, HL - CC, -HW, 0, 1, 'rail'));
  // Bottom-left (+Z rail, x from -HL+CC to -SC)
  segs.push(makeSegment(-HL + CC, HW, -SC, HW, 0, -1, 'rail'));
  // Bottom-right (+Z rail, x from +SC to +HL-CC)
  segs.push(makeSegment(SC, HW, HL - CC, HW, 0, -1, 'rail'));
  // Left (-X rail, z from -HW+CC to +HW-CC)
  segs.push(makeSegment(-HL, -HW + CC, -HL, HW - CC, 1, 0, 'rail'));
  // Right (+X rail, z from -HW+CC to +HW-CC)
  segs.push(makeSegment(HL, -HW + CC, HL, HW - CC, -1, 0, 'rail'));

  // 4 Corner Pocket Jaw Pairs (8 jaw segments)
  const jawExtA = 0.082;
  const jawExtB = 0.095;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      // Jaw from horizontal rail knuckle into pocket
      const kx1 = sx * (HL - CC);
      const kz1 = sz * HW;
      const jx1 = sx * (HL - CC + jawExtA);
      const jz1 = sz * (HW + jawExtB);
      segs.push(makeSegment(kx1, kz1, jx1, jz1, sx, -sz, 'jaw'));

      // Jaw from vertical rail knuckle into pocket
      const kx2 = sx * HL;
      const kz2 = sz * (HW - CC);
      const jx2 = sx * (HL + jawExtB);
      const jz2 = sz * (HW - CC + jawExtA);
      segs.push(makeSegment(kx2, kz2, jx2, jz2, -sx, sz, 'jaw'));
    }
  }

  // 2 Side Pocket Jaw Pairs (4 jaw segments)
  for (const sz of [-1, 1]) {
    // Left jaw of side pocket
    segs.push(makeSegment(-SC, sz * HW, -SC + 0.015, sz * (HW + 0.095), 1, 0, 'jaw'));
    // Right jaw of side pocket
    segs.push(makeSegment(SC, sz * HW, SC - 0.015, sz * (HW + 0.095), -1, 0, 'jaw'));
  }

  return segs;
}

export const CUSHION_SEGMENTS = buildCushionSegments();

// Official Aramith Tournament Ball Colors & Types
export const BALL_SPECS = [
  { id: 0,  color: '#f5f2e8', stripe: false, group: 'cue',    name: '母球' },
  { id: 1,  color: '#f5c211', stripe: false, group: 'solid',  name: '1号黄球' },
  { id: 2,  color: '#1854b8', stripe: false, group: 'solid',  name: '2号蓝球' },
  { id: 3,  color: '#d92626', stripe: false, group: 'solid',  name: '3号红球' },
  { id: 4,  color: '#5b2896', stripe: false, group: 'solid',  name: '4号紫球' },
  { id: 5,  color: '#ef6c19', stripe: false, group: 'solid',  name: '5号橙球' },
  { id: 6,  color: '#147a3f', stripe: false, group: 'solid',  name: '6号绿球' },
  { id: 7,  color: '#7d1c24', stripe: false, group: 'solid',  name: '7号棕球' },
  { id: 8,  color: '#14161a', stripe: false, group: 'eight',  name: '8号黑球' },
  { id: 9,  color: '#f5c211', stripe: true,  group: 'stripe', name: '9号花黄' },
  { id: 10, color: '#1854b8', stripe: true,  group: 'stripe', name: '10号花蓝' },
  { id: 11, color: '#d92626', stripe: true,  group: 'stripe', name: '11号花红' },
  { id: 12, color: '#5b2896', stripe: true,  group: 'stripe', name: '12号花紫' },
  { id: 13, color: '#ef6c19', stripe: true,  group: 'stripe', name: '13号花橙' },
  { id: 14, color: '#147a3f', stripe: true,  group: 'stripe', name: '14号花绿' },
  { id: 15, color: '#7d1c24', stripe: true,  group: 'stripe', name: '15号花棕' },
];

// Standard 8-Ball Triangle Rack (8 in center, one solid & one stripe in back corners)
export function getStandard8BallRack() {
  const R = PHYSICS.R;
  const gap = 0.00035; // Tiny realistic rack gap (0.35 mm) for clean deterministic break
  const d = 2 * R + gap;
  const dx = d * Math.sqrt(3) / 2;
  const apexX = TABLE.FOOT_SPOT_X;

  // Row layout: [rowIndex, colIndex, ballId]
  // Row 0: [1]
  // Row 1: [9, 2]
  // Row 2: [3, 8, 10]
  // Row 3: [11, 4, 12, 5]
  // Row 4: [6, 13, 7, 14, 15] -> corners are 6 (solid) and 15 (stripe)!
  const rows = [
    [1],
    [9, 2],
    [3, 8, 10],
    [11, 4, 12, 5],
    [6, 13, 7, 14, 15]
  ];

  const placements = [{ id: 0, x: TABLE.HEAD_STRING_X, z: 0 }];
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const x = apexX + r * dx;
      const z = (c - (row.length - 1) / 2) * d;
      placements.push({ id: row[c], x, z });
    }
  }
  return placements;
}

// Practice drill setups
export function getDrillRack(drillName) {
  switch (drillName) {
    case 'straight':
      return [
        { id: 0, x: -0.45, z: 0.0 },
        { id: 1, x: 0.55, z: 0.0 },
        { id: 2, x: 0.85, z: -0.35 },
        { id: 3, x: 0.85, z: 0.35 },
      ];
    case 'cut':
      return [
        { id: 0, x: -0.55, z: 0.15 },
        { id: 3, x: 0.48, z: -0.18 },
        { id: 6, x: 0.85, z: 0.22 },
        { id: 9, x: 0.05, z: -0.32 },
        { id: 11, x: 0.95, z: -0.42 },
      ];
    case 'bank':
      return [
        { id: 0, x: -0.40, z: 0.25 },
        { id: 2, x: 0.20, z: -0.20 },
        { id: 5, x: 0.65, z: 0.30 },
        { id: 8, x: -0.15, z: -0.35 },
      ];
    case 'masse':
      return [
        { id: 0, x: -0.55, z: 0.05 },
        { id: 8, x: 0.05, z: 0.05 },   // Obstacle ball directly blocking!
        { id: 1, x: 0.72, z: -0.22 },  // Target ball hidden behind 8-ball
        { id: 4, x: 0.78, z: 0.28 },
      ];
    case 'full8':
    default:
      return getStandard8BallRack();
  }
}
