import { useMemo, useState } from 'react';
import { LayoutChangeEvent, PanResponder, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { indexAt } from '../domain/scrub';

type Props = {
  points: number[];
  color: string;
  height?: number;
  // Text shown while scrubbing, for example "₹1,580.25 · 14:35".
  readout?: (index: number) => string;
};

const PAD = 8;

// Line chart drawn with react-native-svg. Drag horizontally to see the price and time
// at any point. Releasing returns to the last price.
export function LineChart({ points, color, height = 220, readout }: Props) {
  const [width, setWidth] = useState(0);
  const [scrub, setScrub] = useState<number | null>(null);
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));

  const count = points.length;

  // Only horizontal drags start scrubbing, so vertical scrolling of the page still works.
  const responder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 4 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => setScrub(indexAt(e.nativeEvent.locationX, width, count)),
        onPanResponderMove: (e) => setScrub(indexAt(e.nativeEvent.locationX, width, count)),
        onPanResponderRelease: () => setScrub(null),
        onPanResponderTerminate: () => setScrub(null),
      }),
    [width, count],
  );

  if (count < 2) {
    return <View style={{ height }} onLayout={onLayout} />;
  }

  const lo = Math.min(...points);
  const hi = Math.max(...points);
  const span = hi - lo || 1;
  const innerH = height - PAD * 2;

  const xOf = (i: number) => (width * i) / (count - 1);
  const yOf = (p: number) => PAD + innerH - ((p - lo) / span) * innerH;

  const d = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)} ${yOf(p).toFixed(1)}`)
    .join(' ');
  const lastIndex = count - 1;

  const s = scrub !== null && width > 0 ? Math.min(scrub, lastIndex) : null;

  return (
    <View style={{ height }} onLayout={onLayout} {...responder.panHandlers}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          <Path d={d} stroke={color} strokeWidth={2} fill="none" />
          {s !== null ? (
            <>
              <Line
                x1={xOf(s)}
                y1={0}
                x2={xOf(s)}
                y2={height}
                stroke="#90A4AE"
                strokeWidth={1}
              />
              <Circle cx={xOf(s)} cy={yOf(points[s])} r={5} fill={color} />
            </>
          ) : (
            <Circle cx={xOf(lastIndex)} cy={yOf(points[lastIndex])} r={4} fill={color} />
          )}
        </Svg>
      ) : null}

      {s !== null && readout ? (
        <View style={styles.readout} pointerEvents="none">
          <Text style={styles.readoutText}>{readout(s)}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  readout: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: 'rgba(38,50,56,0.92)',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  readoutText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
});
