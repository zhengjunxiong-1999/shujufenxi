'use client';

import { useMemo, useState } from 'react';
import { ClassData } from '@/types';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type ChartType = 'line' | 'bar' | 'pie';

interface ChartsProps {
  data: ClassData[];
  displayMetrics: string[];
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

export function Charts({ data, displayMetrics }: ChartsProps) {
  const [chartType, setChartType] = useState<ChartType>('line');

  // 判断字段是否应该显示为百分比
  const isPercentageField = (key: string): boolean => {
    if (!key) return false;
    if (key.includes('率') || key.includes('占比') || key.includes('沉浸')) {
      return true;
    }
    const dayPercentageFields = [
      '晨读', '到播', '留存', '发言', '回复',
      '保温', '拉黑', '回收率'
    ];
    return dayPercentageFields.some(field => key.includes(field));
  };

  const formatMetricValue = (value: number, metricName: string) => {
    if (!metricName) return String(value);
    if (isPercentageField(metricName)) {
      const displayValue = value > 1 ? value : value * 100;
      if (displayValue > 100) {
        console.warn(`${metricName} 的值 ${displayValue}% 超过100%，请检查原始数据`);
      }
      return `${displayValue.toFixed(2)}%`;
    }
    if (metricName === '流水' || metricName === '产值' || metricName === '成本') {
      return new Intl.NumberFormat('zh-CN', {
        style: 'currency',
        currency: 'CNY',
      }).format(value);
    }
    if (metricName === 'ROI') {
      return value.toFixed(2);
    }
    return Math.round(value).toLocaleString('zh-CN');
  };

  const formatYAxis = (value: number) => {
    if (displayMetrics.length > 0 && isPercentageField(displayMetrics[0])) {
      const displayValue = value > 1 ? value : value * 100;
      return `${displayValue.toFixed(0)}%`;
    }
    if (displayMetrics.length > 0 && displayMetrics[0] === 'ROI') {
      return value.toFixed(2);
    }
    return Math.round(value).toLocaleString('zh-CN');
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      // 判断当前是否是多指标模式：label是指标名称（如"day1晨读"）
      const isMultiMetricMode = label && (isPercentageField(label) ||
                                displayMetrics.includes(label));

      return (
        <div className="bg-background border rounded-lg p-3 shadow-lg max-h-[300px] overflow-y-auto">
          <p className="font-medium mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {formatMetricValue(entry.value, isMultiMetricMode ? label : (entry.dataKey || entry.name))}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // 准备图表数据
  const chartData = useMemo(() => {
    return displayMetrics.map((metric) => {
      const dataPoint: any = {
        name: metric,
      };

      data.forEach((row) => {
        const value = row[metric as keyof ClassData];
        const numValue = typeof value === 'number' ? value : parseFloat(value as string);
        if (!isNaN(numValue) && numValue !== null && numValue !== undefined) {
          dataPoint[row.班级] = numValue;
        }
      });

      return dataPoint;
    });
  }, [data, displayMetrics]);

  // 按小组分组数据
  const groupData = useMemo(() => {
    return data.reduce((acc, row) => {
      const group = row.小组;
      if (!acc[group]) {
        acc[group] = { name: group, count: 0, metrics: {} as any };
      }
      acc[group].count += 1;
      displayMetrics.forEach((metric) => {
        const value = row[metric as keyof ClassData];
        const numValue = typeof value === 'number' ? value : parseFloat(value as string);
        if (!acc[group].metrics[metric]) {
          acc[group].metrics[metric] = 0;
        }
        if (!isNaN(numValue) && numValue !== null && numValue !== undefined) {
          acc[group].metrics[metric] += numValue;
        }
      });
      return acc;
    }, {} as Record<string, any>);
  }, [data, displayMetrics]);

  const groupChartData = useMemo(() => {
    return displayMetrics.map((metric) => {
      const dataPoint: any = {
        name: metric,
      };

      Object.values(groupData).forEach((item: any) => {
        dataPoint[item.name] = item.count > 0 ? item.metrics[metric] / item.count : 0;
      });

      return dataPoint;
    });
  }, [displayMetrics, groupData]);

  const hasMultipleMetrics = displayMetrics.length > 1;

  // 渲染图表的函数
  const renderChart = (dataToRender: any[]) => {
    if (displayMetrics.length === 0 || dataToRender.length === 0) {
      return (
        <div className="flex items-center justify-center h-[350px] text-muted-foreground">
          请选择要查看的指标
        </div>
      );
    }

    const colors = CHART_COLORS;

    switch (chartType) {
      case 'line':
        return hasMultipleMetrics ? (
          <LineChart data={dataToRender}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="name"
              className="text-xs"
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis className="text-xs" tickFormatter={formatYAxis} />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            {data.slice(0, 10).map((row, index) => {
              const key = row.id || `${row.班级}-${index}`;
              return (
                <Line
                  key={key}
                  name={row.班级}
                  type="monotone"
                  dataKey={row.班级}
                  stroke={colors[index % colors.length]}
                  strokeWidth={2}
                  dot={{ fill: colors[index % colors.length] }}
                  connectNulls={false}
                />
              );
            })}
          </LineChart>
        ) : (
          // 单指标：显示各班级在该指标上的数值
          <LineChart data={data.slice(0, 10)}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="班级" className="text-xs" angle={-45} textAnchor="end" height={60} />
            <YAxis className="text-xs" tickFormatter={formatYAxis} />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            {data.slice(0, 10).map((row, index) => {
              const key = row.id || `${row.班级}-${index}`;
              return (
                <Line
                  key={key}
                  name={row.班级}
                  type="monotone"
                  dataKey={displayMetrics[0]}
                  stroke={colors[index % colors.length]}
                  strokeWidth={2}
                  dot={{ fill: colors[index % colors.length] }}
                />
              );
            })}
          </LineChart>
        );

      case 'bar':
        return hasMultipleMetrics ? (
          <BarChart data={dataToRender}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="name"
              className="text-xs"
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis className="text-xs" tickFormatter={formatYAxis} />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            {data.slice(0, 10).map((row, index) => {
              const key = row.id || `${row.班级}-${index}`;
              return (
                <Bar
                  key={key}
                  name={row.班级}
                  dataKey={row.班级}
                  fill={colors[index % colors.length]}
                />
              );
            })}
          </BarChart>
        ) : (
          // 单指标：显示各班级在该指标上的数值
          <BarChart data={data.slice(0, 15)} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              type="number"
              className="text-xs"
              tickFormatter={formatYAxis}
            />
            <YAxis dataKey="班级" type="category" width={100} className="text-xs" />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey={displayMetrics[0]} fill="#0088FE" name={displayMetrics[0]} />
          </BarChart>
        );

      case 'pie':
        // 饼图：只显示第一个指标的数据分布
        // 需要重新组织数据：每个班级作为一个数据点
        const pieData = data.slice(0, 8).map((row, index) => {
          const value = row[displayMetrics[0] as keyof ClassData];
          return {
            name: row.班级 || `班级${index + 1}`,
            value: typeof value === 'number' ? value : parseFloat(value as string) || 0,
          };
        }).filter(item => item.value > 0); // 只显示有值的班级

        if (pieData.length === 0) {
          return (
            <div className="flex items-center justify-center h-[350px] text-muted-foreground">
              饼图需要选择有数据的指标
            </div>
          );
        }

        return (
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => {
                return `${name} ${((percent ?? 0) * 100).toFixed(1)}%`;
              }}
              outerRadius={120}
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend />
          </PieChart>
        );

      default:
        return <div className="flex items-center justify-center h-[350px] text-muted-foreground">
          请选择图表类型
        </div>;
    }
  };

  return (
    <div>
      <Tabs defaultValue="class" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="class">班级排行</TabsTrigger>
          <TabsTrigger value="group">小组对比</TabsTrigger>
        </TabsList>

        <TabsContent value="class">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">班级数据对比</span>
            <select
              value={chartType}
              onChange={(e) => setChartType(e.target.value as ChartType)}
              className="px-3 py-1.5 text-sm border rounded-md bg-background hover:bg-muted transition-colors cursor-pointer"
            >
              <option value="line">折线图</option>
              <option value="bar">柱状图</option>
              <option value="pie">饼图</option>
            </select>
          </div>
          {displayMetrics.length === 0 ? (
            <div className="flex items-center justify-center h-[300px] text-muted-foreground">
              请选择要查看的指标
            </div>
          ) : data.length === 0 ? (
            <div className="flex items-center justify-center h-[300px] text-muted-foreground">
              当前筛选条件下无有效数据
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={480}>
              {renderChart(chartData)}
            </ResponsiveContainer>
          )}
        </TabsContent>

        <TabsContent value="group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">小组数据对比</span>
            <select
              value={chartType}
              onChange={(e) => setChartType(e.target.value as ChartType)}
              className="px-3 py-1.5 text-sm border rounded-md bg-background hover:bg-muted transition-colors cursor-pointer"
            >
              <option value="line">折线图</option>
              <option value="bar">柱状图</option>
              <option value="pie">饼图</option>
            </select>
          </div>
          {displayMetrics.length === 0 ? (
            <div className="flex items-center justify-center h-[300px] text-muted-foreground">
              请选择要查看的指标
            </div>
          ) : Object.keys(groupData).length === 0 ? (
            <div className="flex items-center justify-center h-[300px] text-muted-foreground">
              当前筛选条件下无有效数据
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={480}>
              {renderChart(groupChartData)}
            </ResponsiveContainer>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
