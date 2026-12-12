import catalog from './portraits.json';
import calendar from './competitions.json';
import { displayName, fold, readableEvent, type DirectoryPlayer } from './players';
import type { Player, Scorecard } from './scoreboard';

const roster: Record<string, string[]> = catalog;
const events = new Map(calendar.events.map(event => [event.id, event.tour]));
const clubs: Record<string, string | null> = calendar.clubs;

export function enrichPlayer<T extends Player>(player: T): T {
  const entry = player.id.startsWith('pba:') ? roster[player.id.slice(4)] : undefined;
  if (!entry) return { ...player, name: displayName(player.name) };
  const [full, country, league, path] = entry;
  return {
    ...player,
    tour: player.tour ?? (league.startsWith('LPBA') ? 'LPBA' : 'PBA'),
    name: displayName(full || player.name),
    nation: player.nation || country,
    photo: player.photo || (path ? '/api/photo?src=' + encodeURIComponent(path) + '&w=256&v=3' : null),
  };
}

function enrichDirectory(player: DirectoryPlayer): DirectoryPlayer {
  const meta = enrichPlayer(player);
  const code = meta.id.startsWith('pba:') ? meta.id.slice(4) : '';
  const league = roster[code]?.[2];
  const club = clubs[code] === null ? 'Team League' : clubs[code];
  const label = meta.tour === 'LPBA' ? 'LPBA' : league === 'PBA2' ? 'Dream Tour' :
    league === 'PBA3' ? 'Challenge Tour' : 'PBA';
  const subtitle = meta.subtitle.replace(/^PBA/, label);
  return { ...meta, subtitle, club, search: [meta.search, fold(meta.nation ?? ''), meta.tour?.toLowerCase(), fold(club ?? '')].join(' ') };
}

export function completeDirectory(rows: DirectoryPlayer[]) {
  const result = rows.map(enrichDirectory);
  const seen = new Set(rows.map(p => p.id));
  for (const [code, [name, nation, league]] of Object.entries(roster)) {
    const id = 'pba:' + code;
    if (seen.has(id) || !league.startsWith('LPBA')) continue;
    result.push(enrichDirectory({ id, name, nation, tour: 'LPBA', search: fold(name), subtitle: 'LPBA' }));
  }
  return result;
}

export function enrichMatch(match: Scorecard): Scorecard {
  const sides = match.sides.map(enrichPlayer);
  // The shared upcoming feed often omits the circuit. An event ID still works
  // when the draw has not assigned either player yet.
  const eventId = /[?&]seq=(tour\d+)/.exec(match.path)?.[1];
  let tour = match.tour;
  if (!match.circuit && tour === 'PBA') {
    const event = eventId && events.get(eventId);
    if (event === 'Team League' || event === 'LPBA') tour = event;
    else if (sides.some(side => side.tour === 'LPBA')) tour = 'LPBA';
  }
  return {
    ...match,
    tour,
    label: tour === 'UMB' ? match.label : tour,
    event: match.event && readableEvent(match.event),
    sides: sides.map(side => ({ ...side, tour })),
  };
}
