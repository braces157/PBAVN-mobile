import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

// A three-cushion line drawn against the rails of the featured match.
export function TableArt() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 354 186" preserveAspectRatio="xMaxYMid slice">
        <Defs>
          <LinearGradient id="cloth" x1="0%" y1="0%" x2="95%" y2="100%">
            <Stop offset="0" stopColor="#2257DC" />
            <Stop offset="1" stopColor="#0C2C83" />
          </LinearGradient>
          {['#FFF', '#FFE58B', '#FF9096'].map((light, i) => (
            <RadialGradient id={'ball' + i} key={i} cx="30%" cy="24%" r="82%">
              <Stop offset="0" stopColor={light} />
              <Stop offset=".65" stopColor={['#EDF6FF','#FFA917','#FA364D'][i]} />
              <Stop offset="1" stopColor={['#9EB2DF','#D6740A','#A80E39'][i]} />
            </RadialGradient>
          ))}
        </Defs>
        <Path d="M0 0H354V186H0Z" fill="url(#cloth)" />
        <Path d="M183 -6L318 80L231 188H360V-6Z" fill="#709EFF" opacity=".17" />
        <Path d="M237 136L334 72L251 0L200 70L300 143" fill="none" stroke="#B9D9FF"
          strokeWidth="1.3" strokeDasharray="4 5" opacity=".55" />
        <Path d="M334 0V186" stroke="#7FA8FF" strokeWidth="1.2" opacity=".48" />
        {[30, 93, 156].map(y => <Circle key={y} cx={344} cy={y} r="2" fill="#BFDAFF" opacity=".65" />)}
        {[[237,136,14],[300,143,21],[277,46,17]].map(([x,y,r],i) => (
          <G key={i}>
            <Circle cx={x+3} cy={y+5} r={r+2} fill="#081842" opacity=".3" />
            <Circle cx={x} cy={y} r={r} fill={'url(#ball' + i + ')'} />
            <Circle cx={x-r*.29} cy={y-r*.4} r={r*.16} fill="white" opacity=".78" />
          </G>
        ))}
      </Svg>
    </View>
  );
}
