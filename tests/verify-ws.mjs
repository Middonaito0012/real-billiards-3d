import assert from 'assert';
import WebSocket from 'ws';

function connectClient() {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket('ws://localhost:3000/ws');
    ws.once('open', () => resolve(ws));
    ws.once('error', reject);
  });
}

function nextMsg(ws, predicate) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timeout waiting for WS message')), 4000);
    const onMsg = (raw) => {
      const msg = JSON.parse(raw.toString());
      if (!predicate || predicate(msg)) {
        clearTimeout(timer);
        ws.off('message', onMsg);
        resolve(msg);
      }
    };
    ws.on('message', onMsg);
  });
}

async function main() {
  console.log('=== Verifying WebSocket Multiplayer Server ===');
  const p1 = await connectClient();
  const p2 = await connectClient();

  const p1Created = nextMsg(p1, (m) => m.type === 'room_created');
  p1.send(JSON.stringify({ type: 'create_room', name: '手机A' }));
  const created = await p1Created;
  assert(created.roomCode && created.roomCode.length === 6, 'Expected 6-char room code');
  console.log(`[WS] Room created: ${created.roomCode}`);

  const p1Start = nextMsg(p1, (m) => m.type === 'match_start');
  const p2Start = nextMsg(p2, (m) => m.type === 'match_start');
  p2.send(JSON.stringify({ type: 'join_room', roomCode: created.roomCode, name: '手机B' }));
  const [s1, s2] = await Promise.all([p1Start, p2Start]);
  assert.strictEqual(s1.playerIndex, 0);
  assert.strictEqual(s2.playerIndex, 1);
  assert.strictEqual(s1.firstTurn, s2.firstTurn);
  console.log(`[WS] Match started! Players=${s1.players.join(' vs ')}, firstTurn=${s1.firstTurn}`);

  const p2Shot = nextMsg(p2, (m) => m.type === 'shoot');
  p1.send(JSON.stringify({ type: 'shoot', angle: 0.12, power: 0.7, tipX: 0.2, tipY: -0.3, elevation: 15 }));
  const relayed = await p2Shot;
  assert.strictEqual(relayed.angle, 0.12);
  assert.strictEqual(relayed.elevation, 15);
  console.log('[WS] Shot parameters relayed cleanly to opponent!');

  p1.close();
  p2.close();
  console.log('ALL MULTIPLAYER SERVER TESTS PASSED!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
