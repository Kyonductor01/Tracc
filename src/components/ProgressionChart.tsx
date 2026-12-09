
import { useState } from 'react';

import {
  StyleSheet,
  Text,
  View,
  Pressable,
} from 'react-native';

import Svg, {
  Line,
  Polyline,
  Polygon,
  Circle,
  Text as SvgText,
} from 'react-native-svg';

import type {
  ProgressionPoint,
} from '../types/progression';

import {
  calculatePercentageChange,
} from '../utils/progression';

type ProgressionChartProps = {
  points: ProgressionPoint[];
  label: string;
  unit: string;
};

function formatNumber(value: number): string {
  return value.toLocaleString('en-AU', {
    maximumFractionDigits: 2,
  });
}

function formatFullDate(value: string): string {
  return new Date(value).toLocaleDateString(
    'en-AU',
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }
  );
}

export default function ProgressionChart({
  points,
  label,
  unit,
}: ProgressionChartProps) {
  const [width, setWidth] = useState(300);

  const [selectedWorkoutId, setSelectedWorkoutId] =
    useState<string | null>(null);

  if (points.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>
          No data available
        </Text>

        <Text style={styles.description}>
          There is no recorded performance
          for this metric.
        </Text>
      </View>
    );
  }

  const firstPoint = points[0];
  const latestPoint = points[points.length - 1];

  const selectedPoint =
    points.find(
      (point) =>
        point.workoutId === selectedWorkoutId
    ) ?? latestPoint;

  const percentageChange =
    points.length > 1
      ? calculatePercentageChange(
          firstPoint.value,
          latestPoint.value
        )
      : null;

  const chartHeight = 220;

  const paddingLeft = 54;
  const paddingRight = 30;
  const paddingTop = 30;
  const paddingBottom = 36;

  const plotWidth = Math.max(
    1,
    width - paddingLeft - paddingRight
  );

  const plotHeight =
    chartHeight - paddingTop - paddingBottom;

  const values = points.map(
    (point) => point.value
  );

  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);

  const range = maxValue - minValue;

  const padding =
    range > 0
      ? range * 0.15
      : Math.max(maxValue * 0.1, 1);

  const rawLower = Math.max(0, minValue - padding);
  const rawUpper = maxValue + padding;
  const roughStep = (rawUpper - rawLower) / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const step = ([1, 2, 2.5, 5, 10].find(
    (factor) => factor * magnitude >= roughStep
  ) ?? 10) * magnitude;
  const lowerBound = Math.max(0, Math.floor(rawLower / step) * step);
  const upperBound = Math.ceil(rawUpper / step) * step;
  const chartRange = upperBound - lowerBound;
  const tickCount = Math.round(chartRange / step);

  const chartPoints = points.map(
    (point, index) => {
      const x =
        points.length === 1
          ? paddingLeft + plotWidth / 2
          : paddingLeft +
            (index / (points.length - 1)) *
              plotWidth;

      const y =
        paddingTop +
        (
          1 -
          (point.value - lowerBound) /
            chartRange
        ) *
          plotHeight;

      return {
        ...point,
        x,
        y,
      };
    }
  );

  const selectedChartPoint =
    chartPoints.find(
      (point) =>
        point.workoutId ===
        selectedPoint.workoutId
    );

  const linePoints = chartPoints
    .map((point) => `${point.x},${point.y}`)
    .join(' ');

  const baseline = paddingTop + plotHeight;

  const areaPoints =
    points.length > 1
      ? [
          `${chartPoints[0].x},${baseline}`,
          linePoints,
          `${chartPoints[chartPoints.length - 1].x},${baseline}`,
        ].join(' ')
      : '';

  const gridLines = Array.from(
    { length: tickCount + 1 },
    (_, index) => ({
      y: paddingTop +
        (index / tickCount) * plotHeight,

      value:
        upperBound -
        index * step,
    })
  );

  const axisLabelCount = Math.min(points.length, Math.max(2, Math.floor(plotWidth / 75) + 1), 4);
  const labelIndices = Array.from(new Set(Array.from(
    { length: axisLabelCount },
    (_, index) => axisLabelCount === 1 ? 0 : Math.round(index * (points.length - 1) / (axisLabelCount - 1))
  )));
  const showAllPointLabels = points.length === 1 ||
    (points.length <= 8 && plotWidth / (points.length - 1) >= Math.max(55, ...values.map(v => formatNumber(v).length * 8 + 12)));

  const selectedIndex = points.findIndex(
    (point) =>
      point.workoutId ===
      selectedPoint.workoutId
  );

  function selectPreviousPoint() {
    if (selectedIndex > 0) {
      setSelectedWorkoutId(
        points[selectedIndex - 1].workoutId
      );
    }
  }

  function selectNextPoint() {
    if (selectedIndex < points.length - 1) {
      setSelectedWorkoutId(
        points[selectedIndex + 1].workoutId
      );
    }
  }

  const changeText =
    percentageChange === null
      ? '—'
      : (
          percentageChange > 0 ? '+' : ''
        ) +
        percentageChange.toFixed(1) +
        '%';

  return (
    <View style={styles.card}>
      <Text style={styles.label}>
        {label}
      </Text>

      <View style={styles.header}>
        <View style={styles.headerInfo}>
          <Text style={styles.mainValue}>
            {formatNumber(selectedPoint.value)}
            {' '}
            {unit}
          </Text>

          <Text style={styles.description}>
            {formatFullDate(selectedPoint.date)}
          </Text>
        </View>

        <Text
          style={[
            styles.change,
            percentageChange !== null &&
              percentageChange < 0 &&
              styles.negativeChange,
          ]}
        >
          {changeText}
        </Text>
      </View>

      <View
        style={styles.chartContainer}
        onLayout={(event) => {
          const measuredWidth =
            event.nativeEvent.layout.width;

          if (measuredWidth > 0) {
            setWidth(measuredWidth);
          }
        }}
      >
        <Svg
          width={width}
          height={chartHeight}
        >
          {gridLines.map((line, index) => (
            <Line
              key={`grid-${index}`}
              x1={paddingLeft}
              x2={width - paddingRight}
              y1={line.y}
              y2={line.y}
              stroke="#414141"
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          ))}

          {gridLines.map((line, index) => (
            <SvgText
              key={`value-${index}`}
              x={paddingLeft - 8}
              y={line.y + 4}
              fontSize={10}
              fill="#A0A0A0"
              textAnchor="end"
            >
              {formatNumber(line.value)}
            </SvgText>
          ))}

          {points.length > 1 && (
            <Polygon
              points={areaPoints}
              fill="#B8F36B"
              fillOpacity={0.07}
            />
          )}

          {points.length > 1 && (
            <Polyline
              points={linePoints}
              fill="none"
              stroke="#B8F36B"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {selectedChartPoint && (
            <Line
              x1={selectedChartPoint.x}
              x2={selectedChartPoint.x}
              y1={selectedChartPoint.y}
              y2={baseline}
              stroke="#B8F36B"
              strokeWidth={1}
              strokeDasharray="3 4"
              opacity={0.5}
            />
          )}

          {chartPoints.map((point) => (
            <Circle
              key={`dot-${point.workoutId}`}
              cx={point.x}
              cy={point.y}
              r={4}
              fill="#B8F36B"
            />
          ))}

          {selectedChartPoint && (
            <>
              <Circle
                cx={selectedChartPoint.x}
                cy={selectedChartPoint.y}
                r={10}
                fill="#B8F36B"
                fillOpacity={0.2}
              />

              <Circle
                cx={selectedChartPoint.x}
                cy={selectedChartPoint.y}
                r={5}
                fill="#B8F36B"
                stroke="#222222"
                strokeWidth={1.5}
              />
            </>
          )}

          {chartPoints.map((point) => {
            const isSelected = point.workoutId === selectedPoint.workoutId;
            if (!showAllPointLabels && !isSelected) return null;
            const valueText = formatNumber(point.value);
            const halfLabelWidth = valueText.length * 4 + 4;
            const labelX = Math.max(halfLabelWidth, Math.min(width - halfLabelWidth, point.x));
            return (
              <SvgText
                key={`point-label-${point.workoutId}`}
                x={labelX}
                y={point.y - 14}
                fontSize={11}
                fontWeight="600"
                fill="#B8F36B"
                textAnchor="middle"
              >
                {valueText}
              </SvgText>
            );
          })}

          {labelIndices.map((index) => {
            const point = chartPoints[index];

            return (
              <SvgText
                key={`session-${index}`}
                x={point.x}
                y={chartHeight - 10}
                fontSize={10}
                fill="#A0A0A0"
                textAnchor={
                  points.length === 1
                    ? 'middle'
                    : index === 0
                      ? 'start'
                      : index === points.length - 1
                        ? 'end'
                        : 'middle'
                }
              >
                {`Session ${index + 1}`}
              </SvgText>
            );
          })}

          


</Svg>

<View
  pointerEvents="box-none"
  style={StyleSheet.absoluteFill}
>
  {chartPoints.map((point, index) => (
    <Pressable
      key={`touch-${point.workoutId}`}
      accessibilityRole="button"
      accessibilityLabel={
        `Session ${index + 1}: ` +
        `${formatNumber(point.value)} ${unit}`
      }
      style={[
        styles.pointTouchTarget,
        {
          left: point.x - 15,
          top: point.y - 15,
        },
      ]}
      onPress={() =>
        setSelectedWorkoutId(
          point.workoutId
        )
      }
    />
  ))}
</View>

</View>


      <View style={styles.navigationRow}>
        <Pressable
          style={[
            styles.navigationButton,
            selectedIndex === 0 &&
              styles.disabledButton,
          ]}
          disabled={selectedIndex === 0}
          onPress={selectPreviousPoint}
        >
          <Text style={styles.navigationText}>
            ‹
          </Text>
        </Pressable>

        <Text style={styles.sessionIndicator}>
          Session {selectedIndex + 1}
          {' of '}
          {points.length}
        </Text>

        <Pressable
          style={[
            styles.navigationButton,
            selectedIndex === points.length - 1 &&
              styles.disabledButton,
          ]}
          disabled={
            selectedIndex === points.length - 1
          }
          onPress={selectNextPoint}
        >
          <Text style={styles.navigationText}>
            ›
          </Text>
        </Pressable>
      </View>

      <View style={styles.summary}>
        <View style={styles.summaryRow}>
          <Text style={styles.description}>
            Starting performance
          </Text>

          <Text style={styles.summaryValue}>
            {formatNumber(firstPoint.value)}
            {' '}
            {unit}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.description}>
            Latest performance
          </Text>

          <Text style={styles.summaryValue}>
            {formatNumber(latestPoint.value)}
            {' '}
            {unit}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.description}>
            Overall change
          </Text>

          <Text
            style={[
              styles.summaryValue,
              styles.positiveChange,
              percentageChange !== null &&
                percentageChange < 0 &&
                styles.negativeChange,
            ]}
          >
            {changeText}
          </Text>
        </View>
      </View>

      {points.length === 1 && (
        <Text style={styles.hint}>
          Record another session to see
          your progression over time.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({

  pointTouchTarget: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'transparent',
  },

  card: {
    backgroundColor: '#222222',
    borderRadius: 14,
    padding: 16,
    marginTop: 12,
  },
  label: {
    color: '#A0A0A0',
    fontSize: 13,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  headerInfo: {
    flex: 1,
  },
  mainValue: {
    color: '#B8F36B',
    fontSize: 30,
    fontWeight: 'bold',
  },
  description: {
    color: '#A0A0A0',
    fontSize: 12,
    lineHeight: 18,
  },
  change: {
    color: '#B8F36B',
    fontSize: 16,
    fontWeight: 'bold',
  },
  positiveChange: {
    color: '#B8F36B',
  },
  negativeChange: {
    color: '#FF7777',
  },
  chartContainer: {
    width: '100%',
    marginTop: 18,
    overflow: 'hidden',
  },
  navigationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  navigationButton: {
    backgroundColor: '#333333',
    borderRadius: 8,
    width: 42,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navigationText: {
    color: '#B8F36B',
    fontSize: 24,
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.25,
  },
  sessionIndicator: {
    color: '#A0A0A0',
    fontSize: 12,
  },
  summary: {
    borderTopWidth: 1,
    borderTopColor: '#383838',
    paddingTop: 12,
    marginTop: 16,
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  hint: {
    color: '#A0A0A0',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 16,
    textAlign: 'center',
  },
  emptyCard: {
    backgroundColor: '#222222',
    borderRadius: 14,
    padding: 24,
    marginTop: 12,
    alignItems: 'center',
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
});
