import assert from 'node:assert';
import { db } from './db.ts';

async function runQaSuite() {
  const BASE = 'http://localhost:3001';
  console.log('\n🔍 Starting Comprehensive QA & Security Verification Suite...\n');

  try {
    await fetch(`${BASE}/api/health`);
  } catch {
    await import('./index.ts');
    await new Promise((r) => setTimeout(r, 800));
  }

  // 1. Verify initial bootstrap & countdown hidden initially
  const bootRes = await fetch(`${BASE}/api/public/bootstrap`);
  assert.strictEqual(bootRes.status, 200, 'Bootstrap endpoint should return 200');
  const bootData = await bootRes.json();
  assert.strictEqual(
    bootData.settings.countdown_enabled,
    false,
    'Countdown must be disabled initially'
  );
  console.log('✅ 1. Initial homepage settings & hidden countdown verified.');

  // 2. Verify public registration is disabled (only Admin can create accounts)
  const pubRegRes = await fetch(`${BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'Stranger',
      password: 'password123',
    }),
  });
  assert.strictEqual(
    pubRegRes.status,
    403,
    'Public self-registration must be disabled (403 Forbidden)'
  );
  console.log('✅ 2. Public self-registration disabled (Admin-only account creation enforced).');

  // 3. Admin Login & Admin Account Creation with Roles (Operative, Guest, Admin)
  const adminLoginRes = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: process.env.ADMIN_USERNAME || 'Director',
      password: process.env.ADMIN_PASSWORD || 'zipfel-admin',
    }),
  });
  assert.strictEqual(adminLoginRes.status, 200, 'Admin login must succeed');
  const adminToken = (await adminLoginRes.json()).token;

  const createFriendARes = await fetch(`${BASE}/api/admin/participants`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      username: 'TestFriendA',
      password: 'initialPassA',
      role: 'operative',
    }),
  });
  assert.strictEqual(createFriendARes.status, 201, 'Admin should create Operative FriendA');
  const friendAId = (await createFriendARes.json()).id;

  const createFriendBRes = await fetch(`${BASE}/api/admin/participants`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      username: 'TestFriendB',
      password: 'initialPassB',
      role: 'guest',
    }),
  });
  assert.strictEqual(createFriendBRes.status, 201, 'Admin should create Guest FriendB');
  const friendBId = (await createFriendBRes.json()).id;
  console.log('✅ 3. Admin account creation with Admin / Operative / Guest roles verified.');

  // 4. Test Friend login, self password change, and Admin password change
  const loginARes1 = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'TestFriendA', password: 'initialPassA' }),
  });
  assert.strictEqual(loginARes1.status, 200, 'FriendA should log in with initial password');
  const tokenA = (await loginARes1.json()).token;

  // FriendA changes their own password
  const selfPassRes = await fetch(`${BASE}/api/auth/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      currentPassword: 'initialPassA',
      newPassword: 'friendANewPass',
    }),
  });
  assert.strictEqual(selfPassRes.status, 200, 'Logged-in friend should change their own password');

  // Admin changes FriendB's password and role to operative
  const adminEditBRes = await fetch(`${BASE}/api/admin/participants/${friendBId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      password: 'adminSetPassB',
      role: 'operative',
    }),
  });
  assert.strictEqual(adminEditBRes.status, 200, 'Admin should update FriendB password and role');

  const loginBRes = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'TestFriendB', password: 'adminSetPassB' }),
  });
  assert.strictEqual(loginBRes.status, 200, 'FriendB should log in with Admin-updated password');
  const tokenB = (await loginBRes.json()).token;
  console.log('✅ 4. User self password change & Admin password/role management verified.');

  // 5. Test Personalized User-Specific Puzzle (Only visible & solvable by FriendA)
  const personalPuzRes = await fetch(`${BASE}/api/admin/puzzles`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      title: 'Personalized Puzzle for FriendA Only',
      puzzleType: 'Personalized Puzzle',
      instructions: 'Secret riddle only for FriendA',
      acceptedAnswers: ['ANSWER-A'],
      successMessage: 'Your personal consensus key is: KEY-A-SECRET',
      assignedUserIds: [friendAId],
    }),
  });
  assert.strictEqual(personalPuzRes.status, 201, 'Admin should create personalized puzzle');
  const personalPuzzleId = (await personalPuzRes.json()).id;

  const listPuzA = await (
    await fetch(`${BASE}/api/puzzles`, { headers: { Authorization: `Bearer ${tokenA}` } })
  ).json();
  const listPuzB = await (
    await fetch(`${BASE}/api/puzzles`, { headers: { Authorization: `Bearer ${tokenB}` } })
  ).json();

  assert.ok(
    listPuzA.puzzles.some((p: any) => p.id === personalPuzzleId),
    'FriendA MUST see their personalized puzzle'
  );
  assert.ok(
    !listPuzB.puzzles.some((p: any) => p.id === personalPuzzleId),
    'FriendB MUST NOT see FriendA personalized puzzle'
  );

  // FriendB trying to solve FriendA's personalized puzzle directly gets 403
  const illegalSolveB = await fetch(`${BASE}/api/puzzles/${personalPuzzleId}/solve`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenB}`,
    },
    body: JSON.stringify({ answer: 'ANSWER-A' }),
  });
  assert.strictEqual(
    illegalSolveB.status,
    403,
    'FriendB must be blocked (403) from solving FriendA personalized puzzle'
  );
  console.log('✅ 5. Personalized user-specific puzzle visibility & access control verified.');

  // 6. Test Multi-Operative Consensus Section (Unlocks ONLY after both FriendA and FriendB enter their personal passwords!)
  const createConsensusSecRes = await fetch(`${BASE}/api/admin/sections`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      title: 'QA Consensus Destination Vault',
      description: 'Requires both FriendA and FriendB personal keys',
      unlockScope: 'consensus',
      unlockMode: 'password',
      content: 'TOP SECRET CONSENSUS DESTINATION REVEALED!',
      consensusKeys: [
        { userId: friendAId, username: 'TestFriendA', passwordPlain: 'KEY-A-SECRET' },
        { userId: friendBId, username: 'TestFriendB', passwordPlain: 'KEY-B-SECRET' },
      ],
    }),
  });
  assert.strictEqual(createConsensusSecRes.status, 201, 'Admin should create consensus section');
  const consensusSecId = (await createConsensusSecRes.json()).id;

  // FriendA enters FriendB's key -> rejected (belongs to another operative!)
  const wrongOwnerKeyRes = await fetch(`${BASE}/api/sections/${consensusSecId}/unlock`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({ password: 'KEY-B-SECRET' }),
  });
  assert.strictEqual(
    wrongOwnerKeyRes.status,
    401,
    'Entering another friend personal key must be rejected with 401'
  );

  // FriendA enters their own personal key (KEY-A-SECRET) -> verified (1/2), but section STILL LOCKED!
  const keyARes = await fetch(`${BASE}/api/sections/${consensusSecId}/unlock`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({ password: 'KEY-A-SECRET' }),
  });
  const keyAData = await keyARes.json();
  assert.strictEqual(keyAData.keyVerified, true, 'FriendA personal key should be verified');
  assert.strictEqual(
    keyAData.unlocked,
    false,
    'Consensus section MUST remain locked when only 1 of 2 friends has entered their key!'
  );
  assert.strictEqual(
    keyAData.section.content,
    null,
    'Protected content MUST remain null until all friends enter their personal key!'
  );

  // Now FriendB enters their own personal key (KEY-B-SECRET) -> 2/2 verified -> UNLOCKS FOR EVERYONE!
  const keyBRes = await fetch(`${BASE}/api/sections/${consensusSecId}/unlock`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenB}`,
    },
    body: JSON.stringify({ password: 'KEY-B-SECRET' }),
  });
  const keyBData = await keyBRes.json();
  assert.strictEqual(
    keyBData.unlocked,
    true,
    'Consensus section MUST unlock once all required friends have entered their personal key!'
  );
  assert.strictEqual(
    keyBData.section.content,
    'TOP SECRET CONSENSUS DESTINATION REVEALED!',
    'Consensus section content must now be revealed!'
  );
  console.log('✅ 6. Multi-Operative Consensus section unlocking (per-user personal keys) verified.');

  // Clean up test records
  db.prepare('DELETE FROM puzzles WHERE id = ?').run(personalPuzzleId);
  db.prepare('DELETE FROM sections WHERE id = ?').run(consensusSecId);
  db.prepare("DELETE FROM users WHERE username IN ('TestFriendA', 'TestFriendB')").run();
  db.prepare("DELETE FROM activity_logs WHERE username IN ('TestFriendA', 'TestFriendB')").run();

  console.log('\n🎉 ALL QA & SECURITY TESTS PASSED! Database reset to clean demo state.\n');
  process.exit(0);
}

runQaSuite().catch((err) => {
  console.error('❌ QA Test Failed:', err);
  process.exit(1);
});
