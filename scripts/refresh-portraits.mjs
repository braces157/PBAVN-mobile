// Keep the client independent of PBA's slow roster request. Only public player fields
// belong here. Images are served on demand by the existing PBA Hub image proxy.
import { writeFile } from 'node:fs/promises';

const url = 'https://www.pbatour.org/en/player/search/ajax/indexList?curPage=1&pageRowSize=2000';
async function roster(endpoint) {
  const response = await fetch(endpoint, {
    signal: AbortSignal.timeout(45_000),
    headers: { 'X-Requested-With': 'XMLHttpRequest', Referer: 'https://www.pbatour.org/en/index' },
  });
  if (!response.ok) throw new Error('Roster returned ' + response.status);
  return (await response.json()).list;
}
// The global index is capped and can cut off the last LPBA players.
const [list, lpba] = await Promise.all([roster(url), roster(url + '&leagueCode=LPBA1')]);
if (!lpba.length) throw new Error('LPBA roster returned no players.');
const portraits = new Map();
for (const player of [...list, ...lpba]) {
  const { MemCode: code, NationCode: nation, PlayerNameEN: name, LeagueCode: league } = player;
  if (!/^M\d+$/.test(code) || !name || !/^L?PBA\d+$/.test(league)) continue;
  const path = [player.ImgURLBig, player.ImgURL].find(value =>
    /^\/players\/L?PBA\/(big|small)\/M\d+[\w-]*\.(png|jpe?g|webp)$/i.test(value));
  // Keep circuit membership even for players without a published photo.
  if (path || league.startsWith('LPBA')) portraits.set(code, [name.trim(), nation || '', league, path ?? '']);
}
if (portraits.size < 1000) throw new Error('Unexpectedly small directory, preserving previous metadata.');
const lines = [...portraits].sort(([a], [b]) => a.localeCompare(b))
  .map(([code, fields]) => '  "' + code + '": ' + JSON.stringify(fields));
await writeFile(new URL('../src/data/portraits.json', import.meta.url), '{\n' + lines.join(',\n') + '\n}\n');
console.log('Updated ' + lines.length + ' player references.');
