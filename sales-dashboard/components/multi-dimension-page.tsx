'use client';

import { useState, useMemo, useEffect } from 'react';
import { ClassData } from '@/types';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { MultiSelect } from '@/components/multi-select';
import { Pencil, Check, X, Plus, Trash2, Eye, EyeOff, Settings2, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

type ChartType = 'line' | 'bar' | 'pie';
type DimensionType = 'group' | 'class' | 'monitor';

const CHART_COLORS = [
  '#0088FE', '#00C49F', '#FFBB28', '#FF8042',
  '#8884D8', '#82CA9D', '#FF6B6B', '#4ECDC4',
];

const metricCategories = {
  晨读数据: ['day1晨读', 'day2晨读', 'day3晨读', 'day4晨读', 'day5晨读'],
  到播数据: ['day1到播', 'day2到播', 'day3到播', 'day4到播', 'day5到播', 'day6到播', 'day7到播'],
  留存数据: ['day1留存', 'day2留存', 'day3留存', 'day4留存', 'day5留存', 'day6留存', 'day7留存'],
  发言数据: ['day0发言', 'day1发言', 'day2发言', 'day3发言', 'day4发言', 'day5发言', 'day6发言', 'day7发言'],
  回复数据: ['day0回复', 'day1回复', 'day2回复', 'day3回复', 'day4回复', 'day5回复', 'day6回复', 'day7回复'],
  回复时长: ['day0回复时长', 'day1回复时长', 'day2回复时长', 'day3回复时长', 'day4回复时长', 'day5回复时长'],
  转化数据: ['day3转率', 'day4转率', 'day5转率', 'day6转率', 'day7转率'],
  到播转率: ['day3到播转率', 'day4到播转率', 'day5到播转率', 'day6晚上到播转率', 'day7到播转率'],
  待支付率: ['待支付率', 'day3待支付率', 'day4待支付率', 'day5待支付率', 'day6待支付率', 'day7待支付率'],
  待支付转率: ['待支付转率', 'day3待支付转率', 'day4待支付转率', 'day5待支付转率', 'day6待支付转率', 'day7待支付转率'],
  单数数据: ['day3单数', 'day4单数', 'day5单数', 'day6单数', 'day7单数'],
  直播单数: ['day3直播单数', 'day4直播单数', 'day5直播单数', 'day6直播单数', 'day7直播单数'],
  出单占比: ['day3出单占比', 'day4出单占比', 'day5出单占比', 'day6出单占比', 'day7出单占比'],
  其他指标: ['高沉浸率', '高沉浸转率', '定金人数', '定金回收率', '保温进群', '保温到播', '保温拉黑'],
};

const allMetrics = Object.values(metricCategories).flat();

const processCards = [
  { title: '晨读 / 到播 / 留存趋势', defaultMetrics: ['day1晨读', 'day1到播', 'day1留存'] },
  { title: '发言 / 回复趋势', defaultMetrics: ['day1发言', 'day1回复'] },
  { title: '转化率趋势', defaultMetrics: ['day3转率', 'day5转率', 'day7转率'] },
  { title: '单数 / 出单占比', defaultMetrics: ['day3单数', 'day5单数', 'day3出单占比'] },
];

const resultCards = [
  { title: '流水 / 产值趋势', defaultMetrics: ['流水', '产值'] },
  { title: '成本 / ROI', defaultMetrics: ['成本', 'ROI'] },
  { title: '添加人数 / 转化人数', defaultMetrics: ['添加人数', '转化人数'] },
  { title: '待支付 / 定金回收', defaultMetrics: ['day7待支付率', '定金回收率', '定金人数'] },
];

const isPercentageField = (key: string): boolean => {
  if (!key) return false;
  return (key.includes('率') || key.includes('占比') || key.includes('留存') ||
    key.includes('晨读') || key.includes('到播') || key.includes('发言') || key.includes('回复')) && !key.includes('时长');
};

const formatTooltip = (value: number, metric: string): string => {
  if (isPercentageField(metric)) {
    const v = value > 1 ? value : value * 100;
    return `${v.toFixed(2)}%`;
  }
  return Math.round(value).toLocaleString('zh-CN');
};

const formatYAxis = (metric: string) => (value: number) => {
  if (isPercentageField(metric)) {
    const v = value > 1 ? value : value * 100;
    return `${v.toFixed(0)}%`;
  }
  return Math.round(value).toLocaleString('zh-CN');
};

// ---- 可编辑标题 ----
function EditableTitle({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  if (!editing) {
    return (
      <button
        onClick={() => { setDraft(value); setEditing(true); }}
        className="font-semibold text-sm flex items-center gap-1.5 group/title"
      >
        {value}
        <Pencil className="h-3 w-3 opacity-0 group-hover/title:opacity-50 transition-opacity" />
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { onChange(draft); setEditing(false); }
          if (e.key === 'Escape') setEditing(false);
        }}
        className="border rounded px-1.5 py-0.5 text-sm w-48"
        autoFocus
      />
      <button onClick={() => { onChange(draft); setEditing(false); }} className="text-green-600 hover:text-green-800"><Check className="h-3.5 w-3.5" /></button>
      <button onClick={() => setEditing(false)} className="text-muted-foreground hover:text-foreground"><X className="h-3.5 w-3.5" /></button>
    </div>
  );
}

// ---- 图表卡片 ----
interface ChartCardProps {
  initialTitle: string;
  defaultMetrics: string[];
  data: ClassData[];
  chartType: ChartType;
  dimension: DimensionType;
  periodSort: 'none' | 'asc' | 'desc';
  onPeriodSortChange: (sort: 'none' | 'asc' | 'desc') => void;
  onRemove?: () => void;
  onMetricsChange?: (metrics: string[]) => void;
  onChartTypeChange?: (type: ChartType) => void;
  onTitleChange?: (title: string) => void;
}

function ChartCard({ initialTitle, defaultMetrics, data, chartType, dimension, periodSort, onPeriodSortChange, onRemove, onMetricsChange, onChartTypeChange, onTitleChange }: ChartCardProps) {
  const dimLabel = dimension === 'group' ? '小组' : '班长';
  const getRowLabel = (row: ClassData) => dimension === 'group' ? (row.小组 || '未知') : (row.班级 || '未知');
  const [title, setTitle] = useState(initialTitle);
  const [currentChartType, setCurrentChartType] = useState<ChartType>(chartType);
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(defaultMetrics);

  const handleTitleChange = (newTitle: string) => {
    setTitle(newTitle);
    onTitleChange?.(newTitle);
  };

  // 同步 props 变化到内部状态（用于持久化恢复）
  const defaultMetricsStr = JSON.stringify(defaultMetrics);
  useEffect(() => { setSelectedMetrics([...defaultMetrics]); }, [defaultMetricsStr]);
  useEffect(() => { setCurrentChartType(chartType); }, [chartType]);
  useEffect(() => { setTitle(initialTitle); }, [initialTitle]);

  const chartData = useMemo(() => {
    if (data.length === 0 || selectedMetrics.length === 0) return [];
    if (currentChartType === 'pie') {
      const metric = selectedMetrics[0];
      return data.slice(0, 10).map((row) => {
        const val = row[metric as keyof ClassData];
        return { name: getRowLabel(row), value: typeof val === 'number' ? val : parseFloat(String(val ?? 0)) || 0 };
      }).filter((d) => d.value > 0);
    }
    const displayData = data.slice(0, 8);
    const seen = new Map<string, ClassData>();
    displayData.forEach((row) => {
      const name = getRowLabel(row);
      const existing = seen.get(name);
      if (!existing || Number(row.营期) > Number(existing.营期)) {
        seen.set(name, row);
      }
    });
    const uniqueData = Array.from(seen.values());
    return selectedMetrics.map((metric) => {
      const point: any = { name: metric };
      uniqueData.forEach((row) => {
        const v = row[metric as keyof ClassData];
        point[getRowLabel(row)] = typeof v === 'number' ? v : parseFloat(String(v ?? 0)) || 0;
      });
      return point;
    });
  }, [data, selectedMetrics, chartType]);

  const renderChart = () => {
    if (data.length === 0 || selectedMetrics.length === 0) {
      return <div className="flex items-center justify-center h-[300px] text-muted-foreground text-sm">{data.length === 0 ? '暂无数据' : '请选择指标'}</div>;
    }
    if (currentChartType === 'pie') {
      return (
        <ResponsiveContainer width="100%" height={300}>
          <PieChart margin={{ bottom: 30 }}>
            <Pie data={chartData} cx="50%" cy="45%" labelLine={false}
              label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(1)}%`} outerRadius={90}>
              {chartData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
            </Pie>
            <Tooltip formatter={(v: any) => formatTooltip(Number(v), selectedMetrics[0])} />
            <Legend wrapperStyle={{ paddingTop: '10px' }} />
          </PieChart>
        </ResponsiveContainer>
      );
    }
    const Chart = currentChartType === 'line' ? LineChart : BarChart;
    // 从 chartData 的第一个数据点提取去重后的组名
    const displayGroups = chartData.length > 0 ? Object.keys(chartData[0]).filter((k) => k !== 'name') : [];
    return (
      <ResponsiveContainer width="100%" height={300}>
        <Chart data={chartData} margin={{ bottom: 10, right: 10 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-30} textAnchor="end" height={55} />
          <YAxis className="text-xs" tickFormatter={formatYAxis(selectedMetrics[0])} width={55} />
          <Tooltip formatter={(v: any, n: any) => [formatTooltip(Number(v), n), n]} />
          <Legend wrapperStyle={{ paddingTop: '8px', fontSize: '12px' }} />
          {displayGroups.map((group, i) => {
            const c = CHART_COLORS[i % CHART_COLORS.length];
            return currentChartType === 'line'
              ? <Line key={group} type="monotone" dataKey={group} stroke={c} strokeWidth={2} dot={{ fill: c }} />
              : <Bar key={group} dataKey={group} fill={c} />;
          })}
        </Chart>
      </ResponsiveContainer>
    );
  };

  const renderTable = () => {
    if (data.length === 0 || selectedMetrics.length === 0) return null;
    let tableData = [...data];
    if (periodSort !== 'none') {
      tableData = [...tableData].sort((a, b) => periodSort === 'asc'
        ? Number(a.营期) - Number(b.营期)
        : Number(b.营期) - Number(a.营期));
    }
    const SortIcon = periodSort === 'asc' ? ArrowUp : periodSort === 'desc' ? ArrowDown : ArrowUpDown;
    return (
      <div className="border rounded-lg overflow-auto mt-2">
        <table className="w-full caption-bottom text-xs">
          <thead className="sticky top-0 z-10 bg-muted/80 [&_tr]:border-b">
            <tr className="border-b">
              <th
                className="h-8 px-2 text-left align-middle font-medium bg-muted/80 whitespace-nowrap cursor-pointer select-none hover:bg-muted transition-colors"
                onClick={() => onPeriodSortChange(periodSort === 'asc' ? 'desc' : periodSort === 'desc' ? 'none' : 'asc')}
              >
                <span className="inline-flex items-center gap-1">营期<SortIcon className="h-3 w-3" /></span>
              </th>
              <th className="h-8 px-2 text-left align-middle font-medium bg-muted/80 whitespace-nowrap">{dimLabel}</th>
              {selectedMetrics.map((m) => (
                <th key={m} className="h-8 px-2 text-right align-middle font-medium bg-muted/80 whitespace-nowrap">{m}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableData.map((row, i) => (
              <tr key={row.id || i} className="border-b hover:bg-muted/30">
                <td className="px-2 py-1.5 align-middle">第{row.营期}期</td>
                <td className="px-2 py-1.5 align-middle">{getRowLabel(row)}</td>
                {selectedMetrics.map((m) => {
                  const v = row[m as keyof ClassData];
                  const num = typeof v === 'number' ? v : parseFloat(String(v ?? 0));
                  const display = isNaN(num) ? '-' : isPercentageField(m) ? `${(num > 1 ? num : num * 100).toFixed(1)}%` : Math.round(num).toLocaleString('zh-CN');
                  return <td key={m} className="px-2 py-1.5 align-middle text-right">{display}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const chartTypes: { type: ChartType; label: string }[] = [
    { type: 'line', label: '折线' },
    { type: 'bar', label: '柱状' },
    { type: 'pie', label: '饼图' },
  ];

  return (
    <div className="border rounded-xl bg-card p-4 space-y-3 overflow-visible">
      <div className="flex items-center justify-between">
        <EditableTitle value={title} onChange={handleTitleChange} />
        {onRemove && (
          <button onClick={onRemove} className="p-1 rounded-md text-muted-foreground hover:text-red-500 hover:bg-red-50 transition-colors" title="删除卡片">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1 bg-muted/50 rounded-lg p-1">
          {chartTypes.map((ct) => (
            <button
              key={ct.type}
              onClick={() => { setCurrentChartType(ct.type); onChartTypeChange?.(ct.type); }}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors ${currentChartType === ct.type ? 'bg-background text-foreground shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground'}`}
            >
              {ct.label}
            </button>
          ))}
        </div>
        <MultiSelect
          options={allMetrics}
          selected={selectedMetrics}
          onChange={(metrics) => { setSelectedMetrics(metrics); onMetricsChange?.(metrics); }}
          placeholder="选择指标"
          groups={metricCategories}
        />
      </div>
      <div className="mt-1">{renderChart()}</div>
      {renderTable()}
    </div>
  );
}

// ---- 卡片包装器 ----
function ChartCardWrapper({
  card,
  data,
  dimension,
  periodSort,
  onPeriodSortChange,
  onRemove,
  onCardMetricsChange,
  onCardChartTypeChange,
  onCardTitleChange,
}: {
  card: CardConfig;
  data: ClassData[];
  dimension: DimensionType;
  periodSort: 'none' | 'asc' | 'desc';
  onPeriodSortChange: (sort: 'none' | 'asc' | 'desc') => void;
  onRemove: () => void;
  onCardMetricsChange: (cardId: string, metrics: string[]) => void;
  onCardChartTypeChange: (cardId: string, type: ChartType) => void;
  onCardTitleChange: (cardId: string, title: string) => void;
}) {
  return (
    <ChartCard
      initialTitle={card.title}
      defaultMetrics={card.defaultMetrics}
      data={data}
      chartType={card.chartType}
      dimension={dimension}
      periodSort={periodSort}
      onPeriodSortChange={onPeriodSortChange}
      onRemove={onRemove}
      onMetricsChange={(metrics) => onCardMetricsChange(card.id, metrics)}
      onChartTypeChange={(type) => onCardChartTypeChange(card.id, type)}
      onTitleChange={(title) => onCardTitleChange(card.id, title)}
    />
  );
}

// ---- 主页面 ----
interface MultiDimensionPageProps {
  classData?: ClassData[];
  groupData?: ClassData[];
}

const CARDS_STORAGE_KEY = 'multi-dimension-cards';
const RESULT_CARDS_STORAGE_KEY = 'multi-dimension-result-cards';

interface CardConfig {
  id: string;
  title: string;
  defaultMetrics: string[];
  visible: boolean;
  chartType: ChartType;
}

const defaultCards = (source: typeof processCards) =>
  source.map((c) => ({ id: crypto.randomUUID(), title: c.title, defaultMetrics: c.defaultMetrics, visible: true, chartType: 'line' as ChartType }));

const loadCards = (storageKey: string, source: typeof processCards): CardConfig[] => {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((c: any) => ({
          ...c,
          chartType: c.chartType || 'line',
          visible: c.visible !== false,
        }));
      }
    }
  } catch {}
  return defaultCards(source);
};

export function MultiDimensionPage({ classData = [], groupData = [] }: MultiDimensionPageProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<number[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [dimension, setDimension] = useState<DimensionType>('group');
  const [selectedChannels] = useState<string[]>([]);
  const [periodSort, setPeriodSort] = useState<'none' | 'asc' | 'desc'>('none');
  const [showManager, setShowManager] = useState(false);
  const [showResultManager, setShowResultManager] = useState(false);

  const [cards, setCards] = useState<CardConfig[]>(() => loadCards(CARDS_STORAGE_KEY, processCards));
  const [resultCardsState, setResultCards] = useState<CardConfig[]>(() => loadCards(RESULT_CARDS_STORAGE_KEY, resultCards));

  useEffect(() => { localStorage.setItem(CARDS_STORAGE_KEY, JSON.stringify(cards)); }, [cards]);
  useEffect(() => { localStorage.setItem(RESULT_CARDS_STORAGE_KEY, JSON.stringify(resultCardsState)); }, [resultCardsState]);

  const visibleCards = useMemo(() => cards.filter((c) => c.visible), [cards]);
  const visibleResultCards = useMemo(() => resultCardsState.filter((c) => c.visible), [resultCardsState]);

  const addResultCard = () => {
    setResultCards((prev) => [...prev, { id: crypto.randomUUID(), title: `自定义卡片 ${prev.length + 1}`, defaultMetrics: [], visible: true, chartType: 'line' as ChartType }]);
  };
  const removeResultCard = (id: string) => { setResultCards((prev) => prev.filter((c) => c.id !== id)); };
  const toggleResultCard = (id: string) => { setResultCards((prev) => prev.map((c) => (c.id === id ? { ...c, visible: !c.visible } : c))); };
  const resetResultCards = () => { setResultCards(defaultCards(resultCards)); };

  const addCard = () => {
    setCards((prev) => [
      ...prev,
      { id: crypto.randomUUID(), title: `自定义卡片 ${prev.length + 1}`, defaultMetrics: [], visible: true, chartType: 'line' as ChartType },
    ]);
  };

  const removeCard = (id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
  };

  const resetCards = () => {
    setCards(defaultCards(processCards));
  };

  const toggleCard = (id: string) => {
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, visible: !c.visible } : c)));
  };

  // 按维度切换数据源：小组维度用 groupData，班长维度用 classData
  const activeData = dimension === 'group' ? groupData : classData;

  const periods = Array.from(new Set(activeData.map((d) => d.营期))).sort((a, b) => a - b);
  const groups = Array.from(new Set(activeData.map((d) => d.小组))).sort((a, b) => a.localeCompare(b, 'zh'));
  const monitors = Array.from(new Set(activeData.map((d) => d.班级))).sort((a, b) => a.localeCompare(b, 'zh'));
  const channels = Array.from(new Set(activeData.map((d) => d.二级渠道))).filter(Boolean).sort((a, b) => a.localeCompare(b, 'zh'));
  const dimOptions = dimension === 'group' ? groups : monitors;
  const dimLabel = dimension === 'group' ? '小组' : '班长';

  const filteredData = useMemo(() => {
    let filtered = activeData;
    if (selectedPeriod.length > 0) {
      filtered = filtered.filter((row) => selectedPeriod.includes(Number(row.营期)));
    }
    if (selectedGroups.length > 0) {
      const field = dimension === 'group' ? '小组' : '班级';
      filtered = filtered.filter((row) => selectedGroups.includes(row[field as keyof ClassData] as string));
    }
    if (selectedChannels.length > 0) {
      filtered = filtered.filter((row) => selectedChannels.includes(row.二级渠道));
    }
    return filtered;
  }, [activeData, selectedPeriod, selectedGroups, selectedChannels, dimension]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/20">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <h1 className="text-xl font-bold">数据多维看板</h1>
          <p className="text-xs text-muted-foreground">Multi-Dimension Dashboard</p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {activeData.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <p className="text-lg font-medium">暂无数据</p>
            <p className="text-sm mt-2">请先在"班级数据分析"页面上传 Excel 数据文件</p>
          </div>
        ) : (
          <>
            {/* 筛选栏 */}
            <div className="flex flex-wrap items-center gap-4 p-4 border rounded-xl bg-card overflow-visible">
              <div className="flex items-center gap-1 bg-muted/50 rounded-lg p-1">
                <button
                  onClick={() => { setDimension('group'); setSelectedGroups([]); }}
                  className={`px-3 py-1.5 text-xs rounded-md transition-colors ${dimension === 'group' ? 'bg-background text-foreground shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground'}`}
                >小组维度</button>
                <button
                  onClick={() => { setDimension('monitor'); setSelectedGroups([]); }}
                  className={`px-3 py-1.5 text-xs rounded-md transition-colors ${dimension === 'monitor' ? 'bg-background text-foreground shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground'}`}
                >班长维度</button>
              </div>
              <MultiSelect
                options={periods.map((p) => `第${p}期`)}
                selected={selectedPeriod.length > 0 ? selectedPeriod.map((p) => `第${p}期`) : []}
                onChange={(vals) => setSelectedPeriod(vals.map((v) => Number(v.replace('第', '').replace('期', ''))))}
                placeholder="选择营期（多选）"
              />
              <MultiSelect
                options={dimOptions}
                selected={selectedGroups}
                onChange={setSelectedGroups}
                placeholder={`选择${dimLabel}（多选）`}
              />
              <span className="text-xs text-muted-foreground ml-auto">
                {filteredData.length} 条数据{filteredData.length !== activeData.length ? `（已从 ${activeData.length} 条中筛选）` : ''}
              </span>
            </div>

            {/* 过程数据 */}
            <div>
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground mb-4">
                <span className="w-1.5 h-5 rounded-full bg-primary-foreground/60"></span>
                <h2 className="text-base font-semibold text-primary-foreground">过程数据</h2>
                <button
                  onClick={() => setShowManager(!showManager)}
                  title={showManager ? '收起卡片管理' : '展开卡片管理：显示/隐藏/新增/重置卡片'}
                  className={`ml-auto flex items-center gap-1 px-2 py-1 text-xs rounded-md transition-colors text-primary-foreground ${showManager ? 'bg-primary-foreground/25' : 'bg-primary-foreground/15 hover:bg-primary-foreground/25'}`}
                >
                  <Settings2 className="h-3.5 w-3.5" /> {showManager ? '收起管理' : '管理卡片'}
                </button>
              </div>
              {showManager && (
                <div className="mb-4 p-3 border rounded-xl bg-card space-y-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    {cards.map((card) => (
                      <button
                        key={card.id}
                        onClick={() => toggleCard(card.id)}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border transition-colors ${card.visible ? 'border-foreground text-foreground' : 'border-border bg-muted/50 text-muted-foreground line-through'}`}
                      >
                        {card.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        {card.title}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={addCard} className="flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-dashed border-border hover:bg-muted/50 transition-colors text-muted-foreground hover:text-foreground">
                      <Plus className="h-3 w-3" /> 新增卡片
                    </button>
                    <button onClick={resetCards} className="flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-dashed border-border hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-colors text-muted-foreground">
                      恢复默认
                    </button>
                  </div>
                </div>
              )}
              {visibleCards.length > 0 ? (
                <div className="grid gap-6 lg:grid-cols-2">
                  {visibleCards.map((card) => (
                    <ChartCardWrapper
                      key={card.id}
                      card={card}
                      data={filteredData}
                      dimension={dimension}
                      periodSort={periodSort}
                      onPeriodSortChange={setPeriodSort}
                      onRemove={() => removeCard(card.id)}
                      onCardMetricsChange={(cardId, metrics) => {
                        setCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, defaultMetrics: metrics } : c)));
                      }}
                      onCardChartTypeChange={(cardId, type) => {
                        setCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, chartType: type } : c)));
                      }}
                      onCardTitleChange={(cardId, title) => {
                        setCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, title } : c)));
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-muted-foreground text-sm border rounded-xl border-dashed">
                  所有卡片已隐藏，点击上方标签可重新显示
                </div>
              )}
            </div>

            {/* 结果数据 */}
            <div>
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground mb-4">
                <span className="w-1.5 h-5 rounded-full bg-primary-foreground/60"></span>
                <h2 className="text-base font-semibold text-primary-foreground">结果数据</h2>
                <button
                  onClick={() => setShowResultManager(!showResultManager)}
                  title={showResultManager ? '收起卡片管理' : '展开卡片管理：显示/隐藏/新增/重置卡片'}
                  className={`ml-auto flex items-center gap-1 px-2 py-1 text-xs rounded-md transition-colors text-primary-foreground ${showResultManager ? 'bg-primary-foreground/25' : 'bg-primary-foreground/15 hover:bg-primary-foreground/25'}`}
                >
                  <Settings2 className="h-3.5 w-3.5" /> {showResultManager ? '收起管理' : '管理卡片'}
                </button>
              </div>
              {showResultManager && (
                <div className="mb-4 p-3 border rounded-xl bg-card space-y-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    {resultCardsState.map((card) => (
                      <button
                        key={card.id}
                        onClick={() => toggleResultCard(card.id)}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border transition-colors ${card.visible ? 'border-foreground text-foreground' : 'border-border bg-muted/50 text-muted-foreground line-through'}`}
                      >
                        {card.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        {card.title}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={addResultCard} className="flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-dashed border-border hover:bg-muted/50 transition-colors text-muted-foreground hover:text-foreground">
                      <Plus className="h-3 w-3" /> 新增卡片
                    </button>
                    <button onClick={resetResultCards} className="flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-dashed border-border hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-colors text-muted-foreground">
                      恢复默认
                    </button>
                  </div>
                </div>
              )}
              {visibleResultCards.length > 0 ? (
                <div className="grid gap-6 lg:grid-cols-2">
                  {visibleResultCards.map((card) => (
                    <ChartCardWrapper
                      key={card.id}
                      card={card}
                      data={filteredData}
                      dimension={dimension}
                      periodSort={periodSort}
                      onPeriodSortChange={setPeriodSort}
                      onRemove={() => removeResultCard(card.id)}
                      onCardMetricsChange={(cardId, metrics) => {
                        setResultCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, defaultMetrics: metrics } : c)));
                      }}
                      onCardChartTypeChange={(cardId, type) => {
                        setResultCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, chartType: type } : c)));
                      }}
                      onCardTitleChange={(cardId, title) => {
                        setResultCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, title } : c)));
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-muted-foreground text-sm border rounded-xl border-dashed">
                  所有卡片已隐藏，点击上方标签可重新显示
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
