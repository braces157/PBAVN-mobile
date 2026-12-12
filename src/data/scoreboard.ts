import { z } from 'zod';

export const site = (process.env.EXPO_PUBLIC_API_URL || 'https://pba-hub-beige.vercel.app')
  .replace(/\/+$/, '');

const online = z.boolean().refine(Boolean, 'The scoring feed is unavailable');
const name = z.string().trim().transform(value => value || 'TBD');

export type Scorecard = {
  id: string;
  label: string;
  detail: string;
  path: string;
  paused: boolean;
  series?: 'Sets' | 'Games';
  sides: { name: string; points: number | null; wins?: number; active: boolean }[];
};

const pbaMatch = z.object({
  key: z.string(),
  pstCode: z.string(),
  circuit: z.string().optional(),
  activeSide: z.number().nullish(),
  latestSet: z.object({ setNo: z.number() }),
  fixtureScore: z.array(z.number()).length(2).optional(),
  sides: z.array(z.object({
    name,
    points: z.number().nullable(),
    setsWon: z.number(),
  })).length(2),
});

export const pba = z.object({ reachable: online, matches: z.array(pbaMatch) })
  .transform(({ matches }) => matches.map((match): Scorecard => {
    const team = !!match.fixtureScore;
    const set = match.latestSet.setNo;
    return {
      id: match.key,
      label: team ? 'Team League' : match.circuit === 'LPBA1' ? 'LPBA' : 'PBA',
      detail: set > 0 ? `${team ? 'Game' : 'Set'} ${set}` : '',
      path: match.pstCode ? `/matches/${encodeURIComponent(match.pstCode)}?live=1` : '/live',
      paused: false,
      series: team ? 'Games' : 'Sets',
      sides: match.sides.map((side, index) => ({
        name: side.name,
        points: side.points,
        wins: match.fixtureScore?.[index] ?? side.setsWon,
        active: index === match.activeSide,
      })),
    };
  }));

const umbTable = z.object({
  tableNo: z.number(),
  matchNo: z.number().nullish(),
  gameNo: z.number().nullish(),
  status: z.string(),
  innings: z.number(),
  players: z.array(z.object({ name, score: z.number(), isCurrent: z.boolean() })),
});

export const umb = z.object({ reachable: online, tables: z.array(umbTable) })
  .transform(({ tables }) => tables
    .filter(table => table.status === 'playing' || table.status === 'paused')
    .map((table): Scorecard => {
      const game = table.gameNo ? `?game=${table.gameNo}` : '';
      return {
        id: `umb-${table.tableNo}-${table.matchNo ?? 0}`,
        label: `UMB · Table ${table.tableNo}`,
        detail: table.innings > 0 ? `Inning ${table.innings}` : '',
        path: table.matchNo ? `/umb/matches/${table.matchNo}${game}` : '/umb/live',
        paused: table.status === 'paused',
        sides: table.players.map(player => ({
          name: player.name,
          points: player.score,
          active: player.isCurrent,
        })),
      };
    }));

// Published clock times belong to the Korean calendar day, even across local midnight.
export function kickoff(iso: string, clock: string) {
  const time = /^(\d{1,2}):(\d{2})/.exec(clock);
  if (!time) return null;
  const ms = Date.parse(`${iso}T${time[1].padStart(2, '0')}:${time[2]}:00+09:00`);
  return Number.isFinite(ms) ? ms : null;
}

export const upcoming = z.object({
  matches: z.array(z.object({
    iso: z.string(),
    clock: z.string(),
    round: z.string(),
    href: z.string(),
    sides: z.array(z.object({ name })).length(2),
  })),
}).transform(({ matches }) => matches.map(match => ({
  ...match,
  start: kickoff(match.iso, match.clock),
})));

export type Fixture = z.output<typeof upcoming>[number];

export async function readFeed<T>(path: string, schema: z.ZodType<T>, signal: AbortSignal) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal.aborted) abort();
  signal.addEventListener('abort', abort);
  const timeout = setTimeout(abort, 18_000);
  try {
    const response = await fetch(site + path, { signal: controller.signal });
    if (!response.ok) throw new Error(`Feed returned HTTP ${response.status}`);
    return schema.parse(await response.json());
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', abort);
  }
}
