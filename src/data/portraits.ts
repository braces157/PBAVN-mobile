import catalog from './portraits.json';
import { displayName, fold, readableEvent, type DirectoryPlayer } from './players';
import type { Player, Scorecard } from './scoreboard';

const roster: Record<string, string[]> = catalog;

export function enrichPlayer<T extends Player>(player: T): T {
  const entry = player.id.startsWith('pba:') ? roster[player.id.slice(4)] : undefined;
  if (!entry) return { ...player, name: displayName(player.name) };
  const [full, country, , path] = entry;
  return {
    ...player,
    name: displayName(full || player.name),
    nation: player.nation || country,
    photo: player.photo || '/api/photo?src=' + encodeURIComponent(path) + '&w=256&v=3',
  };
}

export function enrichDirectory(player: DirectoryPlayer): DirectoryPlayer {
  const meta = enrichPlayer(player);
  const league = meta.id.startsWith('pba:') ? roster[meta.id.slice(4)]?.[2] : undefined;
  const label = league?.startsWith('LPBA') ? 'LPBA' : league === 'PBA2' ? 'Dream Tour' :
    league === 'PBA3' ? 'Challenge Tour' : 'PBA';
  const subtitle = meta.subtitle.replace(/^PBA/, label);
  return { ...meta, subtitle, search: [meta.search, fold(meta.nation ?? '')].join(' ') };
}

export function enrichMatch(match: Scorecard): Scorecard {
  const women = match.state === 'scheduled' && match.tour === 'PBA'
    && match.sides.some(side => roster[side.id.slice(4)]?.[2]?.startsWith('LPBA'));
  return {
    ...match,
    label: women ? 'LPBA' : match.label,
    event: match.event && readableEvent(match.event),
    sides: match.sides.map(enrichPlayer),
  };
}
