'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { ClassData } from '@/types';
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { MultiSelect } from '@/components/multi-select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { BarChart3, TrendingUp, ExternalLink } from 'lucide-react';

// ---- 常量 ----

const MONITOR_COLOR = '#0088FE';
const CHANNEL_AVG_COLOR = '#FF8042';

const STORAGE_KEY = 'monitor-comparison-config';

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

const DEFAULT_CORE_METRICS = ['ROI', '转化率', '流水', '添加人数'];
const DEFAULT_PROCESS_METRICS = ['day1到播', 'day3到播', 'day5到播', 'day1留存', 'day3留存'];

const allCoreMetrics = Object.values(coreMetricCategories).flat();
const allProcessMetrics = Object.values(processMetricCategories).flat();

// ---- 工具函数 ----

function extractMonitorName(班级: string): string {
  const match = 班级.match(/^[^(—\-]+/);
  return match ? match[0].trim() : 班级.trim();
}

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

// ---- 数据处理 ----

interface ChartDataPoint {
  name: string;
  period: number;
  [key: string]: string | number;
}

function getMetricValue(row: ClassData, metric: string): number {
  const v = row[metric as keyof ClassData];
  return typeof v === 'number' ? v : parseFloat(String(v ?? 0));
}

function getRatioFormula(metric: string): [string, string] | null {
  const formulas: Record<string, [string, string]> = {
    'ROI': ['流水', '成本'],
    '产值': ['流水', '添加人数'],
  };
  if (formulas[metric]) return formulas[metric];

  // dayN转率 → dayN单数 / dayN到播
  const dayRate = metric.match(/^day(\d+)转率$/);
  if (dayRate) return [`day${dayRate[1]}单数`, `day${dayRate[1]}到播`];

  // dayN到播转率 → dayN直播单数 / dayN到播
  const dayArrival = metric.match(/^day(\d+)到播转率$/);
  if (dayArrival) return [`day${dayArrival[1]}直播单数`, `day${dayArrival[1]}到播`];

  // dayN出单占比 → dayN单数 / 添加人数
  const dayOrder = metric.match(/^day(\d+)出单占比$/);
  if (dayOrder) return [`day${dayOrder[1]}单数`, '添加人数'];

  return null;
}

function calcRatio(rows: ClassData[], numKey: string, denKey: string): number {
  const numSum = rows.reduce((s, r) => s + getMetricValue(r, numKey), 0);
  const denSum = rows.reduce((s, r) => s + getMetricValue(r, denKey), 0);
  return denSum > 0 ? numSum / denSum : 0;
}

function calcAvg(rows: ClassData[], metric: string): number {
  const vals = rows.map((r) => getMetricValue(r, metric)).filter((v) => !isNaN(v) && v !== 0);
  return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
}

function calcWeightedAvg(rows: ClassData[], metric: string): number {
  let weightedSum = 0;
  let totalWeight = 0;
  for (const r of rows) {
    const val = getMetricValue(r, metric);
    const weight = getMetricValue(r, '添加人数');
    if (!isNaN(val) && weight > 0) {
      weightedSum += val * weight;
      totalWeight += weight;
    }
  }
  return totalWeight > 0 ? weightedSum / totalWeight : 0;
}

function buildChartData(
  initialData: ClassData[],
  selectedPeriods: number[],
  selectedMonitor: string,
  selectedChannel: string,
  metrics: string[],
): ChartDataPoint[] {
  let monitorRows = initialData.filter((r) => extractMonitorName(r.班级) === selectedMonitor);
  if (selectedPeriods.length > 0) {
    monitorRows = monitorRows.filter((r) => selectedPeriods.includes(r.营期));
  }
  if (selectedChannel) {
    monitorRows = monitorRows.filter((r) => r.二级渠道 === selectedChannel);
  }
  if (monitorRows.length === 0) return [];

  const periods = Array.from(new Set(monitorRows.map((r) => r.营期))).sort((a, b) => a - b);

  return periods.map((period) => {
    const point: ChartDataPoint = { name: `第${period}期`, period };

    const monitorPeriodRows = monitorRows.filter((r) => r.营期 === period);
    const channelPeriodRows = initialData.filter(
      (r) => r.二级渠道 === selectedChannel && r.营期 === period,
    );

    metrics.forEach((metric) => {
      const formula = getRatioFormula(metric);
      if (formula) {
        const [numKey, denKey] = formula;
        point[metric] = calcRatio(monitorPeriodRows, numKey, denKey);
        point[`${metric}-channelAvg`] = calcRatio(channelPeriodRows, numKey, denKey);
      } else if (isPercentageField(metric)) {
        point[metric] = calcWeightedAvg(monitorPeriodRows, metric);
        point[`${metric}-channelAvg`] = calcWeightedAvg(channelPeriodRows, metric);
      } else {
        point[metric] = calcAvg(monitorPeriodRows, metric);
        point[`${metric}-channelAvg`] = calcAvg(channelPeriodRows, metric);
      }
    });

    return point;
  });
}

// ---- KPI 卡片 ----

function KPICard({ title, value, subtitle, icon: Icon }: {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ElementType;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
          <Icon className="h-3.5 w-3.5" />
          {title}
        </div>
        <div className="text-lg font-bold">{value}</div>
        {subtitle && <div className="text-xs text-muted-foreground mt-1">{subtitle}</div>}
      </CardContent>
    </Card>
  );
}

// ---- 单指标对比图 ----

type ChartType = 'bar' | 'line';

function MetricComparisonChart({
  metric,
  chartData,
  monitorName,
  channelName,
  chartType,
}: {
  metric: string;
  chartData: ChartDataPoint[];
  monitorName: string;
  channelName: string;
  chartType: ChartType;
}) {
  const ChartComponent = chartType === 'bar' ? BarChart : LineChart;
  const monitorLabel = monitorName;
  const avgLabel = `${channelName}均值`;

  return (
    <Card>
      <CardHeader className="pb-1 pt-3 px-3">
        <CardTitle className="text-xs font-medium" style={{ writingMode: 'horizontal-tb' }}>{metric}</CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        {chartData.length === 0 ? (
          <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">暂无数据</div>
        ) : (
          <>
            <ResponsiveContainer width="100%" height={180}>
              <ChartComponent data={chartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tickFormatter={formatYAxis(metric)} width={55} tick={{ fontSize: 9 }} />
                <Tooltip
                  formatter={(value: any, name: any) => [formatTooltip(Number(value), metric), name]}
                  contentStyle={{ fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                {chartType === 'bar' ? (
                  <>
                    <Bar dataKey={metric} name={monitorLabel} fill={MONITOR_COLOR} radius={[3, 3, 0, 0]} />
                    <Bar dataKey={`${metric}-channelAvg`} name={avgLabel} fill={CHANNEL_AVG_COLOR} radius={[3, 3, 0, 0]} />
                  </>
                ) : (
                  <>
                    <Line type="monotone" dataKey={metric} name={monitorLabel} stroke={MONITOR_COLOR} strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey={`${metric}-channelAvg`} name={avgLabel} stroke={CHANNEL_AVG_COLOR} strokeWidth={2} strokeDasharray="5 5" dot={{ r: 2 }} />
                  </>
                )}
              </ChartComponent>
            </ResponsiveContainer>
            {/* 数据明细表 */}
            <div className="mt-2 rounded-md border overflow-hidden">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="py-1 px-2 text-left font-medium text-muted-foreground w-[72px]">营期</th>
                    {chartData.map((d) => (
                      <th key={d.name} className="py-1 px-1 text-center font-medium">{d.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t">
                    <td className="py-1 px-2 text-left font-medium" style={{ color: MONITOR_COLOR }}>{monitorLabel}</td>
                    {chartData.map((d) => {
                      const mVal = (d[metric] as number) || 0;
                      return <td key={d.name} className="py-1 px-1 text-center tabular-nums">{formatMetricValue(metric, mVal)}</td>;
                    })}
                  </tr>
                  <tr className="border-t bg-muted/20">
                    <td className="py-1 px-2 text-left text-muted-foreground">{avgLabel}</td>
                    {chartData.map((d) => {
                      const cVal = (d[`${metric}-channelAvg`] as number) || 0;
                      return <td key={d.name} className="py-1 px-1 text-center tabular-nums text-muted-foreground">{formatMetricValue(metric, cVal)}</td>;
                    })}
                  </tr>
                  <tr className="border-t">
                    <td className="py-1 px-2 text-left font-medium text-muted-foreground">差值</td>
                    {chartData.map((d) => {
                      const mVal = (d[metric] as number) || 0;
                      const cVal = (d[`${metric}-channelAvg`] as number) || 0;
                      const diff = mVal - cVal;
                      const color = diff > 0 ? 'text-green-600' : diff < 0 ? 'text-red-600' : 'text-muted-foreground';
                      const prefix = diff > 0 ? '+' : '';
                      return (
                        <td key={d.name} className={`py-1 px-1 text-center tabular-nums font-medium ${color}`}>
                          {prefix}{formatMetricValue(metric, Math.abs(diff))}
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ---- 配置持久化 ----

interface SavedConfig {
  selectedPeriods: number[];
  selectedGroups: string[];
  selectedMonitor: string;
  selectedChannel: string;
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

// ---- 主组件 ----

interface MonitorComparisonPageProps {
  initialData: ClassData[];
}

export function MonitorComparisonPage({ initialData }: MonitorComparisonPageProps) {
  const saved = loadConfig();
  const [selectedPeriods, setSelectedPeriods] = useState<number[]>(saved?.selectedPeriods ?? []);
  const [selectedGroups, setSelectedGroups] = useState<string[]>(saved?.selectedGroups ?? []);
  const [selectedMonitor, setSelectedMonitor] = useState<string>(saved?.selectedMonitor ?? '');
  const [selectedChannel, setSelectedChannel] = useState<string>(saved?.selectedChannel ?? '');
  const [coreChartType, setCoreChartType] = useState<ChartType>(saved?.coreChartType ?? 'bar');
  const [processChartType, setProcessChartType] = useState<ChartType>(saved?.processChartType ?? 'bar');
  const [coreMetrics, setCoreMetrics] = useState<string[]>(saved?.coreMetrics ?? DEFAULT_CORE_METRICS);
  const [processMetrics, setProcessMetrics] = useState<string[]>(saved?.processMetrics ?? DEFAULT_PROCESS_METRICS);

  // 按营期+小组筛选后的数据
  const filteredData = useMemo(() => {
    let data = initialData;
    if (selectedPeriods.length > 0) data = data.filter((r) => selectedPeriods.includes(r.营期));
    if (selectedGroups.length > 0) data = data.filter((r) => selectedGroups.includes(r.小组));
    return data;
  }, [initialData, selectedPeriods, selectedGroups]);

  // 全部可选营期
  const periods = useMemo(() =>
    Array.from(new Set(initialData.map((d) => d.营期))).sort((a, b) => a - b),
    [initialData],
  );

  // 自动检测班长所属渠道（基于筛选后数据）
  const detectedChannel = useMemo(() => {
    if (!selectedMonitor) return '';
    const rows = filteredData.filter((r) => extractMonitorName(r.班级) === selectedMonitor);
    if (rows.length === 0) return '';
    const counts = new Map<string, number>();
    rows.forEach((r) => {
      if (r.二级渠道) counts.set(r.二级渠道, (counts.get(r.二级渠道) || 0) + 1);
    });
    let max = 0, best = '';
    counts.forEach((c, ch) => { if (c > max) { max = c; best = ch; } });
    return best;
  }, [filteredData, selectedMonitor]);

  const effectiveChannel = selectedChannel || detectedChannel;

  // 筛选后的班长列表（去重）
  const monitors = useMemo(() =>
    Array.from(new Set(filteredData.map((d) => extractMonitorName(d.班级)))).filter(Boolean).sort((a, b) => a.localeCompare(b, 'zh')),
    [filteredData],
  );

  const channels = useMemo(() => {
    const data = selectedPeriods.length > 0
      ? initialData.filter((r) => selectedPeriods.includes(r.营期))
      : initialData;
    return Array.from(new Set(data.map((d) => d.二级渠道))).filter(Boolean).sort((a, b) => a.localeCompare(b, 'zh'));
  }, [initialData, selectedPeriods]);

  const groups = useMemo(() =>
    Array.from(new Set(initialData.map((d) => d.小组))).filter(Boolean).sort((a, b) => a.localeCompare(b, 'zh')),
    [initialData],
  );

  const coreChartData = useMemo(() =>
    buildChartData(filteredData, selectedPeriods, selectedMonitor, effectiveChannel, coreMetrics),
    [filteredData, selectedPeriods, selectedMonitor, effectiveChannel, coreMetrics],
  );

  const processChartData = useMemo(() =>
    buildChartData(filteredData, selectedPeriods, selectedMonitor, effectiveChannel, processMetrics),
    [filteredData, selectedPeriods, selectedMonitor, effectiveChannel, processMetrics],
  );

  // KPI：班长多期均值 vs 渠道多期均值
  const kpi = useMemo(() => {
    if (coreChartData.length === 0) return null;
    const n = coreChartData.length;
    const avg = (key: string) => coreChartData.reduce((s, d) => s + ((d[key] as number) || 0), 0) / n;

    const mROI = avg('ROI');
    const cROI = avg('ROI-channelAvg');
    const mConv = avg('转化率');
    const cConv = avg('转化率-channelAvg');
    const mRev = avg('流水');
    const cRev = avg('流水-channelAvg');
    const mAdd = avg('添加人数');
    const cAdd = avg('添加人数-channelAvg');

    return {
      mROI: mROI.toFixed(2), cROI: cROI.toFixed(2), roiDiff: (mROI - cROI).toFixed(2),
      mConv: formatMetricValue('转化率', mConv), cConv: formatMetricValue('转化率', cConv),
      mRev: Math.round(mRev).toLocaleString('zh-CN'), cRev: Math.round(cRev).toLocaleString('zh-CN'),
      mAdd: Math.round(mAdd).toLocaleString('zh-CN'), cAdd: Math.round(cAdd).toLocaleString('zh-CN'),
    };
  }, [coreChartData]);

  // 汇总表格指标（核心 + 过程）
  const tableMetrics = useMemo(() => [...coreMetrics, ...processMetrics], [coreMetrics, processMetrics]);

  const getDiffColor = (diff: number) => {
    if (diff > 0) return 'text-green-600';
    if (diff < 0) return 'text-red-600';
    return 'text-muted-foreground';
  };

  const getDiffPrefix = (diff: number) => (diff > 0 ? '+' : '');

  // 保存配置
  useEffect(() => {
    try {
      const config: SavedConfig = {
        selectedPeriods, selectedGroups, selectedMonitor, selectedChannel,
        coreChartType, processChartType, coreMetrics, processMetrics,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {}
  }, [selectedPeriods, selectedGroups, selectedMonitor, selectedChannel, coreChartType, processChartType, coreMetrics, processMetrics]);

  const openInNewTab = () => {
    window.open(`${window.location.origin}${window.location.pathname}?page=monitor`, '_blank');
  };

  const handleReset = () => {
    setSelectedPeriods([]);
    setSelectedGroups([]);
    setSelectedMonitor('');
    setSelectedChannel('');
    setCoreMetrics(DEFAULT_CORE_METRICS);
    setProcessMetrics(DEFAULT_PROCESS_METRICS);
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
        <div>
          <h2 className="text-xl font-bold">班长近几期对比同渠道均值</h2>
          <p className="text-xs text-muted-foreground">Monitor vs Channel Average</p>
        </div>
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
          <div className="grid gap-3 grid-cols-2 md:grid-cols-3 xl:grid-cols-5 items-end">
            <div className="space-y-2">
              <Label>营期（多选）</Label>
              <MultiSelect
                options={periods.map((p) => `第${p}期`)}
                selected={selectedPeriods.map((p) => `第${p}期`)}
                onChange={(vals) => {
                  setSelectedPeriods(vals.map((v) => Number(v.replace('第', '').replace('期', ''))));
                  setSelectedMonitor('');
                  setSelectedChannel('');
                }}
                placeholder="选择营期"
              />
            </div>
            <div className="space-y-2">
              <Label>小组（多选）</Label>
              <MultiSelect
                options={groups}
                selected={selectedGroups}
                onChange={(vals) => {
                  setSelectedGroups(vals);
                  setSelectedMonitor('');
                  setSelectedChannel('');
                }}
                placeholder="选择小组"
              />
            </div>
            <div className="space-y-2">
              <Label>班长</Label>
              <MultiSelect
                options={monitors}
                selected={selectedMonitor ? [selectedMonitor] : []}
                onChange={(vals) => {
                  setSelectedMonitor(vals[0] || '');
                  setSelectedChannel('');
                }}
                placeholder="选择班长"
              />
            </div>
            <div className="space-y-2">
              <Label>二级渠道{detectedChannel && !selectedChannel ? `（自动: ${detectedChannel}）` : ''}</Label>
              <MultiSelect
                options={channels}
                selected={effectiveChannel ? [effectiveChannel] : []}
                onChange={(vals) => {
                  const current = effectiveChannel;
                  if (vals.length === 0) setSelectedChannel('');
                  else {
                    const added = vals.find((v) => v !== current);
                    setSelectedChannel(added || '');
                  }
                }}
                placeholder={detectedChannel || '选择渠道'}
              />
            </div>
            <div className="space-y-2">
              <button onClick={handleReset} className="w-full px-4 py-2 border rounded-md text-sm text-muted-foreground hover:bg-accent transition-colors">重置筛选</button>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedMonitor && effectiveChannel ? (
        <>
          {/* KPI 卡片 */}
          {kpi && (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
              <KPICard title="班长平均ROI" value={kpi.mROI} icon={BarChart3} />
              <KPICard title="渠道平均ROI" value={kpi.cROI} icon={BarChart3} />
              <KPICard title="ROI差值" value={`${getDiffPrefix(Number(kpi.roiDiff))}${kpi.roiDiff}`} subtitle="班长-渠道" icon={TrendingUp} />
              <KPICard title="班长平均转化率" value={kpi.mConv} icon={TrendingUp} />
              <KPICard title="渠道平均转化率" value={kpi.cConv} icon={TrendingUp} />
              <KPICard title="班长平均流水" value={`¥${kpi.mRev}`} icon={BarChart3} />
              <KPICard title="渠道平均流水" value={`¥${kpi.cRev}`} icon={BarChart3} />
              <KPICard title="班长平均添加人数" value={kpi.mAdd} icon={BarChart3} />
            </div>
          )}

          {/* 核心指标图表 */}
          <div>
            <div className="flex items-center justify-between mb-2 gap-3">
              <h3 className="text-sm font-semibold whitespace-nowrap flex-shrink-0">核心指标对比</h3>
              <div className="flex items-center gap-2">
                <div className="flex bg-muted/50 rounded-lg p-0.5">
                  <button onClick={() => setCoreChartType('bar')} className={`px-2 py-1 rounded text-xs ${coreChartType === 'bar' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground'}`}>柱状</button>
                  <button onClick={() => setCoreChartType('line')} className={`px-2 py-1 rounded text-xs ${coreChartType === 'line' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground'}`}>折线</button>
                </div>
                <MultiSelect options={allCoreMetrics} selected={coreMetrics} onChange={setCoreMetrics} placeholder="选择核心指标" groups={coreMetricCategories} />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {coreMetrics.map((metric) => (
                <MetricComparisonChart key={metric} metric={metric} chartData={coreChartData} monitorName={selectedMonitor} channelName={effectiveChannel} chartType={coreChartType} />
              ))}
            </div>
          </div>

          {/* 过程指标图表 */}
          <div>
            <div className="flex items-center justify-between mb-2 gap-3">
              <h3 className="text-sm font-semibold whitespace-nowrap flex-shrink-0">过程指标对比</h3>
              <div className="flex items-center gap-2">
                <div className="flex bg-muted/50 rounded-lg p-0.5">
                  <button onClick={() => setProcessChartType('bar')} className={`px-2 py-1 rounded text-xs ${processChartType === 'bar' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground'}`}>柱状</button>
                  <button onClick={() => setProcessChartType('line')} className={`px-2 py-1 rounded text-xs ${processChartType === 'line' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground'}`}>折线</button>
                </div>
                <MultiSelect options={allProcessMetrics} selected={processMetrics} onChange={setProcessMetrics} placeholder="选择过程指标" groups={processMetricCategories} />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {processMetrics.map((metric) => (
                <MetricComparisonChart key={metric} metric={metric} chartData={processChartData} monitorName={selectedMonitor} channelName={effectiveChannel} chartType={processChartType} />
              ))}
            </div>
          </div>

          {/* 逐期对比明细表 */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                {selectedMonitor} vs {effectiveChannel} 均值 - 逐期明细
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="sticky left-0 bg-background px-2 py-1.5 text-left font-medium">营期</th>
                    {tableMetrics.map((m) => (
                      <th key={m} colSpan={3} className="px-2 py-1.5 text-center font-medium border-l">{m}</th>
                    ))}
                  </tr>
                  <tr className="border-b text-muted-foreground">
                    <th className="sticky left-0 bg-background px-2 py-1" />
                    {tableMetrics.map((m) => (
                      <React.Fragment key={m}>
                        <th className="px-1 py-1 text-center border-l">{selectedMonitor}</th>
                        <th className="px-1 py-1 text-center border-l">{effectiveChannel}均值</th>
                        <th className="px-1 py-1 text-center border-l">差值</th>
                      </React.Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {coreChartData.map((row) => {
                    const key = row.period;
                    return (
                      <tr key={key} className="border-b hover:bg-muted/30">
                        <td className="sticky left-0 bg-background px-2 py-1.5 font-medium">{row.name}</td>
                        {tableMetrics.map((m) => {
                          const mVal = (row[m] as number) || 0;
                          const cVal = (row[`${m}-channelAvg`] as number) || 0;
                          const diff = mVal - cVal;
                          return (
                            <React.Fragment key={m}>
                              <td className="px-1 py-1 text-right border-l">{formatMetricValue(m, mVal)}</td>
                              <td className="px-1 py-1 text-right border-l">{formatMetricValue(m, cVal)}</td>
                              <td className={`px-1 py-1 text-right border-l font-medium ${getDiffColor(diff)}`}>
                                {getDiffPrefix(diff)}{formatMetricValue(m, Math.abs(diff))}
                              </td>
                            </React.Fragment>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            请先选择一个班长开始对比分析
          </CardContent>
        </Card>
      )}
    </div>
  );
}
