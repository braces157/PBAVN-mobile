// Exercise Expo's production web output at phone sizes without a server or upstream data.
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import assert from 'node:assert/strict';
import { exploreFlows } from './explore-flows.mjs';

const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
].find(path => path && existsSync(path));
const start = new Date(Date.now() + 2 * 3600_000 + 9 * 3600_000).toISOString();
const fixture = {
  iso: start.slice(0, 10), clock: start.slice(11, 16), round: 'Semi-final', href: '/fixtures',
  sides: [{ name: 'Capak', memCode: 'M1', nation: 'TR' }, { name: 'Martinez', memCode: 'M2', nation: 'ES' }],
};
const worldPlayers = [
  { playerNo: 10, nameEn: 'Quyet Chien Tran', result: 'WIN', score: 50, average: 1.85, highRun1: 9 },
  { playerNo: 20, nameEn: 'Torbjorn Blomdahl', result: 'LOSE', score: 37, average: 1.42, highRun1: 6 },
];
const feeds = {
  '/api/mobile/schedule': {title:'Daily schedule',sections:[]},
  '/api/mobile/schedule?day=latest': {title:'Daily schedule',sections:[]},
  '/api/live': { reachable: true, matches: [] },
  '/api/umb/live?mode=poll': { reachable: true, tables: [] },
  '/api/upcoming': { matches: [fixture, {
    ...fixture, round: 'Final', clock: '', sides: [{ name: 'TBD' }, { name: 'TBD' }],
  }] },
  '/api/umb/live': { reachable: true, todayMatches: [], scheduleMatches: [{
    matchNo: 100, gameNo: 12, stageName: 'FINAL-2', status: 'FINISHED', players: worldPlayers,
    titleEn: 'World Cup 3-Cushion', kickoffIso: new Date(Date.now() - 86400_000).toISOString(),
  }] },
  '/api/search-index': {
    rows: [
      { c: 'M1', e: 'Can CAPAK', k: '', l: 'PBA1' },
      { c: 'M3', e: 'Test Lee', k: '', l: 'LPBA1' },
      { c: 'M0020031', e: 'Yu-na Lee', k: '', l: '' },
    ],
    umbPlayers: worldPlayers.map(p => ({
      id: p.playerNo, nameEn: p.nameEn, nameKo: '', nick: '', subtitle: 'UMB',
    })),
  },
};
const root = resolve('web-build');
const browser = await chromium.launch({ executablePath, headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  page.setDefaultTimeout(6500);
  const errors = [];
  page.on('pageerror', error => { errors.push(error.message); console.error(error.message); });
  let offline = false;
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'app.test') {
      const path = resolve(root, route.request().isNavigationRequest() ? 'index.html' : decodeURIComponent(url.pathname).slice(1));
      assert.ok(path.startsWith(root + sep));
      if (existsSync(path)) return route.fulfill({ path });
    }
    if (offline) return route.abort();
    const json = feeds[url.pathname + url.search];
    if (json) return route.fulfill({ json, headers: { 'Access-Control-Allow-Origin': '*' } });
    return route.abort();
  });

  const text = name => page.getByText(name, { exact: true }).and(page.locator(':not([inert] *)')).last();
  const button = name => page.getByRole('button', { name, exact: true }).and(page.locator(':not([inert] *)')).last();
  const choose = async name => {
    await button('Choose competition').click();
    await button(name).click();
    await button('Close picker').waitFor({ state: 'hidden' });
  };
  const shot = async name => {
    if (process.env.PBA_SCREENSHOTS) {
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => document.getAnimations().every(animation =>
        animation.playState !== 'running' || animation.effect?.getTiming().iterations === Infinity));
      await page.screenshot({ path: join(root, name + '.png') });
    }
  };
  await page.goto('https://app.test/');
  await text('UP NEXT').waitFor();
  await text('Latest results').waitFor();
  await shot('home');
  offline = true;
  await page.reload();
  await text('Showing saved schedule data · Pull to refresh').waitFor();
  await text('Torbjorn Blomdahl').waitFor();
  await text('UP NEXT').waitFor({ state:'hidden' });
  offline = false;
  await page.reload();
  await text('UP NEXT').waitFor();
  await text('Showing saved schedule data · Pull to refresh').waitFor({ state:'hidden' });
  const tournament = page.getByRole('button', { name: /World Cup 3-Cushion/ }).and(page.locator(':not([inert] *)'));
  await tournament.click();
  await text('Torbjorn Blomdahl').waitFor({ state: 'hidden' });
  await tournament.click();
  await text('Torbjorn Blomdahl').waitFor();
  await button('Choose match date').click();
  await text('Match dates').waitFor();
  await shot('dates');
  await page.getByRole('button', { name: /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)/ }).first().click();
  await text('UP NEXT').waitFor({ state: 'hidden' });
  await text('Torbjorn Blomdahl').waitFor();
  await button('Choose match date').click();
  await button('All dates').click();
  await text('UP NEXT').waitFor();
  await button('Live').click();
  await text('No matches in play').waitFor();
  await shot('quiet');
  await button('Choose competition').click();
  await button('Team League').waitFor();
  await shot('competitions');
  await button('LPBA').click();
  await text('No matches in play').waitFor();
  await button('All').click();
  await text('LPBA Tour').waitFor();
  await text('LPBA calendar').waitFor();
  await button('See all LPBA players').waitFor();
  await shot('lpba-break');
  await button('See all LPBA players').click();
  await text('Yu-na Lee').waitFor();
  await page.getByPlaceholder('Name or country code').fill('Orie Hida');
  await text('Orie Hida').waitFor();
  await text('1 player').waitFor();
  await choose('Team League');
  await text('Orie Hida').waitFor();
  await text('1 player').waitFor();
  await button('Clear search').click();
  await page.getByRole('tab', { name: 'Matches' }).click();
  await page.waitForURL('https://app.test/');
  await choose('Team League');
  await text('Team fixtures').waitFor();
  await choose('PBA');
  await text('Capak').click();
  await button('Follow Capak').click();
  await button('Unfollow Capak').waitFor();
  await shot('detail');
  await button('Back').click();
  await text('Following').click();
  await text('Capak').waitFor();
  await page.reload();
  await text('Capak').waitFor();
  await page.getByRole('tab', { name: 'Players' }).click();
  await choose('LPBA');
  await text('Test Lee').waitFor();
  await text('Yu-na Lee').waitFor();
  await choose('PBA');
  await text('1 player').waitFor();
  await text('Test Lee').waitFor({ state: 'hidden' });
  await choose('All competitions');
  await page.getByPlaceholder('Name or country code').fill('Trần Quyết Chiến');
  await text('1 player').waitFor();
  await button('Follow Quyet Chien Tran').click();
  await button('Unfollow Quyet Chien Tran').waitFor();
  await shot('players');
  await page.getByRole('tab', { name: 'Following' }).click();
  await page.waitForURL('**/following');
  await button('Quyet Chien Tran').click();
  await text('UP NEXT').waitFor({ state: 'hidden' });
  await button('Quyet Chien Tran').click();
  await text('UP NEXT').waitFor();
  await shot('following');
  const result = page.getByRole('button', { name: /Quyet Chien Tran.*Torbjorn Blomdahl/ })
    .and(page.locator(':not([inert] *)'));
  await result.click();
  await text('1.850').waitFor();
  await button('Quyet Chien Tran profile').click();
  await text('Player profile').waitFor();
  await button('Back').click();
  await text('1.850').waitFor();
  await button('Unfollow Quyet Chien Tran').click();
  await button('Back').click();
  await text('Capak').waitFor();
  await result.waitFor({ state: 'hidden' });

  feeds['/api/live'].matches.push({
    key: 'match-11', pstCode: '11', latestSet: { setNo: 2 }, activeSide: 1,
    sides: fixture.sides.map((player, i) => ({ ...player, points: 8 + i, setsWon: i })),
  });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('https://app.test/');
  await text('LIVE').waitFor();
  await text('Latest results').waitFor();
  assert.equal(await page.getByText('Capak', { exact: true }).count(), 1);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  const tab = await text('Following').boundingBox();
  assert.ok(tab && tab.y + tab.height <= 640, 'Tab labels should fit the screen');
  await shot('live');
  feeds['/api/live'].matches[0].sides[0].name = 'Alexandros Papadopoulos';
  feeds['/api/live'].matches[0].sides[1].name = 'Nguyễn Thị Phương Anh';
  feeds['/api/live'].matches[0].sides[0].points = 11;
  await button('Refresh matches').click();
  await text('11–9').waitFor();
  await shot('long-names');
  await text('11–9').click();
  await text('Alexandros Papadopoulos').waitFor();
  await shot('long-detail');
  await button('Back').click();
  feeds['/api/live'].reachable = false;
  await button('Refresh matches').click();
  await page.getByText(/Couldn’t update PBA scores/).waitFor();
  await text('Cached').waitFor();
  await text('Last known scores').waitFor();
  await shot('outage');
  feeds['/api/live'].reachable = true;
  await page.getByText(/Couldn’t update PBA scores/).click();
  await text('LIVE').waitFor();
  await text('Cached').waitFor({ state: 'hidden' });
  feeds['/api/upcoming'].matches.push({
    ...fixture, href: '/fixtures?seq=tour2026051309394944',
    sides: [{ name: 'Test Lee', memCode: 'M3' }, { name: 'Test Kim', memCode: 'M4' }],
  });
  await button('Refresh matches').click();
  await choose('LPBA');
  await text('Test Lee').waitFor();
  await text('Alexandros Papadopoulos').waitFor({ state: 'hidden' });
  feeds['/api/live'].matches.push({
    key: 'lpba-12', pstCode: '12', circuit: 'LPBA1', latestSet: { setNo: 1 },
    sides: feeds['/api/upcoming'].matches.at(-1).sides.map((p, i) => ({ ...p, points: i + 1, setsWon: 0 })),
  });
  await button('Refresh matches').click();
  await text('LPBA  ·  Set 1').waitFor();
  assert.equal(await page.getByText('Test Lee', { exact: true }).count(), 1);
  await shot('lpba-live');
  await text('Test Lee').click();
  await text('Match centre').waitFor();
  await button('Follow Test Lee').click();
  await button('Back').click();
  await page.getByRole('tab', { name: 'Following' }).click();
  await text('Test Lee').waitFor();
  feeds['/api/live'].matches.push({
    key: 'team-1', pstCode: '', latestSet: { setNo: 3 }, fixtureScore: [2, 0],
    sides: ['Blue Club', 'Red Club'].map(name => ({ name, points: 7, setsWon: 0 })),
  });
  await page.goto('https://app.test/');
  await choose('Team League');
  await button('Live').click();
  await text('Blue Club').waitFor();
  await text('Test Lee').waitFor({ state: 'hidden' });
  await shot('team-live');
  await choose('LPBA');
  await text('Test Lee').waitFor();
  await text('Blue Club').waitFor({ state: 'hidden' });
  await choose('PBA');
  await text('Alexandros Papadopoulos').waitFor();
  await text('Test Lee').waitFor({ state: 'hidden' });
  feeds['/api/live'] = { reachable: true, matches: [] };
  feeds['/api/umb/live'].scheduleMatches = [];
  feeds['/api/upcoming'].matches = [];
  await page.setViewportSize({ width: 430, height: 932 });
  await page.goto('https://app.test/');
  await text('No matches published').waitFor();
  await shot('empty');
  await exploreFlows({page,feeds,button,text,shot});
  assert.deepEqual(errors, []);
  console.log('Passed competition picker, LPBA and Team League, date, follow and profile flows, live updates, long names, outages and quiet days.');
} finally {
  await browser.close();
}
