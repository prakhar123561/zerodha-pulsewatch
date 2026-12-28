import { useState } from 'react';
import { LayoutChangeEvent, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

type Props = { points: number[]; color: string; height?: number };

const PAD = 8;

// Simple line chart drawn with react-native-svg. Scales to the min and max of the points.
export function LineChart({ points, color, height = 200 }: Props) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));

  if (points.length < 2) {
    return <View style={{ height }} onLayout={onLayout} />;
  }

  const lo = Math.min(...points);
  const hi = Math.max(...points);
  const span = hi - lo || 1;
  const innerH = height - PAD * 2;

  const xOf = (i: number) => (width * i) / (points.length - 1);
  const yOf = (p: number) => PAD + innerH - ((p - lo) / span) * innerH;

  const d = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)} ${yOf(p).toFixed(1)}`)
    .join(' ');
  const lastIndex = points.length - 1;

  return (
    <View style={{ height }} onLayout={onLayout}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          <Path d={d} stroke={color} strokeWidth={2} fill="none" />
          <Circle cx={xOf(lastIndex)} cy={yOf(points[lastIndex])} r={4} fill={color} />
        </Svg>
      ) : null}
    </View>
  );
}
