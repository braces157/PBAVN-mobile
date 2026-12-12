import { z } from 'zod';
import type { Player } from './scoreboard';

export function fold(text: string) {
  return text.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').normalize('NFC')
    .replace(/đ/g, 'd').replace(/[.\s,-]+/g, ' ').trim();
}

const row = z.object({
  c: z.string(), e: z.string(), k: z.string(), l: z.string(), n: z.string().nullish(), r: z.number().optional(),
});
const world = z.object({
  id: z.number(), nameEn: z.string(), nameKo: z.string(), nick: z.string(), nation: z.string().nullish(),
  photoUrl: z.string().nullish(), subtitle: z.string(), matches: z.number().optional(), average: z.number().nullish(),
});

export type DirectoryPlayer = Player & {
  search: string; subtitle: string; rank?: number; matches?: number; average?: number | null;
};
export function displayName(name: string) {
  return name.replace(/\b([A-Z])([A-Z]{2,})(?=\b|\d)/g, (word, start, tail) =>
    ['TBD', 'TBA', 'PBA', 'LPBA', 'UMB'].includes(word) ? word : start + tail.toLowerCase());
}

export function readableEvent(title: string) {
  return title.replace(/^([A-Z][A-Z ]+) World Cup 3-Cushion (\d{4})$/,
    (_, city, year) => displayName(city) + ' World Cup ' + year);
}
export const directory = z.object({ rows: z.array(row), umbPlayers: z.array(world) })
  .transform(({ rows, umbPlayers }) => {
    const pba = rows.sort((a,b) => (a.r ?? Infinity) - (b.r ?? Infinity)).map((p): DirectoryPlayer => ({
      id: 'pba:' + p.c, name: p.e || p.k, nation: p.n, rank: p.r,
      search: fold([p.e, p.k, p.n].join(' ')),
      subtitle: [p.l.startsWith('LPBA') ? 'LPBA' : 'PBA', p.r ? '#' + p.r : ''].filter(Boolean).join(' · '),
    }));
    const umb = umbPlayers.map((p): DirectoryPlayer => ({
      id: 'umb:' + p.id, name: p.nameEn || p.nick || p.nameKo, nation: p.nation, photo: p.photoUrl,
      search: fold([p.nameEn, p.nameKo, p.nick, p.nation].join(' ')),
      subtitle: p.subtitle, matches: p.matches, average: p.average,
    }));
    const all: DirectoryPlayer[] = [];
    for (let i = 0; i < Math.max(pba.length, umb.length); i++) {
      if (umb[i]) all.push(umb[i]);
      if (pba[i]) all.push(pba[i]);
    }
    return all;
  });

export function searchPlayers(players: DirectoryPlayer[], text: string, circuit: string) {
  const tokens = fold(text).split(' ').filter(Boolean);
  return players.filter(p => (circuit === 'All' || p.id.startsWith(circuit.toLowerCase() + ':'))
    && tokens.every(t => p.search.includes(t)));
}

export const savedPlayers = z.array(z.object({
  id: z.string().regex(/^(pba|umb):.+$/), name: z.string(),
  nation: z.string().nullish(), photo: z.string().nullish(),
}));

export function togglePlayer(list: Player[], { id, name, nation, photo }: Player) {
  if (!id) return list;
  if (list.some(p => p.id === id)) return list.filter(p => p.id !== id);
  return [{ id, name, nation, photo }, ...list];
}

export function profile(player: Player) {
  const [circuit, id] = player.id.split(':');
  return (circuit === 'umb' ? '/umb' : '') + '/players/' + encodeURIComponent(id);
}
