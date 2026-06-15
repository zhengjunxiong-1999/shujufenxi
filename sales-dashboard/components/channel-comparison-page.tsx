'use client';

import { useState, useMemo, useEffect } from 'react';
import { ClassData } from '@/types';
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { MultiSelect } from '@/components/multi-select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { BarChart3, TrendingUp, ArrowUpDown, ArrowUp, ArrowDown, ExternalLink } from 'lucide-react';

// ---- 常量 ----

const CHART_COLORS = [
  '#0088FE', '#00C49F', '#FFBB28', '#FF8042',
  '#8884D8', '#82CA9D', '#FF6B6B', '#4ECDC4',
];

const coreMetricCategories = {
  基础指标: ['ROI', '转化率', '流水', '产值', '添加人数', '转化人数', '成本'],
  沉浸指标: ['高沉浸率', '高沉浸转率'],
  待支付: ['待支付率', '待支付转率'],
  定金保温: ['定金人数', '定金回收率', '保温进群', '保温到播'],
};

const processMetricCategories = {
  晨读数据: ['day1晨读', 'day2晨读', 'day3晨读', 'day4晨读', 'day5晨读'],
  到播数据: ['day1到播', 'day2到播', 'day3到播', 'day4到播', 'day5到播', 'day6到播', 'day7到播'],
  留存数据: ['day1留存', 'day2留存', 'day3留存', 'day4留存', 'day5留存', 'day6留存', 'day7留存'],
  回复时长: ['day0回复时长', 'day1回复时长', 'day2回复时长', 'day3回复时长'],
  转化数据: ['day3转率', 'day4转率', 'day5转率', 'day6转率', 'day7转率'],
  单数数据: ['day3单数', 'day4单数', 'day5单数', 'day6单数', 'day7单数'],
};

const DEFAULT_CORE_METRICS = ['ROI', '转化率', '高沉浸率', '流水', '添加人数'];
const DEFAULT_PROCESS_METRICS = ['day1到播', 'day3到播', 'day5到播', 'day1留存', 'day3留存'];

const allCoreMetrics = Object.values(coreMetricCategories).flat();
const allProcessMetrics = Object.values(processMetricCategories).flat();

// ---- 工具函数 ----

const isPercentageField = (key: string): boolean => {
  if (!key) return false;
  return (key.includes('率') || key.includes('占比') || key.includes('留存') ||
    key.includes('晨读') || key.includes('到播') || key.includes('发言') || key.includes('回复') ||
    key.includes('保温') || key.includes('拉黑') || key.includes('沉浸')) && !key.includes('时长') && !key.includes('人数');
};

const isCurrencyField = (key: string): boolean => {
  return key === '流水' || key === '产值' || key === '成本';
};

const formatMetricValue = (key: string, value: number): string => {
  if (value === null || value === undefined || isNaN(value)) return '-';
  if (isCurrencyField(key)) return Math.round(value).toLocaleString('zh-CN');
  if (key === 'ROI') return value.toFixed(2);
  if (isPercentageField(key)) {
    const displayValue = value > 1 ? value : value * 100;
    return `${displayValue.toFixed(2)}%`;
  }
  return Math.round(value).toLocaleString('zh-CN');
};

const formatTooltip = (value: number, metric: string): string => {
  if (isPercentageField(metric)) {
    const v = value > 1 ? value : value * 100;
    return `${v.toFixed(2)}%`;
  }
  if (isCurrencyField(metric)) return `¥${Math.round(value).toLocaleString('zh-CN')}`;
  if (metric === 'ROI') return value.toFixed(2);
  return Math.round(value).toLocaleString('zh-CN');
};

const formatYAxis = (metric: string) => (value: number) => {
  if (isPercentageField(metric)) {
    const v = value > 1 ? value : value * 100;
    return `${v.toFixed(0)}%`;
  }
  return Math.round(value).toLocaleString('zh-CN');
};

// ---- 聚合逻辑 ----

const SIMPLE_AVG_FIELDS = new Set([
  '成本',
  'day0回复时长', 'day1回复时长', 'day2回复时长', 'day3回复时长', 'day4回复时长', 'day5回复时长', 'day6回复时长', 'day7回复时长',
  'd3到播均弹幕', 'd4到播均弹幕', 'd5到播均弹幕', 'd6到播均弹幕',
  '个销占比',
]);

const WEIGHTED_RATE_FIELDS = new Set([
  'day1晨读', 'day2晨读', 'day3晨读', 'day4晨读', 'day5晨读',
  'day1到播', 'day2到播', 'day3到播', 'day4到播', 'day5到播', 'day6到播', 'day7到播',
  'day1留存', 'day2留存', 'day3留存', 'day4留存', 'day5留存', 'day6留存', 'day7留存',
  'day0发言', 'day1发言', 'day2发言', 'day3发言', 'day4发言', 'day5发言', 'day6发言', 'day7发言',
  'day0回复', 'day1回复', 'day2回复', 'day3回复', 'day4回复', 'day5回复', 'day6回复', 'day7回复',
  '高沉浸率', '高沉浸转率', '定金回收率',
  '待支付率', '待支付转率',
  'day3待支付率', 'day4待支付率', 'day5待支付率', 'day6待支付率', 'day7待支付率',
  'day3待支付转率', 'day4待支付转率', 'day5待支付转率', 'day6待支付转率', 'day7待支付转率',
  'd3到播待支付率', 'd4到播待支付率', 'd5下午到播待支付率', 'd5晚上到播待支付率', 'd6晚上到播待支付率', 'd7到播待支付率',
  'd3到播待支付转率', 'd4到播待支付转率', 'd5下午到播待支付转率', 'd5晚上到播待支付转率', 'd6晚上到播待支付转率', 'd7到播待支付转率',
  'day3出单占比', 'day4出单占比', 'day5出单占比', 'day6出单占比', 'day7出单占比',
  '保温进群', '保温到播', '保温拉黑',
]);

function aggregateByPeriodGroup(data: ClassData[]): ClassData[] {
  const map = new Map<string, { data: ClassData; count: number; sums: Record<string, number>; weightedSums: Record<string, number> }>();

  data.forEach((row) => {
    const key = `${row.营期}-${row.小组}`;
    if (!map.has(key)) {
      map.set(key, {
        data: { ...row, id: key, 班级: row.小组 },
        count: 0,
        sums: {},
        weightedSums: {},
      });
    }
    const info = map.get(key)!;
    info.count += 1;
    const addNum = typeof row.添加人数 === 'number' ? row.添加人数 : parseFloat(String(row.添加人数 ?? 0)) || 0;
    Object.keys(row).forEach((k) => {
      if (!['营期', '月份', '小组', '班级', 'id', '项目', '开营时间', '大组', '二级渠道'].includes(k)) {
        const num = typeof row[k as keyof ClassData] === 'number'
          ? row[k as keyof ClassData] as number
          : parseFloat(String(row[k as keyof ClassData] ?? 0));
        if (!isNaN(num)) {
          info.sums[k] = (info.sums[k] || 0) + num;
          if (addNum > 0) {
            info.weightedSums[k] = (info.weightedSums[k] || 0) + num * addNum;
          }
        }
      }
    });
  });

  const S = (sums: Record<string, number>, key: string) => sums[key] || 0;

  const result: ClassData[] = [];
  map.forEach((info) => {
    const row = { ...info.data };
    // 默认：非比率字段直接求和
    Object.keys(info.sums).forEach((k) => {
      if (SIMPLE_AVG_FIELDS.has(k)) {
        (row as any)[k] = info.count > 0 ? info.sums[k] / info.count : 0;
      } else {
        (row as any)[k] = info.sums[k];
      }
    });

    const totalAdd = S(info.sums, '添加人数');
    const totalCost = S(info.sums, '成本');
    const totalRevenue = S(info.sums, '流水');
    const totalConv = S(info.sums, '转化人数');

    // 加权平均：以添加人数为权重
    if (totalAdd > 0) {
      for (const key of WEIGHTED_RATE_FIELDS) {
        if (info.weightedSums[key] !== undefined) {
          (row as any)[key] = info.weightedSums[key] / totalAdd;
        }
      }
      // 分子/分母重算
      (row as any)['转化率'] = totalConv / totalAdd;
      (row as any)['产值'] = totalRevenue / totalAdd;
      for (const day of [3, 4, 5, 6, 7]) {
        const day单数 = S(info.sums, `day${day}单数`);
        (row as any)[`day${day}转率`] = day单数 / totalAdd;
        (row as any)[`day${day}到播转率`] = day单数 / totalAdd;
        (row as any)[`day${day}出单占比`] = day单数 / totalAdd;
      }
    }
    if (totalCost > 0) {
      (row as any)['ROI'] = totalRevenue / totalCost;
    }
    if (totalConv > 0) {
      (row as any)['个销占比'] = S(info.sums, '个销占比') > 0 ? S(info.sums, '个销占比') / info.count : 0;
    }

    result.push(row);
  });
  return result;
}

// ---- KPI 卡片 ----

function KPICard({ title, value, icon: Icon }: { title: string; value: string; icon: React.ElementType }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
          <Icon className="h-3.5 w-3.5" />
          {title}
        </div>
        <div className="text-lg font-bold">{value}</div>
      </CardContent>
    </Card>
  );
}

// ---- 图表区域 ----

type ChartType = 'bar' | 'line';

function ComparisonChart({
  title,
  data,
  metrics,
  chartType,
  onChartTypeChange,
  onMetricsChange,
  metricCategories,
  allMetricsList,
}: {
  title: string;
  data: ClassData[];
  metrics: string[];
  chartType: ChartType;
  onChartTypeChange: (t: ChartType) => void;
  onMetricsChange: (m: string[]) => void;
  metricCategories: Record<string, string[]>;
  allMetricsList: string[];
}) {
  const chartData = useMemo(() => {
    if (data.length === 0 || metrics.length === 0) return [];
    return data.map((row) => {
      const point: Record<string, string | number> = {
        name: `第${row.营期}期 ${row.小组}`,
      };
      metrics.forEach((m) => {
        const val = row[m as keyof ClassData];
        point[m] = typeof val === 'number' ? val : parseFloat(String(val ?? 0));
      });
      return point;
    });
  }, [data, metrics]);

  const ChartComponent = chartType === 'bar' ? BarChart : LineChart;

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          <div className="flex items-center gap-2">
            <div className="flex bg-muted/50 rounded-lg p-0.5">
              <button
                onClick={() => onChartTypeChange('bar')}
                className={`px-2 py-1 rounded text-xs ${chartType === 'bar' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground'}`}
              >柱状</button>
              <button
                onClick={() => onChartTypeChange('line')}
                className={`px-2 py-1 rounded text-xs ${chartType === 'line' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground'}`}
              >折线</button>
            </div>
            <MultiSelect
              options={allMetricsList}
              selected={metrics}
              onChange={onMetricsChange}
              placeholder="选择指标"
              groups={metricCategories}
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {chartData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
            暂无数据，请选择渠道和筛选条件
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <ChartComponent data={chartData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-15} textAnchor="end" height={50} />
              {metrics.map((m, i) => (
                <YAxis
                  key={m}
                  yAxisId={i === 0 ? 'left' : `right-${i}`}
                  orientation={i === 0 ? 'left' : 'right'}
                  tickFormatter={formatYAxis(m)}
                  width={60}
                  tick={{ fontSize: 10 }}
                />
              ))}
              <Tooltip
                formatter={(value: any, name: any) => [formatTooltip(Number(value), name), name]}
                contentStyle={{ fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {metrics.map((m, i) => {
                const color = CHART_COLORS[i % CHART_COLORS.length];
                if (chartType === 'bar') {
                  return <Bar key={m} dataKey={m} fill={color} yAxisId={i === 0 ? 'left' : `right-${i}`} radius={[4, 4, 0, 0]} />;
                }
                return <Line key={m} type="monotone" dataKey={m} stroke={color} yAxisId={i === 0 ? 'left' : `right-${i}`} strokeWidth={2} dot={{ r: 4 }} />;
              })}
            </ChartComponent>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

// ---- 主组件 ----

interface ChannelComparisonPageProps {
  initialData: ClassData[];
}

const STORAGE_KEY = 'channel-comparison-config';

interface SavedConfig {
  selectedChannels: string[];
  selectedPeriods: number[];
  selectedGroups: string[];
  coreChartType: ChartType;
  processChartType: ChartType;
  coreMetrics: string[];
  processMetrics: string[];
}

function loadConfig(): SavedConfig | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return null;
}

export function ChannelComparisonPage({ initialData }: ChannelComparisonPageProps) {
  const saved = loadConfig();
  const [selectedChannels, setSelectedChannels] = useState<string[]>(saved?.selectedChannels ?? []);
  const [selectedPeriods, setSelectedPeriods] = useState<number[]>(saved?.selectedPeriods ?? []);
  const [selectedGroups, setSelectedGroups] = useState<string[]>(saved?.selectedGroups ?? []);
  const [coreChartType, setCoreChartType] = useState<ChartType>(saved?.coreChartType ?? 'bar');
  const [processChartType, setProcessChartType] = useState<ChartType>(saved?.processChartType ?? 'bar');
  const [coreMetrics, setCoreMetrics] = useState<string[]>(saved?.coreMetrics ?? DEFAULT_CORE_METRICS);
  const [processMetrics, setProcessMetrics] = useState<string[]>(saved?.processMetrics ?? DEFAULT_PROCESS_METRICS);
  const [sortKey, setSortKey] = useState<string>('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc' | 'none'>('none');

  // 保存配置到 localStorage
  useEffect(() => {
    try {
      const config: SavedConfig = {
        selectedChannels, selectedPeriods, selectedGroups,
        coreChartType, processChartType, coreMetrics, processMetrics,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {}
  }, [selectedChannels, selectedPeriods, selectedGroups, coreChartType, processChartType, coreMetrics, processMetrics]);

  // 新窗口打开
  const openInNewTab = () => {
    const url = `${window.location.origin}${window.location.pathname}?page=channel`;
    window.open(url, '_blank');
  };

  // 可选渠道
  const channels = useMemo(() =>
    Array.from(new Set(initialData.map((d) => d.二级渠道))).filter(Boolean).sort((a, b) => a.localeCompare(b, 'zh')),
    [initialData]
  );

  // 筛选后数据
  const filteredData = useMemo(() => {
    let data = initialData;
    if (selectedChannels.length > 0) {
      data = data.filter((row) => selectedChannels.includes(row.二级渠道));
    }
    if (selectedPeriods.length > 0) {
      data = data.filter((row) => selectedPeriods.includes(Number(row.营期)));
    }
    if (selectedGroups.length > 0) {
      data = data.filter((row) => selectedGroups.includes(row.小组));
    }
    return data;
  }, [initialData, selectedChannels, selectedPeriods, selectedGroups]);

  // 渠道筛选后的可选营期和小组
  const channelData = useMemo(() =>
    selectedChannels.length > 0 ? initialData.filter((row) => selectedChannels.includes(row.二级渠道)) : initialData,
    [initialData, selectedChannels]
  );
  const periods = useMemo(() =>
    Array.from(new Set(channelData.map((d) => d.营期))).sort((a, b) => a - b),
    [channelData]
  );
  const groups = useMemo(() =>
    Array.from(new Set(channelData.map((d) => d.小组))).filter(Boolean).sort((a, b) => a.localeCompare(b, 'zh')),
    [channelData]
  );

  // 聚合数据
  const aggregatedData = useMemo(() =>
    aggregateByPeriodGroup(filteredData),
    [filteredData]
  );

  // 排序后数据
  const sortedData = useMemo(() => {
    if (sortKey === '' || sortDir === 'none') return aggregatedData;
    const sorted = [...aggregatedData].sort((a, b) => {
      const va = typeof a[sortKey as keyof ClassData] === 'number' ? a[sortKey as keyof ClassData] as number : parseFloat(String(a[sortKey as keyof ClassData] ?? 0));
      const vb = typeof b[sortKey as keyof ClassData] === 'number' ? b[sortKey as keyof ClassData] as number : parseFloat(String(b[sortKey as keyof ClassData] ?? 0));
      return sortDir === 'asc' ? va - vb : vb - va;
    });
    return sorted;
  }, [aggregatedData, sortKey, sortDir]);

  // KPI 计算（分子/分母）
  const kpi = useMemo(() => {
    if (filteredData.length === 0) return { roi: '-', convRate: '-', immersiveRate: '-', totalAdd: '-', totalRevenue: '-', totalHuoke: '-' };
    const getSum = (key: string) => filteredData.reduce((s, r) => {
      const v = r[key as keyof ClassData];
      return s + (typeof v === 'number' ? v : parseFloat(String(v ?? 0)));
    }, 0);
    const totalCost = getSum('成本');
    const totalRevenue = getSum('流水');
    const totalAdd = getSum('添加人数');
    const totalOrders = getSum('转化人数');
    const total单数 = filteredData.reduce((s, r) => {
      let daySum = 0;
      Object.keys(r).forEach((k) => {
        if (k.includes('单数') && !k.includes('直播单数')) {
          const v = r[k as keyof ClassData];
          daySum += typeof v === 'number' ? v : parseFloat(String(v ?? 0));
        }
      });
      return s + daySum;
    }, 0);
    const totalImmersive = getSum('高沉浸人数') || 0;
    const avgImmersiveRate = filteredData.reduce((s, r) => {
      const v = r['高沉浸率' as keyof ClassData];
      return s + (typeof v === 'number' ? v : parseFloat(String(v ?? 0)));
    }, 0) / filteredData.length;

    return {
      roi: totalCost > 0 ? (totalRevenue / totalCost).toFixed(2) : '-',
      convRate: totalAdd > 0 ? `${(total单数 / totalAdd * 100).toFixed(2)}%` : '-',
      immersiveRate: `${(avgImmersiveRate * 100).toFixed(2)}%`,
      totalAdd: totalAdd.toLocaleString('zh-CN'),
      totalRevenue: `¥${totalRevenue.toLocaleString('zh-CN')}`,
    };
  }, [filteredData]);

  // 排序点击
  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((prev) => prev === 'none' ? 'desc' : prev === 'desc' ? 'asc' : 'none');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  // 重置
  const handleReset = () => {
    setSelectedChannels([]);
    setSelectedPeriods([]);
    setSelectedGroups([]);
    setCoreMetrics(DEFAULT_CORE_METRICS);
    setProcessMetrics(DEFAULT_PROCESS_METRICS);
    setSortKey('');
    setSortDir('none');
  };

  // 表格列：所有可选指标
  const tableMetrics = useMemo(() => [...allCoreMetrics, ...allProcessMetrics], []);

  // 表格单元格色阶
  const getCellBg = (value: number, metric: string, max: number, min: number): string | undefined => {
    if (max === min || isNaN(value) || value === 0) return undefined;
    const range = max - min;
    const ratio = (value - min) / range;
    const alpha = 0.08 + (1 - ratio) * 0.35;
    if (ratio >= 0.5) return `rgba(147, 197, 253, ${alpha})`;
    return `rgba(37, 99, 235, ${alpha})`;
  };

  // 表格指标统计
  const tableStats = useMemo(() => {
    const stats: Record<string, { max: number; min: number }> = {};
    tableMetrics.forEach((m) => {
      const values = aggregatedData.map((r) => {
        const v = r[m as keyof ClassData];
        return typeof v === 'number' ? v : parseFloat(String(v ?? 0));
      }).filter((v) => !isNaN(v));
      if (values.length > 0) {
        stats[m] = { max: Math.max(...values), min: Math.min(...values) };
      }
    });
    return stats;
  }, [aggregatedData, tableMetrics]);

  const SortIcon = ({ field }: { field: string }) => {
    if (sortKey !== field || sortDir === 'none') return <ArrowUpDown className="h-3 w-3 inline ml-1 opacity-40" />;
    if (sortDir === 'asc') return <ArrowUp className="h-3 w-3 inline ml-1" />;
    return <ArrowDown className="h-3 w-3 inline ml-1" />;
  };

  if (initialData.length === 0) {
    return (
      <div className="ml-2 p-6 flex items-center justify-center h-screen text-muted-foreground">
        请先在班级或小组页面上传 Excel 数据
      </div>
    );
  }

  return (
    <div className="ml-2 p-6 space-y-4 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">渠道对比看板</h2>
        <button
          onClick={openInNewTab}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs border rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          新窗口打开
        </button>
      </div>

      {/* 筛选栏 */}
      <Card>
        <CardContent className="p-4">
          <div className="grid gap-4 md:grid-cols-4 items-end">
            <div className="space-y-2">
              <Label>渠道（多选）</Label>
              <MultiSelect
                options={channels}
                selected={selectedChannels}
                onChange={setSelectedChannels}
                placeholder="选择渠道"
              />
            </div>
            <div className="space-y-2">
              <Label>营期（多选）</Label>
              <MultiSelect
                options={periods.map((p) => `第${p}期`)}
                selected={selectedPeriods.map((p) => `第${p}期`)}
                onChange={(vals) => setSelectedPeriods(vals.map((v) => Number(v.replace('第', '').replace('期', ''))))}
                placeholder="选择营期"
              />
            </div>
            <div className="space-y-2">
              <Label>小组（多选）</Label>
              <MultiSelect
                options={groups}
                selected={selectedGroups}
                onChange={setSelectedGroups}
                placeholder="选择小组"
              />
            </div>
            <div className="space-y-2">
              <button
                onClick={handleReset}
                className="w-full px-4 py-2 border rounded-md text-sm text-muted-foreground hover:bg-accent transition-colors"
              >
                重置筛选
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedChannels.length > 0 && filteredData.length > 0 && (
        <>
          {/* KPI 卡片 */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <KPICard title="平均 ROI" value={kpi.roi} icon={BarChart3} />
            <KPICard title="平均转化率" value={kpi.convRate} icon={TrendingUp} />
            <KPICard title="平均高沉浸率" value={kpi.immersiveRate} icon={TrendingUp} />
            <KPICard title="总添加人数" value={kpi.totalAdd} icon={BarChart3} />
            <KPICard title="总流水" value={kpi.totalRevenue} icon={BarChart3} />
          </div>

          {/* 图表区域 */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <ComparisonChart
              title="核心指标对比"
              data={sortedData}
              metrics={coreMetrics}
              chartType={coreChartType}
              onChartTypeChange={setCoreChartType}
              onMetricsChange={setCoreMetrics}
              metricCategories={coreMetricCategories}
              allMetricsList={allCoreMetrics}
            />
            <ComparisonChart
              title="过程指标对比"
              data={sortedData}
              metrics={processMetrics}
              chartType={processChartType}
              onChartTypeChange={setProcessChartType}
              onMetricsChange={setProcessMetrics}
              metricCategories={processMetricCategories}
              allMetricsList={allProcessMetrics}
            />
          </div>

          {/* 对比数据表格 */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                {selectedChannels.join('、')} 渠道 - 数据对比明细
                {aggregatedData.length > 0 && (
                  <span className="text-muted-foreground font-normal ml-2">（共 {aggregatedData.length} 个分组）</span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-auto max-h-[500px]">
                <table className="w-full text-xs border-collapse">
                  <thead className="sticky top-0 bg-muted/80 backdrop-blur-sm z-10">
                    <tr>
                      <th className="sticky left-0 z-20 border px-2 py-2 text-left font-medium cursor-pointer whitespace-nowrap bg-muted/80 min-w-[72px]" onClick={() => handleSort('营期')}>
                        营期 <SortIcon field="营期" />
                      </th>
                      <th className="sticky left-[72px] z-20 border px-2 py-2 text-left font-medium cursor-pointer whitespace-nowrap bg-muted/80 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]" onClick={() => handleSort('小组')}>
                        小组 <SortIcon field="小组" />
                      </th>
                      {tableMetrics.map((m) => (
                        <th
                          key={m}
                          className="border px-2 py-2 text-right font-medium cursor-pointer whitespace-nowrap"
                          onClick={() => handleSort(m)}
                        >
                          {m} <SortIcon field={m} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sortedData.map((row) => (
                      <tr key={row.id} className="hover:bg-muted/30">
                        <td className="sticky left-0 z-10 border px-2 py-1.5 whitespace-nowrap bg-background min-w-[72px]">第{row.营期}期</td>
                        <td className="sticky left-[72px] z-10 border px-2 py-1.5 whitespace-nowrap bg-background shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]">{row.小组}</td>
                        {tableMetrics.map((m) => {
                          const val = row[m as keyof ClassData];
                          const numVal = typeof val === 'number' ? val : parseFloat(String(val ?? 0));
                          const st = tableStats[m];
                          const bg = st ? getCellBg(numVal, m, st.max, st.min) : undefined;
                          return (
                            <td
                              key={m}
                              className="border px-2 py-1.5 text-right whitespace-nowrap"
                              style={bg ? { backgroundColor: bg } : undefined}
                            >
                              {formatMetricValue(m, numVal)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                    {sortedData.length === 0 && (
                      <tr>
                        <td colSpan={tableMetrics.length + 2} className="border px-2 py-8 text-center text-muted-foreground">
                          该渠道暂无匹配数据
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {selectedChannels.length > 0 && filteredData.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            该渠道暂无数据
          </CardContent>
        </Card>
      )}

      {selectedChannels.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            请先选择一个渠道开始对比分析
          </CardContent>
        </Card>
      )}
    </div>
  );
}
