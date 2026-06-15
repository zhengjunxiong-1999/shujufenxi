'use client';

import { useMemo, useState } from 'react';
import { ClassData } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  ComposedChart,
  Line as ComposedLine,
  Bar as ComposedBar,
} from 'recharts';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type ChartType = 'line' | 'bar' | 'combo' | 'area' | 'scatter';

interface ChartRendererProps {
  data: any[];
  displayMetrics: string[];
  chartType: ChartType;
  formatYAxis: (value: number) => string;
  formatMetricValue: (value: number, metricName: string) => string;
  isPercentageField: (key: string) => boolean;
  groupData?: any;
}

export function ChartRenderer({
  data,
  displayMetrics,
  chartType,
  formatYAxis,
  formatMetricValue,
  isPercentageField,
  groupData,
}: ChartRendererProps) {
  const hasMultipleMetrics = displayMetrics.length > 1;
  const isGroupView = !!groupData;

  const renderChart = () => {
    switch (chartType) {
      case 'line':
        return hasMultipleMetrics ? (
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="name"
              className="text-xs"
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis className="text-xs" tickFormatter={formatYAxis} />
            <Tooltip content={<CustomTooltip formatMetricValue={formatMetricValue} />} />
            <Legend />
            {data.slice(0, 8).map((row, index) => (
              <Line
                key={row.id || index}
                name={row.班级 || row.小组}
                type="monotone"
                dataKey={row.班级 || row.小组}
                stroke={CHART_COLORS[index % CHART_COLORS.length]}
                strokeWidth={2}
                dot={{ fill: CHART_COLORS[index % CHART_COLORS.length] }}
                connectNulls={false}
              />
            ))}
          </LineChart>
        ) : (
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="name" className="text-xs" />
            <YAxis className="text-xs" tickFormatter={formatYAxis} />
            <Tooltip content={<CustomTooltip formatMetricValue={formatMetricValue} />} />
            <Line
              dataKey={displayMetrics[0]}
              stroke="#0088FE"
              strokeWidth={2}
              dot={{ fill: '#0088FE' }}
            />
          </LineChart>
        );

      case 'bar':
        return hasMultipleMetrics ? (
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="name"
              className="text-xs"
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis className="text-xs" tickFormatter={formatYAxis} />
            <Tooltip content={<CustomTooltip formatMetricValue={formatMetricValue} />} />
            <Legend />
            {data.slice(0, 8).map((row, index) => (
              <Bar
                key={row.id || index}
                dataKey={row.班级 || row.小组}
                fill={CHART_COLORS[index % CHART_COLORS.length]}
              />
            ))}
          </BarChart>
        ) : (
          <BarChart data={data} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis type="number" className="text-xs" tickFormatter={formatYAxis} />
            <YAxis dataKey="班级" type="category" width={100} className="text-xs" />
            <Tooltip content={<CustomTooltip formatMetricValue={formatMetricValue} />} />
            <Bar dataKey={displayMetrics[0]} fill="#0088FE" name={displayMetrics[0]} />
          </BarChart>
        );

      case 'combo':
        // 组合图：适用于对比两个相关指标（如待支付率和待支付转化率）
        return hasMultipleMetrics && displayMetrics.length >= 2 ? (
          <ComposedChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="name"
              className="text-xs"
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis
              yAxisId="left"
              className="text-xs"
              tickFormatter={formatYAxis}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              className="text-xs"
              tickFormatter={(value) => {
                // 右侧 Y 轴显示第二个指标的格式
                const secondMetric = displayMetrics[1];
                if (isPercentageField(secondMetric)) {
                  return `${(value > 1 ? value : value * 100).toFixed(0)}%`;
                }
                return formatYAxis(value);
              }}
            />
            <Tooltip content={<CustomTooltip formatMetricValue={formatMetricValue} />} />
            <Legend />
            {/* 第一个指标用柱状图 */}
            {data.slice(0, 6).map((row, index) => (
              <ComposedBar
                key={row.id || index}
                yAxisId="left"
                dataKey={row.班级 || row.小组}
                fill={CHART_COLORS[index % CHART_COLORS.length]}
                name={`${displayMetrics[0]} (柱状)`}
              />
            ))}
            {/* 第二个指标用折线图 */}
            {displayMetrics.slice(1, 2).map((metric, metricIndex) => (
              <ComposedLine
                key={metric}
                yAxisId="right"
                dataKey={metric}
                stroke={CHART_COLORS[(metricIndex + 6) % CHART_COLORS.length]}
                strokeWidth={2}
                dot={{ fill: CHART_COLORS[(metricIndex + 6) % CHART_COLORS.length] }}
                name={`${metric} (折线)`}
              />
            ))}
          </ComposedChart>
        ) : (
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="name" className="text-xs" />
            <YAxis className="text-xs" tickFormatter={formatYAxis} />
            <Tooltip content={<CustomTooltip formatMetricValue={formatMetricValue} />} />
            <Bar dataKey={displayMetrics[0]} fill="#0088FE" />
          </BarChart>
        );

      case 'area':
        return hasMultipleMetrics ? (
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="name"
              className="text-xs"
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis className="text-xs" tickFormatter={formatYAxis} />
            <Tooltip content={<CustomTooltip formatMetricValue={formatMetricValue} />} />
            <Legend />
            {data.slice(0, 6).map((row, index) => (
              <Area
                key={row.id || index}
                type="monotone"
                dataKey={row.班级 || row.小组}
                stroke={CHART_COLORS[index % CHART_COLORS.length]}
                fill={CHART_COLORS[index % CHART_COLORS.length]}
                fillOpacity={0.3}
              />
            ))}
          </AreaChart>
        ) : (
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="name" className="text-xs" />
            <YAxis className="text-xs" tickFormatter={formatYAxis} />
            <Tooltip content={<CustomTooltip formatMetricValue={formatMetricValue} />} />
            <Area
              type="monotone"
              dataKey={displayMetrics[0]}
              stroke="#0088FE"
              fill="#0088FE"
              fillOpacity={0.3}
            />
          </AreaChart>
        );

      case 'scatter':
        return hasMultipleMetrics ? (
          <ScatterChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey={displayMetrics[0]}
              className="text-xs"
              tickFormatter={formatYAxis}
            />
            <YAxis
              dataKey={displayMetrics[1]}
              className="text-xs"
              tickFormatter={formatYAxis}
            />
            <Tooltip content={<CustomTooltip formatMetricValue={formatMetricValue} />} />
            <Legend />
            {data.slice(0, 10).map((row, index) => (
              <Scatter
                key={row.id || index}
                name={row.班级 || row.小组}
                fill={CHART_COLORS[index % CHART_COLORS.length]}
              />
            ))}
          </ScatterChart>
        ) : (
          <div className="flex items-center justify-center h-[350px] text-muted-foreground">
            散点图需要选择至少两个指标
          </div>
        );

      default:
        return null;
    }
  };

  return renderChart();
}

const CHART_COLORS = [
  '#0088FE',
  '#00C49F',
  '#FFBB28',
  '#FF8042',
  '#8884D8',
  '#82CA9D',
  '#FF6B6B',
  '#4ECDC4',
];

function CustomTooltip({ formatMetricValue, ...props }: any) {
  if (props.active && props.payload && props.payload.length) {
    return (
      <div className="bg-background border rounded-lg p-3 shadow-lg max-h-[300px] overflow-y-auto">
        <p className="font-medium mb-2">{props.label}</p>
        {props.payload.map((entry: any, index: number) => (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            {entry.name}: {formatMetricValue(entry.value, entry.dataKey)}
          </p>
        ))}
      </div>
    );
  }
  return null;
}
