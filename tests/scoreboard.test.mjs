import assert from 'node:assert/strict';
import test from 'node:test';
import { kickoff, pba, umb, upcoming } from '../src/data/scoreboard.ts';

const match = {
  key: 'match-11',
  pstCode: '11',
  circuit: 'LPBA1',
  latestSet: { setNo: 3 },
  activeSide: 1,
  sides: [
    { name: 'A', points: null, setsWon: 1 },
    { name: 'B', points: 0, setsWon: 1 },
  ],
};

test('idle and unreachable terminals produce different states', () => {
  for (const [schema, key] of [[pba, 'matches'], [umb, 'tables']]) {
    assert.deepEqual(schema.parse({ reachable: true, [key]: [] }), []);
    assert.throws(() => schema.parse({ reachable: false, [key]: [] }));
    assert.throws(() => schema.parse({ reachable: true }));
  }
});

test('score changes preserve identity and distinguish a missing score from zero', () => {
  const feed = { reachable: true, matches: [structuredClone(match)] };
  const [first] = pba.parse(feed);
  assert.equal(first.label, 'LPBA');
  assert.equal(first.tour, 'LPBA');
  assert.deepEqual(first.sides.map(side => side.points), [null, 0]);
  assert.equal(first.sides[1].active, true);
  feed.matches[0].sides[1].points = 2;
  const [next] = pba.parse(feed);
  assert.equal(next.id, first.id);
  assert.equal(next.sides[1].points, 2);
  assert.equal(first.sides[1].points, 0);
});

test('team results use games won and do not link to an empty scorecard', () => {
  const team = { ...match, pstCode: '', fixtureScore: [2, 0] };
  const [card] = pba.parse({ reachable: true, matches: [team] });
  assert.equal(card.series, 'Games');
  assert.equal(card.tour, 'Team League');
  assert.deepEqual(card.sides.map(side => side.wins), [2, 0]);
  assert.equal(card.path, '/live');
});

test('UMB includes paused tables and skips tables scheduled for later', () => {
  const table = {
    tableNo: 3, innings: 12, matchNo: 71, gameNo: 40,
    players: [{ name: 'A', score: 11, isCurrent: true }, { name: 'B', score: 9, isCurrent: false }],
  };
  const tables = ['playing', 'scheduled', 'paused', 'unknown'].map(status => ({ ...table, status }));
  const cards = umb.parse({ reachable: true, tables });
  assert.deepEqual(cards.map(card => card.paused), [false, true]);
  assert.equal(cards[0].path, '/umb/matches/71?game=40');
  assert.equal(cards[0].sides[0].points, 11);
});

test('Korean fixture times convert across midnight and unpublished times stay unknown', () => {
  assert.equal(kickoff('2026-12-13', '0:30'), Date.parse('2026-12-12T15:30:00Z'));
  const [fixture] = upcoming.parse({ matches: [{
    iso: '2026-12-13', clock: '', round: 'Final', href: '/schedule', sides: [{ name: 'A' }, { name: '' }],
  }] });
  assert.equal(fixture.start, null);
  assert.equal(fixture.sides[1].name, 'TBD');
});
