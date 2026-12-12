import { writeFile } from 'node:fs/promises';

async function get(path) {
  const response = await fetch('https://www.pbatour.org/en/' + path, {
    headers: { 'X-Requested-With': 'XMLHttpRequest', Referer: 'https://www.pbatour.org/en/index' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(path + ' returned ' + response.status);
  const data = await response.json();
  const rows = data.list ?? data.result?.list;
  if (!rows?.length) throw new Error('No rows from ' + path);
  return rows;
}

function iso(date) {
  if (!date?.year || !date.monthValue || !date.dayOfMonth) return null;
  return new Date(Date.UTC(date.year, date.monthValue - 1, date.dayOfMonth)).toISOString().slice(0, 10);
}

// The fixture feed may carry only an event ID before a draw is published.
const [list, [season]] = await Promise.all([get('tournament/schedule/ajax/list'), get('teamLeague/ajax/season')]);
const events = list.filter(row => ['LPBA1', 'TLG'].includes(row.LEAGUE_GUBUN)).map(row => ({
  id: row.SEQ, tour: row.LEAGUE_GUBUN === 'TLG' ? 'Team League' : 'LPBA', name: row.TITLE_EN || row.TITLE,
  start: iso(row.MATCH_START_DATE), end: iso(row.MATCH_END_DATE),
})).filter(event => /^tour\d+$/.test(event.id) && event.name && event.start && event.end)
  .sort((a, b) => a.start.localeCompare(b.start));

const query = new URLSearchParams({
  seasonCode1: season.시즌코드, leagueCode1: String(season.리그코드), roundCode1: '0', langCode: 'en',
});
const stats = await get('teamLeague/stats/ajax/seasonPlayer?' + query);
const clubs = Object.fromEntries(stats.filter(p => /^M\d+$/.test(p.선수코드))
  .map(p => [p.선수코드, p.팀명 || null]).sort(([a], [b]) => a.localeCompare(b)));
if (new Set(events.map(e => e.tour)).size !== 2 || !Object.keys(clubs).length) {
  throw new Error('Incomplete competition data. Keeping the previous snapshot.');
}
const data = { season: season.시즌명, clubs, events };
await writeFile(new URL('../src/data/competitions.json', import.meta.url), JSON.stringify(data, null, 2) + '\n');
console.log('Updated ' + events.length + ' events and ' + Object.keys(clubs).length + ' Team League players.');
