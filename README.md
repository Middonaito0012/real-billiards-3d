# 🎱 RealPool 3D — Hyper-Realistic Online 3D Billiards

A mobile-first, hyper-realistic 3D web billiards game powered by a deterministic 480Hz 3D rigid-body physics engine, Three.js tournament visuals, Web Audio synthesized acoustics, and real-time two-player online multiplayer.

## Features

- **Authentic 3D Rigid-Body Billiard Physics (SI Units, 480Hz)**
  - 9-foot regulation tournament table (`2.54m × 1.27m`), `57.15mm` phenolic balls
  - Full cue strike dynamics: high/low spin (follow/stun/draw), left/right English, cue-ball squirt (deflection), cue elevation (`0°–60°`) with realistic Massé / Swerve curve, and miscue detection
  - 3D contact-point cloth dynamics: kinetic sliding phase -> pure rolling transition, vertical spin decay, and physical quaternion ball rotation (with 6-dot Pro-Cup cue ball)
  - 3D ball-ball friction collisions producing authentic Collision-Induced Throw (CIT) & Spin-Induced Throw (SIT)
  - Real K-66 cushion geometry & pocket jaw physics with running/check English rebound effects
- **Realistic Tournament Table & Handcrafted Pro Cue**
  - Beveled undercut K-66 cushions, chamfered walnut rails, flush brushed-metal Gold Crown style pocket castings, inlaid pearl aiming diamonds, rail chalk cube, and twin pedestal base
  - Single-piece Lathe-turned 4-point spliced maple & ebony cue stick with domed chalked leather tip, Juma ferrule, Irish linen wrap, and silver ringwork
- **Single-Player Practice, AI Opponent & Two-Player Online Battle**
  - **Practice Mode**: 5 preset drills (15-ball rack, straight draw/follow, cut English, bank/rail English, Massé curve), Undo Shot, Free Cue Placement, toggleable Aim Guide, and live Physics Telemetry HUD
  - **Solo 8-Ball vs AI**: Full standard 8-Ball rules against a physics-aware AI opponent
  - **Online 2P Multiplayer**: Hybrid WebSocket (`/ws` on Node server) + automatic global **WebRTC P2P (`PeerJS`)** on static hosting / GitHub Pages — share a 6-character room code or invite link and play instantly on phones
- **Mobile-First Controls, Dual Camera & Web Fullscreen**
  - Seamless toggle between **Cue-Stick View (球杆视角)** and **Top-Down Full-Table View (俯视全桌)** (auto-adapts to mobile Portrait & Landscape)
  - Touch drag aiming, high-precision fine-tune aim wheel, tactile pull-back cue power bar, interactive spin/elevation pad, and one-tap Web Fullscreen

## Local Development

```bash
npm install
npm start
# Open http://localhost:3000 (or your LAN IP printed in console for mobile play)
```
