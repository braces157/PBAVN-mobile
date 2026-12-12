// Keep the client independent of PBA's slow roster request. Only public player fields
// belong here. Images are served on demand by the existing PBA Hub image proxy.
import { writeFile } from 'node:fs/promises';

const url = 'https://www.pbatour.org/en/player/search/ajax/indexList?curPage=1&pageRowSize=2000';
const response = await fetch(url, {
  signal: AbortSignal.timeout(45_000),
  headers: { 'X-Requested-With': 'XMLHttpRequest', Referer: 'https://www.pbatour.org/en/index' },
});
if (!response.ok) throw new Error('Roster returned ' + response.status);
const { list } = await response.json();
const portraits = new Map();
for (const player of list) {
  const { MemCode: code, NationCode: nation, PlayerNameEN: name, LeagueCode: league } = player;
  if (!/^M\d+$/.test(code) || !name || !/^L?PBA\d+$/.test(league)) continue;
  const path = [player.ImgURLBig, player.ImgURL].find(value =>
    /^\/players\/L?PBA\/(big|small)\/M\d+[\w-]*\.(png|jpe?g|webp)$/i.test(value));
  if (path) portraits.set(code, [name.trim(), nation || '', league, path]);
}
if (portraits.size < 1000) throw new Error('Unexpectedly small directory, preserving previous metadata.');
const lines = [...portraits].sort(([a], [b]) => a.localeCompare(b))
  .map(([code, fields]) => '  "' + code + '": ' + JSON.stringify(fields));
await writeFile(new URL('../src/data/portraits.json', import.meta.url), '{\n' + lines.join(',\n') + '\n}\n');
console.log('Updated ' + lines.length + ' player references.');
