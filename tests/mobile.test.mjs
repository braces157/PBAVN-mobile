import assert from 'node:assert/strict';
import test from 'node:test';
import { directory, displayName, readableEvent, searchPlayers, savedPlayers, togglePlayer } from '../src/data/players.ts';
import { mergeMatches, reminderAt, worldSchedule, upcoming } from '../src/data/scoreboard.ts';

const directoryRows = directory.parse({
  rows: [{ c: '23', e: 'Đức Minh', k: '득민', l: 'PBA1', n: 'VN' }],
  umbPlayers: [{ id: 23, nameEn: 'Quyet Chien TRAN', nameKo: '트란 퀴엣 치엔', nick: 'Q.C. TRAN', subtitle: 'UMB' }],
});
const [fixture] = upcoming.parse({ matches: [{
  iso: '2026-12-13', clock: '11:30', round: 'Final', href: '/fixtures',
  sides: [{ name: 'A', memCode: '23' }, { name: 'B', memCode: '22' }],
}] });

test('Vietnamese search ignores accents and word order, Korean aliases stay searchable', () => {
  assert.equal(searchPlayers(directoryRows, 'Trần Quyết Chiến', 'All')[0].id, 'umb:23');
  assert.equal(searchPlayers(directoryRows, 'minh duc', 'PBA')[0].id, 'pba:23');
  assert.equal(searchPlayers(directoryRows, '트란', 'UMB')[0].id, 'umb:23');
  assert.equal(searchPlayers(directoryRows, 'minh', 'UMB').length, 0);
});

test('screen labels keep circuit abbreviations and clean tournament names', () => {
  assert.equal(displayName('Quyet Chien TRAN'), 'Quyet Chien Tran');
  assert.equal(displayName('LPBA · TBD'), 'LPBA · TBD');
  assert.equal(readableEvent('HURGHADA World Cup 3-Cushion 2026'), 'Hurghada World Cup 2026');
  assert.equal(readableEvent('PBA World Championship'), 'PBA World Championship');
});

test('saved profiles survive serialization without carrying scores or colliding across tours', () => {
  const first = togglePlayer([], fixture.sides[0]);
  assert.deepEqual(Object.keys(JSON.parse(JSON.stringify(first[0]))).sort(), ['id', 'name']);
  const both = togglePlayer(first, directoryRows[0]);
  const reloaded = savedPlayers.parse(JSON.parse(JSON.stringify(both)));
  assert.deepEqual(reloaded.map(p => p.id), ['umb:23', 'pba:23']);
  assert.equal(togglePlayer(reloaded, directoryRows[1])[0].id, 'umb:23');
  assert.equal(togglePlayer(first, { id: '', name: 'TBD' }), first);
});

test('reminders are fifteen minutes early or at kickoff when already inside the window', () => {
  assert.equal(reminderAt(fixture, fixture.start - 3600000), fixture.start - 900000);
  assert.equal(reminderAt(fixture, fixture.start - 5000), fixture.start);
  assert.equal(reminderAt(fixture, fixture.start), null);
  assert.equal(reminderAt({ ...fixture, start: null }, 0), null);
  assert.equal(reminderAt({ ...fixture, state: 'final' }, 0), null);
});

test('a live PBA card supersedes its scheduled copy even when side order changes', () => {
  const live = { ...fixture, id: 'match-100', state: 'live', sides: [...fixture.sides].reverse() };
  const other = { ...fixture, id: 'other', sides: [{ id: '' }, { id: '' }] };
  assert.deepEqual(mergeMatches([live], [fixture, other]), [live, other]);
});

test('UMB results preserve winning side and scheduled scores are unknown', () => {
  const game = {
    gameNo: 22, matchNo: 98, stageName: 'FINAL-2', status: 'FINISHED',
    kickoffIso: '2026-12-13T12:00:00Z', players: [
      { playerNo: 23, nameEn: 'A', score: 50, result: 'WIN', average: 2.0, highRun1: 11 },
      { playerNo: 26, nameEn: 'B', score: 42, result: 'LOSE', average: 1.68, highRun1: 6 },
    ],
  };
  const rows = worldSchedule.parse({
    reachable: true, scheduleMatches: [], todayMatches: [
      game, { ...game, matchNo: 100, status: 'READY' }, { ...game, matchNo: 101, status: 'CANCELLED' },
    ],
  });
  assert.equal(rows.length, 2);
  assert.equal(rows[0].sides[0].won, true);
  assert.equal(rows[0].sides[0].id, 'umb:23');
  assert.equal(rows[1].sides[0].points, null);
  assert.deepEqual(mergeMatches([], rows).map(m => m.state), ['scheduled', 'final']);
});
