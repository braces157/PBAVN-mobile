import { router } from 'expo-router';
import { Alert, Linking } from 'react-native';
import type { Scorecard } from './scoreboard';

export function openPage(target: string) {
  if (/^https:\/\//i.test(target)) {
    void Linking.openURL(target).catch(() => Alert.alert('Unable to open link', 'Try again later.'));
  } else if (target.startsWith('duel')) {
    const query = new URLSearchParams(target.split('?')[1]);
    router.push({ pathname: '/duel', params: { a: query.get('a') ?? '', b: query.get('b') ?? '' } });
  } else if (/^[a-z-]+(?:\?|$)/.test(target)) {
    router.push({ pathname: '/browse', params: { target } });
  }
}

export function playerStats(id: string) {
  const [source, code] = id.split(':');
  return (source === 'umb' ? 'world-player' : 'athlete') + '?id=' + encodeURIComponent(code);
}

export function scorePath(match: Scorecard) {
  const [path, values] = match.path.split('?');
  const params = new URLSearchParams(values);
  const id = path.split('/').at(-1);
  if (id && /^\d+$/.test(id)) {
    if (path.startsWith('/umb/matches/')) return 'world-score?id=' + id + (params.get('game') ? '&game=' + params.get('game') : '');
    if (path.startsWith('/teams/matches/')) return 'fixture?id=' + id + (values ? '&' + values : '');
    if (path.startsWith('/matches/')) {
      const codes = match.sides.map(p => /^pba:M\d+$/.test(p.id) ? p.id.slice(4) : '');
      return 'score?id=' + id + (match.state === 'live' ? '&live=1' : '') +
        (codes[0] && codes[1] ? '&a=' + codes[0] + '&b=' + codes[1] : '');
    }
  }
  const seq = params.get('seq');
  if (seq?.startsWith('tour')) return 'event?id=' + seq;
  if (match.tour === 'Team League') return 'teams?view=fixtures';
  return match.tour === 'UMB' ? 'calendar?league=UMB' : 'schedule?league=' + match.tour + '1';
}
