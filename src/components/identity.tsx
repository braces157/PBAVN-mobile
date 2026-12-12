import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, SvgXml } from 'react-native-svg';
import {
  AR, AT, AU, BE, BR, CA, CH, CN, CO, CY, CZ, DE, DK, EC, EG, ES, FR, GB, GR, HU,
  IT, JO, JP, KH, KR, LB, LU, MX, MY, NL, PE, PH, PL, PT, RO, SE, TH, TR, TW, US, UZ, VE, VN,
} from 'country-flag-icons/string/3x2';
import { site, type Player } from '../data/scoreboard';
import { ui } from './palette';

const flags: Record<string, string> = {
  AR, AT, AU, BE, BR, CA, CH, CN, CO, CY, CZ, DE, DK, EC, EG, ES, FR, GB, GR, HU,
  IT, JO, JP, KH, KR, LB, LU, MX, MY, NL, PE, PH, PL, PT, RO, SE, TH, TR, TW, US, UZ, VE, VN,
};
const iso: Record<string, string> = {
  KOR:'KR', ESP:'ES', VIE:'VN', VNM:'VN', TUR:'TR', BEL:'BE', GRE:'GR', GRC:'GR',
  COL:'CO', NED:'NL', NLD:'NL', JPN:'JP', AUT:'AT', FRA:'FR', GER:'DE', DEU:'DE',
  USA:'US', DEN:'DK', DNK:'DK', EGY:'EG', ITA:'IT', POR:'PT', PRT:'PT', SWE:'SE',
  MEX:'MX', CHN:'CN', ECU:'EC', PER:'PE', CAM:'KH', KHM:'KH', GBR:'GB', TPE:'TW',
  TWN:'TW', BRA:'BR', ARG:'AR', SUI:'CH', CHE:'CH', POL:'PL', CZE:'CZ', ROU:'RO',
  HUN:'HU', THA:'TH', MAS:'MY', MYS:'MY', PHI:'PH', PHL:'PH', AUS:'AU', CAN:'CA',
  CYP:'CY', LUX:'LU', JOR:'JO', VEN:'VE', LBN:'LB', UZB:'UZ',
};

export function nationCode(nation?: string | null) {
  const code = nation?.toUpperCase() ?? '';
  return iso[code] || code;
}

export const Flag = memo(function Flag({ nation, size = 18 }: { nation?: string | null; size?: number }) {
  const flag = flags[nationCode(nation)];
  return flag ? <View style={[styles.flag, { width: size, height: size * 2 / 3 }]}>
    <SvgXml xml={flag} width={size} height={size * 2 / 3} />
  </View> : null;
});

export function Avatar({ player, size = 44, badge = false }: { player: Player; size?: number; badge?: boolean }) {
  const [broken, setBroken] = useState('');
  const [loaded, setLoaded] = useState('');
  const words = player.name.split(/\s+/);
  const initials = (words[0][0] ?? '') + (words.length > 1 ? words[words.length - 1][0] : '');
  const photo = player.photo?.startsWith('/') ? site + player.photo : player.photo;
  const shape = { width: size, height: size, borderRadius: size / 2 };
  const pba = player.id.startsWith('pba:');
  const zoom = pba ? 1.22 : 1;
  return (
    <View style={shape}>
      <View style={[styles.avatar, shape]}>
        {(!photo || loaded !== photo || broken === photo) && (
          <Text allowFontScaling={false} style={[styles.initials, { fontSize: size * 0.36 }]}>{initials.toUpperCase()}</Text>
        )}
        {photo?.startsWith('https://') && broken !== photo && (
          <Image source={photo} recyclingKey={photo} cachePolicy="memory-disk" contentFit="cover"
            contentPosition={pba ? 'top center' : 'center'} onError={() => setBroken(photo)} onLoad={() => setLoaded(photo)}
            style={{ width: size * zoom, height: size * zoom, position: 'absolute', top: 0 }} />
        )}
      </View>
      {badge && flags[nationCode(player.nation)] && (
        <View style={styles.badge}><Flag nation={player.nation} size={size > 60 ? 24 : 15} /></View>
      )}
    </View>
  );
}

export function Brand() {
  return (
    <View style={styles.brand} accessibilityRole="header">
      <Svg width={28} height={26} viewBox="0 0 28 26">
        <Circle cx={7} cy={18} r={6.1} fill="#F6F9FA" />
        <Circle cx={21} cy={18} r={6.1} fill="#FFC747" />
        <Circle cx={14} cy={6.4} r={6.1} fill="#FF604C" />
      </Svg>
      <Text style={styles.wordmark}>PBA Hub</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flag: { borderRadius: 2.5, overflow: 'hidden' },
  badge: { position: 'absolute', bottom: 0, right: -2, padding: 2, borderRadius: 4.5, backgroundColor: ui.bg },
  initials: { fontFamily: 'InterBold', color: '#C2D1DA' },
  avatar: { backgroundColor: '#2D383F', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  wordmark: { fontFamily: 'InterBold', fontSize: 23, letterSpacing: -1.15, color: ui.white },
});
