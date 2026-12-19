import { z } from 'zod';

export const site = (process.env.EXPO_PUBLIC_API_URL || 'https://pba-hub-beige.vercel.app')
  .replace(/\/+$/, '');

const online = z.boolean().refine(Boolean, 'The scoring feed is unavailable');
const name = z.string().trim().transform(value => value || 'TBD');
const identity = {
  name,
  memCode: z.string().nullish(),
  nation: z.string().nullish(),
};

export const competitions = ['All', 'PBA', 'LPBA', 'Team League', 'UMB'] as const;
export type Competition = typeof competitions[number];
export type Tour = Exclude<Competition, 'All'>;
export type Player = {
  id: string;
  name: string;
  tour?: Tour;
  nation?: string | null;
  photo?: string | null;
};

export type Side = Player & {
  points: number | null;
  wins?: number;
  active?: boolean;
  won?: boolean;
  average?: number | null;
  highRun?: number | null;
  innings?: number | null;
  run?: number | null;
};

export type Scorecard = {
  id: string;
  tour: Tour;
  circuit?: string;
  state: 'live' | 'scheduled' | 'final';
  start: number | null;
  label: string;
  detail: string;
  path: string;
  paused: boolean;
  series?: 'Sets' | 'Games';
  sides: Side[];
  event?: string;
  watch?: string;
  sets?: number[][];
};

const pbaMatch = z.object({
  key: z.string(),
  pstCode: z.string(),
  watchUrl: z.string().nullish(),
  circuit: z.string().nullish(),
  activeSide: z.number().nullish(),
  latestSet: z.object({ setNo: z.number() }),
  fixtureScore: z.array(z.number()).length(2).optional(),
  completedSets: z.array(z.array(z.number())).optional(),
  sides: z.array(z.object({
    ...identity,
    photo: z.string().nullish(),
    highRun: z.number().nullish(),
    innings: z.number().nullish(),
    currentRun: z.number().nullish(),
    average: z.number().nullish(),
    points: z.number().nullable(),
    setsWon: z.number(),
  })).length(2),
});

export const pba = z.object({ reachable: online, matches: z.array(pbaMatch) })
  .transform(({ matches }) => matches.map((match): Scorecard => {
    const team = !!match.fixtureScore || match.circuit === 'TLG';
    const tour = team ? 'Team League' : match.circuit?.startsWith('LPBA') ? 'LPBA' : 'PBA';
    const set = match.latestSet.setNo;
    return {
      id: match.key,
      tour,
      circuit: match.circuit || undefined,
      state: 'live',
      start: null,
      label: tour,
      detail: set > 0 ? `${team ? 'Game' : 'Set'} ${set}` : '',
      path: match.pstCode ? `/matches/${encodeURIComponent(match.pstCode)}?live=1` : '/live',
      watch: match.watchUrl?.startsWith('https://') ? match.watchUrl : undefined,
      paused: false,
      series: team ? 'Games' : 'Sets',
      sets: match.completedSets,
      sides: match.sides.map((side, index) => ({
        id: !team && side.memCode ? 'pba:' + side.memCode : '',
        nation: side.nation,
        photo: side.photo,
        highRun: side.highRun,
        innings: side.innings,
        run: side.currentRun,
        average: side.average,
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
  players: z.array(z.object({
    name, score: z.number(), isCurrent: z.boolean(), playerNo: z.number().nullish(),
    nationality: z.string().nullish(), photoUrl: z.string().nullish(),
    highRun: z.number().nullish(), average: z.number().nullish(),
    currentRun: z.number().nullish(),
  })),
});

export const umb = z.object({ reachable: online, tables: z.array(umbTable) })
  .transform(({ tables }) => tables
    .filter(table => ['playing', 'paused'].includes(table.status) && table.players.length === 2)
    .map((table): Scorecard => {
      const game = table.gameNo ? `?game=${table.gameNo}` : '';
      return {
        id: table.matchNo ? 'umb-' + table.matchNo : 'table-' + table.tableNo,
        tour: 'UMB',
        state: 'live',
        start: null,
        label: `UMB · Table ${table.tableNo}`,
        detail: table.innings > 0 ? `Inning ${table.innings}` : '',
        path: table.matchNo ? `/umb/matches/${table.matchNo}${game}` : '/umb/live',
        paused: table.status === 'paused',
        sides: table.players.map(player => ({
          id: player.playerNo ? 'umb:' + player.playerNo : '',
          nation: player.nationality,
          photo: player.photoUrl,
          average: player.average,
          highRun: player.highRun,
          run: player.currentRun,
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

export function reminderAt(match: Scorecard, now: number) {
  if (match.state !== 'scheduled' || !match.start || match.start <= now) return null;
  const lead = match.start - 15 * 60_000;
  return lead > now ? lead : match.start;
}

export const upcoming = z.object({
  matches: z.array(z.object({
    iso: z.string(),
    clock: z.string(),
    round: z.string(),
    href: z.string(),
    eventTitle: z.string().nullish(),
    circuit: z.string().nullish(),
    league: z.string().nullish(),
    sides: z.array(z.object(identity)).length(2),
  })),
}).transform(({ matches }) => matches.map((match, index): Scorecard => {
  const circuit = match.circuit || match.league || undefined;
  const team = circuit === 'TLG' || match.href.startsWith('/teams/') || match.round === 'Team League';
  const tour = team ? 'Team League' : circuit?.startsWith('LPBA') ? 'LPBA' : 'PBA';
  return {
    id: `pba-${match.iso}-${match.sides.map(s => s.memCode || s.name).join('-')}-${match.clock || index}-${match.round}`,
    circuit, tour, label: tour,
    state: 'scheduled',
    detail: match.round === tour ? '' : match.round,
    paused: false,
    path: match.href,
    event: match.eventTitle || undefined,
    sides: match.sides.map(side => ({
      id: !team && side.memCode ? 'pba:' + side.memCode : '',
      name: side.name, nation: side.nation, points: null,
    })),
    start: kickoff(match.iso, match.clock),
  };
}));

const tournamentMatch = z.object({
  matchNo: z.number(), gameNo: z.number(), stageName: z.string(), status: z.string(),
  kickoffIso: z.string().nullish(), titleEn: z.string().nullish(),
  players: z.array(z.object({
    playerNo: z.number(), nameEn: z.string(), nameKo: z.string().optional(), nick: z.string().optional(),
    nationality: z.string().nullish(), photoUrl: z.string().nullish(), score: z.number(),
    result: z.string(), highRun1: z.number(), average: z.number().nullish(), isTbd: z.boolean().optional(),
    innings: z.number().nullish(),
  })),
});
const rounds: Record<string, string> = {
  'FINAL-2': 'Final', 'FINAL-4': 'Semi-final', 'FINAL-8': 'Quarter-final',
};

export const worldSchedule = z.object({
  reachable: online,
  scheduleMatches: z.array(tournamentMatch),
  todayMatches: z.array(tournamentMatch),
}).transform(({ scheduleMatches, todayMatches }) => {
  const rows = scheduleMatches.length ? scheduleMatches : todayMatches;
  return rows.flatMap((row): Scorecard[] => {
    const status = row.status.toUpperCase();
    const final = ['FINISHED', 'END', 'DONE'].includes(status);
    if (row.players.length !== 2 || !(final || ['READY', 'SCHEDULED', 'BEFORE', 'UPCOMING'].includes(status))) return [];
    const time = Date.parse(row.kickoffIso ?? '');
    return [{
      id: 'umb-' + row.matchNo,
      tour: 'UMB',
      label: 'UMB',
      path: `/umb/matches/${row.matchNo}?game=${row.gameNo}`,
      event: row.titleEn || undefined,
      state: final ? 'final' : 'scheduled',
      start: Number.isFinite(time) ? time : null,
      detail: rounds[row.stageName] ?? row.stageName,
      paused: false,
      sides: row.players.map(p => ({
        id: !p.isTbd && p.playerNo > 0 ? 'umb:' + p.playerNo : '',
        name: p.nameEn || p.nick || p.nameKo || 'TBD',
        nation: p.nationality,
        photo: p.photoUrl,
        points: final ? p.score : null,
        won: final && p.result === 'WIN',
        average: final ? p.average : null,
        highRun: final ? p.highRun1 : null,
        innings: final ? p.innings : null,
      })),
    }];
  });
});

// A match can be published on both the live board and the slower schedule.
export function mergeMatches(live: Scorecard[], fixtures: Scorecard[]) {
  const ids = new Set(live.map(m => m.id));
  const players = (match: Scorecard) => match.sides.map(s => s.id).sort().join('|');
  const active = new Set(live.filter(m => m.sides.every(p => p.id)).map(players));
  const finalPaths = new Set(fixtures.filter(m => m.state === 'final').map(m => m.path));
  const livePaths = new Set(live.map(m => m.path.split('?')[0]).filter(path => /^\/matches\/\d+$/.test(path)));
  const pending = fixtures.filter(m => {
    if (ids.has(m.id) || livePaths.has(m.path.split('?')[0])) return false;
    if (m.state === 'scheduled' && (finalPaths.has(m.path) || (m.tour !== 'UMB' && active.has(players(m))))) return false;
    ids.add(m.id);
    return true;
  });
  const byTime = (a: Scorecard, b: Scorecard) => (a.start ?? Infinity) - (b.start ?? Infinity);
  return [...live, ...pending.filter(m => m.state === 'scheduled').sort(byTime),
    ...pending.filter(m => m.state === 'final').sort((a, b) => (b.start ?? 0) - (a.start ?? 0))];
}

export async function readFeed<T>(path: string, schema: z.ZodType<T>, signal: AbortSignal, timeoutMs = 18_000, save?: (path:string, raw:unknown) => void) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal.aborted) abort();
  signal.addEventListener('abort', abort);
  const timeout = setTimeout(abort, timeoutMs);
  try {
    const response = await fetch(site + path, { signal: controller.signal });
    if (!response.ok) throw new Error(`Feed returned HTTP ${response.status}`);
    const raw = await response.json();
    const data = schema.parse(raw);
    if (!controller.signal.aborted) save?.(path, raw);
    return data;
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', abort);
  }
}
