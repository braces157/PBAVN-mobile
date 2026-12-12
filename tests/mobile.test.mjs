import assert from 'node:assert/strict';
import test from 'node:test';
import { directory, displayName, profile, readableEvent, searchPlayers, savedPlayers, togglePlayer } from '../src/data/players.ts';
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

test('LPBA has a separate directory and keeps PBA profile IDs across saved follows', () => {
  const catalog = directory.parse({ rows: [
    { c: 'M1', e: 'A Lee', k: '', l: 'LPBA1' },
    { c: 'M2', e: 'B Lee', k: '', l: 'PBA1' },
    { c: 'M3', e: 'C Lee', k: '', l: 'LPBA9' },
  ], umbPlayers: [] });
  const women = searchPlayers(catalog, 'lee', 'LPBA');
  assert.deepEqual(women.map(p => p.id), ['pba:M1', 'pba:M3']);
  assert.deepEqual(searchPlayers(catalog, '', 'PBA').map(p => p.id), ['pba:M2']);
  const saved = savedPlayers.parse(JSON.parse(JSON.stringify(togglePlayer([], women[0]))));
  assert.equal(saved[0].tour, 'LPBA');
  assert.equal(profile(saved[0]), '/players/M1');
  assert.deepEqual(togglePlayer([{ id: 'pba:M1', name: 'A' }], women[0]), []);
});

test('published LPBA fixtures are replaced when the same players go live', () => {
  const [scheduled] = upcoming.parse({ matches: [{
    iso: '2026-12-12', clock: '18:00', round: 'Final', href: '/fixtures', league: 'LPBA1',
    sides: [{ name: 'A', memCode: 'M1' }, { name: 'B', memCode: 'M2' }],
  }] });
  assert.equal(scheduled.tour, 'LPBA');
  assert.equal(scheduled.label, 'LPBA');
  const live = { ...scheduled, state: 'live', id: 'live-final' };
  assert.deepEqual(mergeMatches([live], [scheduled]), [live]);
});

test('Team League membership is independent of the player’s individual circuit', () => {
  const catalog = directoryRows.map(row => row.id === 'pba:23' ? { ...row, tour: 'LPBA', club: 'Blue Club' } : row);
  assert.equal(searchPlayers(catalog, '', 'Team League')[0].id, 'pba:23');
  assert.equal(searchPlayers(catalog, '', 'LPBA')[0].id, 'pba:23');
  assert.equal(searchPlayers(catalog, '', 'PBA').length, 0);
  const [team] = upcoming.parse({ matches: [{
    iso: '2027-01-16', clock: '13:00', round: 'Team League', href: '/teams/matches/100?season=2026',
    sides: [{ name: 'Blue Club' }, { name: 'Red Club' }],
  }] });
  assert.equal(team.tour, 'Team League');
  assert.equal(team.detail, '');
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
