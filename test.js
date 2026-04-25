#!/usr/bin/env node
/**
 * DWCS Pre-Event System Test
 * Run: node test.js
 * Requires: backend running on :4000
 */

const BASE = process.env.API_URL || 'http://localhost:4000';
let passed = 0;
let failed = 0;
let adminToken = '';

const c = {
  green:  '\x1b[32m',
  red:    '\x1b[31m',
  yellow: '\x1b[33m',
  cyan:   '\x1b[36m',
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
};

async function req(method, path, body, token) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

function pass(label) {
  passed++;
  console.log(`  ${c.green}✓${c.reset} ${label}`);
}

function fail(label, detail) {
  failed++;
  console.log(`  ${c.red}✗${c.reset} ${label}`);
  if (detail) console.log(`    ${c.red}${detail}${c.reset}`);
}

function section(title) {
  console.log(`\n${c.cyan}${c.bold}▶ ${title}${c.reset}`);
}

async function run() {
  console.log(`\n${c.yellow}${c.bold}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${c.reset}`);
  console.log(`${c.yellow}${c.bold}  DWCS Pre-Event System Test${c.reset}`);
  console.log(`${c.yellow}${c.bold}  Target: ${BASE}${c.reset}`);
  console.log(`${c.yellow}${c.bold}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${c.reset}`);

  // ── 1. Health ──────────────────────────────────────────────────────────────
  section('Health Check');
  try {
    const { status, data } = await req('GET', '/health');
    if (status === 200 && data.db === 'connected') {
      pass(`Backend healthy (${data.teams} teams, round ${data.round})`);
    } else {
      fail('Health check failed', JSON.stringify(data));
    }
  } catch (e) {
    fail('Cannot reach backend — is it running?', e.message);
    console.log(`\n${c.red}  Aborting — backend unreachable.${c.reset}\n`);
    process.exit(1);
  }

  // ── 2. Auth ────────────────────────────────────────────────────────────────
  section('Authentication');

  // Admin login
  const adminLogin = await req('POST', '/api/auth/login', {
    email: 'admin@dwcs.live', password: 'admin123',
  });
  if (adminLogin.status === 200 && adminLogin.data.token) {
    adminToken = adminLogin.data.token;
    pass(`Admin login → role: ${adminLogin.data.user.role}`);
  } else {
    fail('Admin login failed', JSON.stringify(adminLogin.data));
  }

  // Judge login
  const judgeLogin = await req('POST', '/api/auth/login', {
    email: 'judge1@dwcs.live', password: 'judge123',
  });
  if (judgeLogin.status === 200) {
    pass(`Judge login → role: ${judgeLogin.data.user.role}`);
  } else {
    fail('Judge login failed');
  }

  // Bad password
  const badLogin = await req('POST', '/api/auth/login', {
    email: 'admin@dwcs.live', password: 'wrong',
  });
  if (badLogin.status === 401) {
    pass('Bad credentials correctly rejected (401)');
  } else {
    fail('Bad credentials not rejected');
  }

  // ── 3. Teams ───────────────────────────────────────────────────────────────
  section('Teams API');
  let firstTeamId = '';

  const teams = await req('GET', '/api/teams', null, adminToken);
  if (teams.status === 200 && Array.isArray(teams.data) && teams.data.length === 20) {
    pass(`20 dynasties loaded correctly`);
    firstTeamId = teams.data[0].id;
  } else {
    fail(`Teams load failed — expected 20, got ${teams.data?.length ?? '?'}`);
  }

  // ── 4. Leaderboard ─────────────────────────────────────────────────────────
  section('Leaderboard');
  const lb = await req('GET', '/api/scores/leaderboard', null, adminToken);
  if (lb.status === 200 && Array.isArray(lb.data)) {
    pass(`Leaderboard returns ${lb.data.length} entries`);
  } else {
    fail('Leaderboard failed');
  }

  // ── 5. Score submission ────────────────────────────────────────────────────
  section('Score Submission');
  const judgeToken = judgeLogin.data?.token;

  if (firstTeamId && judgeToken) {
    // Autosave (submitted: false)
    const save = await req('POST', '/api/scores', {
      teamId: firstTeamId, round: 1,
      strategy: 20, argument: 18, adaptability: 16, presence: 12, agendaScore: 10,
      submitted: false,
    }, judgeToken);
    if (save.status === 200) {
      pass('Autosave draft score');
    } else {
      fail('Autosave failed', JSON.stringify(save.data));
    }

    // Submit (submitted: true)
    const submit = await req('POST', '/api/scores', {
      teamId: firstTeamId, round: 1,
      strategy: 20, argument: 18, adaptability: 16, presence: 12, agendaScore: 10,
      submitted: true,
    }, judgeToken);
    if (submit.status === 200) {
      pass('Score submitted successfully');
    } else {
      fail('Score submit failed', JSON.stringify(submit.data));
    }

    // Duplicate submit blocked
    const dup = await req('POST', '/api/scores', {
      teamId: firstTeamId, round: 1,
      strategy: 20, argument: 18, adaptability: 16, presence: 12, agendaScore: 10,
      submitted: true,
    }, judgeToken);
    if (dup.status === 409) {
      pass('Duplicate submission blocked (409)');
    } else {
      fail('Duplicate submission not blocked');
    }
  } else {
    fail('Skipping score tests — missing teamId or judge token');
  }

  // ── 6. Events ──────────────────────────────────────────────────────────────
  section('Event System');

  const ravenEvt = await req('POST', '/api/events/trigger', {
    type: 'RAVEN',
    message: 'Test raven from automated test suite.',
    targetIds: firstTeamId ? [firstTeamId] : [],
    round: 1,
  }, adminToken);
  if (ravenEvt.status === 201) {
    pass(`Raven event triggered (id: ${ravenEvt.data.id?.slice(0, 8)}…)`);
  } else {
    fail('Raven trigger failed', JSON.stringify(ravenEvt.data));
  }

  const crisisEvt = await req('POST', '/api/events/trigger', {
    type: 'CRISIS',
    message: 'Test crisis from automated test suite.',
    targetIds: [],
    round: 1,
  }, adminToken);
  if (crisisEvt.status === 201) {
    pass('Crisis event triggered');
  } else {
    fail('Crisis trigger failed');
  }

  const dismiss = await req('POST', '/api/events/dismiss', null, adminToken);
  if (dismiss.status === 200) {
    pass('Events dismissed successfully');
  } else {
    fail('Event dismiss failed');
  }

  // Non-admin cannot trigger
  const judgeCannotTrigger = await req('POST', '/api/events/trigger', {
    type: 'RAVEN', message: 'Unauthorised test', targetIds: [], round: 1,
  }, judgeToken);
  if (judgeCannotTrigger.status === 403) {
    pass('Non-admin event trigger blocked (403)');
  } else {
    fail('RBAC not enforced on events');
  }

  // ── 7. Game state ──────────────────────────────────────────────────────────
  section('Game State');

  const state = await req('GET', '/api/game/state', null, adminToken);
  if (state.status === 200 && state.data.id === 'global') {
    pass(`Game state loaded (phase: ${state.data.gamePhase}, round: ${state.data.currentRound})`);
  } else {
    fail('Game state fetch failed');
  }

  const dispMode = await req('POST', '/api/game/display', { mode: 'HOUSE_VIEW' }, adminToken);
  if (dispMode.status === 200) {
    pass('Display mode changed to HOUSE_VIEW');
  } else {
    fail('Display mode change failed');
  }

  // Reset to leaderboard
  await req('POST', '/api/game/display', { mode: 'LEADERBOARD' }, adminToken);

  // ── 8. Influence override ──────────────────────────────────────────────────
  section('Score Override');
  if (firstTeamId) {
    const inf = await req('POST', `/api/teams/${firstTeamId}/influence`, { delta: 5 }, adminToken);
    if (inf.status === 200) {
      pass(`Influence adjusted (+5 → now ${inf.data.influence})`);
    } else {
      fail('Influence adjustment failed');
    }
  }

  // ── Summary ────────────────────────────────────────────────────────────────
  const total = passed + failed;
  console.log(`\n${c.yellow}${c.bold}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${c.reset}`);
  if (failed === 0) {
    console.log(`${c.green}${c.bold}  ✓ ALL ${total} TESTS PASSED — SYSTEM READY${c.reset}`);
    console.log(`${c.green}  Safe to go live. Godspeed, Game Master.${c.reset}`);
  } else {
    console.log(`${c.red}${c.bold}  ✗ ${failed} / ${total} TESTS FAILED${c.reset}`);
    console.log(`${c.red}  Fix the above before going live.${c.reset}`);
  }
  console.log(`${c.yellow}${c.bold}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${c.reset}\n`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((e) => {
  console.error('Test runner crashed:', e);
  process.exit(1);
});
