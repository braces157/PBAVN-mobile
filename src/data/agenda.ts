import type { Scorecard } from './scoreboard';

export type Fixture = { at:number; id:string; title:string; tour:string; favorite:boolean };
export const dayOf = (at:number) => new Date(at).toDateString();

export function agenda(matches:Scorecard[], ids:Set<string>, now:number): Fixture[] {
  return matches.flatMap(m => m.state === 'scheduled' && m.start && m.start > now ? [{
    at:m.start, id:m.id, title:m.sides.map(p => p.name).join(' vs '), tour:m.tour,
    favorite:m.sides.some(p => ids.has(p.id)),
  }] : []).sort((a,b) => Number(b.favorite) - Number(a.favorite) || a.at - b.at);
}

export function daily(fixtures:Fixture[], now:number, reserved:number[]) {
  const days = new Set(reserved.map(dayOf));
  return fixtures.filter(f => {
    const day = dayOf(f.at);
    if (!f.favorite || f.at <= now || f.at > now + 7 * 86400_000 || days.has(day)) return false;
    days.add(day);
    return true;
  });
}
