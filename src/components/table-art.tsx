import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export function TableArt() {
  const id = 'cloth' + useId().replace(/\W/g, '');
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 360 228" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0.92" y2="1">
            <Stop offset="0" stopColor="#253D35" />
            <Stop offset="0.43" stopColor="#1B302C" />
            <Stop offset="1" stopColor="#16221F" />
          </LinearGradient>
        </Defs>
        <Rect width="360" height="228" fill={'url(#' + id + ')'} />
        {[false, true].map((reverse, i) => (
          <G key={i} transform={reverse ? 'translate(360 0) scale(-1 1)' : undefined}>
            {Array.from({ length: 14 }, (_, j) =>
              <Path key={j} d={'M ' + (-20 + j * 5) + ' -4 L ' + (90 + j * 4) + ' 83 L -5 ' + (128 + j * 6)}
                stroke="#9DDD93" strokeWidth={.65} opacity={.2 - j * .011} fill="none" />)}
            <Path d="M-5 156 L118 84 L8 -5" fill="none" stroke="#B6F47B" opacity={.18} strokeDasharray="2 4" />
            <Circle cx={118} cy={84} r={2.5} fill="#BEEF8F" opacity={.38} />
          </G>
        ))}
      </Svg>
    </View>
  );
}
