import { z } from 'zod';
import type { Scorecard } from './scoreboard';

const text = z.union([z.string(), z.number()]).nullish().transform(value => value == null ? '' : String(value));
const option = z.object({ label: z.string(), value: z.string() });
const filter = z.object({
  key: z.string(), label: z.string(), value: z.string(), options: z.array(option), reset: z.array(z.string()).optional(),
});
const person = { player: text, photo: text, nation: text, note: text };
const side = z.object({ ...person, name: z.string(), score: text, winner: z.boolean().optional(),
  average:z.number().nullish(), highRun:z.number().nullish() });
const row = z.object({
  ...person, title: z.string(), subtitle: text, value: text, detail: text, rank: z.coerce.number().optional(),
  to: text, image: text, at: text, sides: z.array(side).optional(), left: text, right: text,
  result:z.object({circuit:z.string(),round:z.string(),href:z.string()}).optional(),
});
const section = z.object({
  title: z.string(), rows: z.array(row), caption: text, labels: z.array(z.string()).optional(),
  kind: z.enum(['rank', 'facts', 'story', 'compare', 'innings']).optional(),
});
export const guide = z.object({
  title: z.string(), subtitle: text, image: text, hero: z.array(side).optional(),
  filters: z.array(filter).optional(), actions: z.array(z.object({ title: z.string(), to: z.string() })).optional(),
  sections: z.array(section), partial: z.boolean().optional(), empty: text, refresh: z.number().optional(), venueTimeZone: text,
});
export type Guide = z.output<typeof guide>;
export type GuideFilter = z.output<typeof filter>;
export type Entry = z.output<typeof row>;
export type Group = z.output<typeof section>;
export type Person = z.output<typeof side>;

export function completedMatches(page: Guide): Scorecard[] {
  return page.sections.flatMap(group => group.rows.flatMap((row): Scorecard[] => {
    if (!row.result || row.sides?.length !== 2) return [];
    const { circuit,round,href } = row.result;
    const tour = circuit === 'TLG' ? 'Team League' : circuit.startsWith('LPBA') ? 'LPBA' : 'PBA';
    const start = Date.parse(row.at);
    return [{
      id:'result-' + href, path:href, state:'final', tour, circuit, label:tour, paused:false,
      detail:round === tour ? '' : round, event:row.subtitle, start:Number.isFinite(start) ? start : null,
      sides:row.sides.map(p => ({
        id:p.player, name:p.name, nation:p.nation, won:p.winner, average:p.average, highRun:p.highRun,
        points:p.score && Number.isFinite(Number(p.score)) ? Number(p.score) : null,
      })),
    }];
  }));
}

// A drill-in should open on the chosen game, with the complete fixture one Back away.
export function matchView(page: Guide, target: string): Guide {
  const [topic, values] = target.split('?');
  if (topic !== 'score' && topic !== 'fixture') return page;
  const control = page.filters?.find(f => f.key === 'set');
  if (!control) return page;
  const overview = page.sections[0];
  const selected = new URLSearchParams(values).get('set');
  const game = overview?.rows.find(row => new URLSearchParams(row.to.split('?')[1]).get('set') === selected);
  const team = topic === 'fixture';
  if (!selected || !game?.sides) {
    const sections = page.sections.slice(0,team ? 1 : 2);
    if (!team && overview) sections[0] = { ...overview,labels:page.hero?.map(p => p.name) };
    return { ...page, filters: [], sections };
  }
  const hero = game.sides.map((p,i) => team ? p : {
    ...page.hero?.[i], ...p, player:page.hero?.[i]?.player || p.player,
    nation:page.hero?.[i]?.nation || p.nation, photo:page.hero?.[i]?.photo || p.photo,
  });
  const breakdown = page.sections.slice(team ? 1 : 2);
  const chart = breakdown.find(s => s.kind === 'innings');
  return {
    ...page, title:game.title, subtitle:game.subtitle, hero, actions:[],
    sections: [
      ...(chart ? [{...chart,title:'Innings',labels:hero.map(p => p.name)}] : []),
      ...breakdown.filter(s => s !== chart),
    ], empty:'Innings have not been published for this selection.',
  };
}

// The closing player can finish before the opponent returns to the table.
export function scoreSeries(rows: Entry[]) {
  let left = 0, right = 0;
  return rows.map(row => {
    if (row.left && Number.isFinite(Number(row.left))) left = Number(row.left);
    if (row.right && Number.isFinite(Number(row.right))) right = Number(row.right);
    return { left, right };
  });
}

export function changeFilter(target: string, control: GuideFilter, value: string) {
  const [topic, values] = target.split('?');
  const query = new URLSearchParams(values);
  for (const key of control.reset ?? []) query.delete(key);
  query.set(control.key, value);
  return topic + '?' + query.toString();
}

export function addDay(day: string, days: number) {
  return new Date(Date.parse(day + 'T12:00:00Z') + days * 86400000).toISOString().slice(0, 10);
}

export function monthGrid(iso: string, offset = 0) {
  const [year,month] = iso.split('-').map(Number);
  const start = new Date(Date.UTC(year,month - 1 + offset,1));
  const first = start.toISOString().slice(0,10);
  const count = new Date(Date.UTC(year,month + offset,0)).getUTCDate();
  const leading = (start.getUTCDay() + 6) % 7;
  const days = Array.from({length:Math.ceil((leading + count) / 7) * 7}, (_,i) =>
    i < leading || i >= leading + count ? null : addDay(first,i-leading));
  return {first,days};
}

export function kstToday(now = Date.now()) {
  return new Date(now + 9 * 3600000).toISOString().slice(0, 10);
}

export function guidePath(target: string) {
  if (!/^[a-z-]+(?:\?[^#]*)?$/.test(target)) throw new Error('Invalid destination');
  return '/api/mobile/' + target;
}
