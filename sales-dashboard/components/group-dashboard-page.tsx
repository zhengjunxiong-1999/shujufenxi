'use client';

import { useState, useRef, useEffect } from 'react';
import { FileUpload } from '@/components/file-upload';
import { KPICards } from '@/components/kpi-cards';
import { DataTable } from '@/components/data-table';
import { Charts } from '@/components/charts';
import { Eye, EyeOff } from 'lucide-react';
import { DataFilters } from '@/components/data-filters';
import { MultiSelect } from '@/components/multi-select';
import { ExportActions } from '@/components/export-actions';
import { AIAnalysis } from '@/components/ai-analysis';
import {
  parseExcelFile,
  calculateKPI,
} from '@/lib/excel-parser';
import { ClassData } from '@/types';
import { Save, RotateCcw, Users } from 'lucide-react';

const metricCategories = {
  基础指标: ['成本','ROI','添加人数','转化人数','转化率','流水','产值','个销占比'],
  晨读数据: ['day1晨读','day2晨读','day3晨读','day4晨读','day5晨读'],
  到播数据: ['day1到播','day2到播','day3到播','day4到播','day5到播','day6到播','day7到播'],
  留存数据: ['day1留存','day2留存','day3留存','day4留存','day5留存','day6留存','day7留存'],
  发言数据: ['day0发言','day1发言','day2发言','day3发言','day4发言','day5发言','day6发言','day7发言'],
  回复数据: ['day0回复','day1回复','day2回复','day3回复','day4回复','day5回复','day6回复','day7回复'],
  回复时长: ['day0回复时长','day1回复时长','day2回复时长','day3回复时长','day4回复时长','day5回复时长','day6回复时长','day7回复时长'],
  转化数据: ['day3转率','day4转率','day5转率','day6转率','day7转率'],
  到播转率: ['day3到播转率','day4到播转率','day5到播转率','day6晚上到播转率','day7到播转率'],
  待支付率: ['待支付率','day3待支付率','day4待支付率','day5待支付率','day6待支付率','day7待支付率'],
  待支付转率: ['待支付转率','day3待支付转率','day4待支付转率','day5待支付转率','day6待支付转率','day7待支付转率'],
  到播待支付率: ['d3到播待支付率','d4到播待支付率','d5下午到播待支付率','d5晚上到播待支付率','d6晚上到播待支付率','d7到播待支付率'],
  到播待支付转率: ['d3到播待支付转率','d4到播待支付转率','d5下午到播待支付转率','d5晚上到播待支付转率','d6晚上到播待支付转率','d7到播待支付转率'],
  单数数据: ['day3单数','day4单数','day5单数','day6单数','day7单数'],
  直播单数: ['day3直播单数','day4直播单数','day5直播单数','day6直播单数','day7直播单数'],
  直播发言: ['day3直播发言','day4直播发言','day5直播发言','day6直播发言'],
  到播均弹幕: ['d3到播均弹幕','d4到播均弹幕','d5到播均弹幕','d6到播均弹幕'],
  出单占比: ['day3出单占比','day4出单占比','day5出单占比','day6出单占比','day7出单占比'],
  其他指标: ['高沉浸率','高沉浸转率','定金人数','定金回收率','保温进群','保温到播','保温拉黑'],
};
const allMetrics = Object.values(metricCategories).flat();

interface GroupDashboardPageProps {
  initialData?: ClassData[];
  onDataUpdate?: (data: ClassData[]) => void;
}

export function GroupDashboardPage({ initialData = [], onDataUpdate }: GroupDashboardPageProps) {
  const [allData, setAllData] = useState<ClassData[]>(initialData);
  const [filteredData, setFilteredData] = useState<ClassData[]>([]);
  const [kpiData, setKpiData] = useState({
    总添加人数: 0,
    总流水: 0,
    总产值: 0,
    平均ROI: 0,
    总转化人数: 0,
    平均转化率: 0,
  });
  const [selectedPeriod, setSelectedPeriod] = useState<number[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<number | 'all'>('all');
  const [panelMetrics, setPanelMetrics] = useState<string[][]>([
    ['总流水', '总产值'], [], [], [], []
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [showChart, setShowChart] = useState(true);

  const chartRef = useRef<HTMLDivElement>(null);

  // 保存配置到 localStorage（小组页面专用）
  const saveConfiguration = () => {
    const config = {
      selectedPeriod,
      selectedMonth,
      panelMetrics,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem('group-dashboard-config', JSON.stringify(config));
  };

  // 从 localStorage 加载配置（小组页面专用）
  const loadConfiguration = () => {
    try {
      const saved = localStorage.getItem('group-dashboard-config');
      if (saved) {
        const config = JSON.parse(saved);
        return config;
      }
    } catch (error) {
      console.error('加载小组页面配置失败:', error);
    }
    return null;
  };

  // 初始化时加载配置
  useEffect(() => {
    const config = loadConfiguration();
    if (config) {
      if (config.selectedPeriod !== undefined) {
        const p = config.selectedPeriod;
        setSelectedPeriod(Array.isArray(p) ? p : (p === 'all' ? [] : [p]));
      }
      if (config.selectedMonth !== undefined) setSelectedMonth(config.selectedMonth);
      if (config.panelMetrics) setPanelMetrics(config.panelMetrics);
      else if (config.selectedMetrics) setPanelMetrics([config.selectedMetrics, [], [], [], []]);
    }
  }, []);

  // 自动保存配置（当筛选条件变化时）
  useEffect(() => {
    if (allData.length > 0) {
      const timer = setTimeout(() => {
        saveConfiguration();
      }, 500); // 500ms 防抖
      return () => clearTimeout(timer);
    }
  }, [selectedPeriod, selectedMonth, panelMetrics]);

  // 处理文件上传
  const handleFileUpload = async (file: File) => {
    setIsLoading(true);
    try {
      const data = await parseExcelFile(file);
      console.log('小组维度解析的数据:', data.length, '条');

      setAllData(data);

      // 通知父组件更新数据
      if (onDataUpdate) {
        onDataUpdate(data);
      }

      const kpi = calculateKPI(data);
      setKpiData(kpi);

      // 应用筛选并聚合
      applyFilters(data, selectedPeriod, selectedMonth);
    } catch (error) {
      console.error('文件解析失败:', error);
      alert('文件解析失败，请确保上传的是有效的 Excel 文件');
    } finally {
      setIsLoading(false);
    }
  };

  // 应用筛选并按小组聚合
  const applyFilters = (
    data: ClassData[],
    period: number[],
    month: number | 'all'
  ) => {
    let filtered = data.filter((row) => {
      if (month !== 'all') {
        const monthNum = Number(month);
        const rowMonthNum = Number(row.月份);
        if (rowMonthNum !== monthNum) {
          return false;
        }
      }
      if (period.length > 0) {
        if (!period.includes(Number(row.营期))) {
          return false;
        }
      }
      return true;
    });

    // 按小组分组聚合数据
    const groupAggregated = aggregateByGroup(filtered);
    setFilteredData(groupAggregated);

    // 重新计算 KPI
    const newKpi = calculateKPI(groupAggregated);
    setKpiData(newKpi);
  };

  // 按小组聚合数据
  const aggregateByGroup = (data: ClassData[]): ClassData[] => {
    const groupMap = new Map<string, {
      data: ClassData;
      count: number;
      sums: Record<string, number>;
    }>();

    data.forEach((row) => {
      const groupKey = `${row.营期}-${row.月份}-${row.小组}`;

      if (!groupMap.has(groupKey)) {
        groupMap.set(groupKey, {
          data: {
            ...row,
            id: groupKey,
            班级: row.小组, // 小组维度，班级字段显示小组名
          },
          count: 0,
          sums: {},
        });
      }

      const groupInfo = groupMap.get(groupKey)!;
      groupInfo.count += 1;

      // 分类处理字段：累加字段 vs 平均字段
      const sumFields = [
        '添加人数', '转化人数', '流水', '产值', '定金人数',
        'day0发言', 'day0回复', 'day0回复时长',
        'day1晨读', 'day1到播', 'day1发言', 'day1回复', 'day1回复时长',
        'day2晨读', 'day2到播', 'day2发言', 'day2回复', 'day2回复时长',
        'day3晨读', 'day3到播', 'day3发言', 'day3回复', 'day3回复时长', 'day3单数', 'day3直播发言', 'day3直播单数',
        'day4晨读', 'day4到播', 'day4发言', 'day4回复', 'day4回复时长', 'day4单数', 'day4直播发言', 'day4直播单数',
        'day5晨读', 'day5到播', 'day5发言', 'day5回复', 'day5回复时长', 'day5单数', 'day5直播发言', 'day5直播单数',
        'day6到播', 'day6发言', 'day6回复', 'day6回复时长', 'day6单数', 'day6直播发言', 'day6直播单数',
        'day7到播', 'day7发言', 'day7回复', 'day7回复时长', 'day7单数', 'day7直播单数',
        '保温进群', '保温到播', '保温拉黑'
      ];

      // 聚合数值字段
      Object.keys(row).forEach((key) => {
        if (!['营期', '月份', '小组', '班级', 'id'].includes(key)) {
          const value = row[key as keyof ClassData];
          const numValue = typeof value === 'number' ? value : parseFloat(String(value ?? 0));

          if (!isNaN(numValue)) {
            if (!groupInfo.sums[key]) {
              groupInfo.sums[key] = 0;
            }
            groupInfo.sums[key] += numValue;
          }
        }
      });
    });

    // 计算最终值：累加字段直接使用总和，其他字段计算平均值
    const result: ClassData[] = [];
    groupMap.forEach((groupInfo) => {
      const finalData = { ...groupInfo.data };

      Object.keys(groupInfo.sums).forEach((key) => {
        const totalSum = groupInfo.sums[key];
        const count = groupInfo.count;

        // 判断该字段应该累加还是平均
        // 成本、ROI、转化率等比率/单值字段应该计算平均值
        const avgFields = [
          '成本', 'ROI',
          '转化率', '个销占比', '待支付率', '待支付转率', '高沉浸率', '高沉浸转率',
          '定金回收率', 'day3出单占比', 'day4出单占比', 'day5出单占比', 'day6出单占比', 'day7出单占比',
          'day1留存', 'day2留存', 'day3留存', 'day6留存', 'day7留存',
          'day3转率', 'day3待支付率', 'day3待支付转率', 'day3到播转率', 'd3到播待支付率', 'd3到播待支付转率',
          'day4转率', 'day4待支付率', 'day4待支付转率', 'day4到播转率', 'd4到播待支付率', 'd4到播待支付转率',
          'day5转率', 'day5待支付率', 'day5待支付转率', 'day5到播转率', 'd5下午到播转率', 'd5下午到播待支付率', 'd5下午到播待支付转率',
          'day5晚上到播转率', 'd5晚上到播待支付率', 'd5晚上到播待支付转率',
          'day6转率', 'day6待支付率', 'day6待支付转率', 'day6到播转率', 'day6晚上到播转率', 'd6晚上到播待支付率', 'd6晚上到播待支付转率',
          'day7转率', 'day7待支付率', 'day7待支付转率', 'day7到播转率', 'd7到播待支付率', 'd7到播待支付转率'
        ];

        // 这些字段计算平均值
        if (avgFields.includes(key)) {
          (finalData as any)[key] = totalSum / count;
        } else {
          // 其他字段使用总和（添加人数、流水、产值等）
          (finalData as any)[key] = totalSum;
        }
      });

      result.push(finalData);
    });

    return result;
  };

  const handlePeriodChange = (value: number[]) => {
    setSelectedPeriod(value);
    applyFilters(allData, value, selectedMonth);
  };

  const handleMonthChange = (value: number | 'all') => {
    setSelectedMonth(value);
    applyFilters(allData, selectedPeriod, value);
  };

  const handleMetricsChange = (index: number, value: string[]) => {
    setPanelMetrics(prev => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  // 监听从父组件传递的数据变化
  useEffect(() => {
    if (initialData.length > 0) {
      setAllData(initialData);
      applyFilters(initialData, selectedPeriod, selectedMonth);
    }
  }, [initialData]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/20">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold">小组数据分析看板</h1>
              <p className="text-xs text-muted-foreground">Group Dimension Dashboard</p>
            </div>
            {allData.length > 0 && (
              <ExportActions data={filteredData} chartRef={chartRef} />
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* 数据上传说明 */}
        <div className="bg-muted/50 p-4 rounded-lg">
          <div className="flex items-start gap-3">
            <Users className="h-5 w-5 text-primary mt-0.5" />
            <div>
              <h3 className="font-semibold mb-1">小组维度数据分析</h3>
              <p className="text-sm text-muted-foreground">
                上传包含班级详细数据的 Excel 文件，系统将自动按小组聚合并展示分析结果。
                每个小组的数据将包含该小组下所有班级的汇总统计。
              </p>
            </div>
          </div>
        </div>

        <FileUpload onFileUpload={handleFileUpload} isLoading={isLoading} />

        {allData.length > 0 && (
          <>
            <DataFilters
              data={allData}
              selectedPeriod={selectedPeriod}
              selectedMonth={selectedMonth}
              selectedGroups={[]}
              selectedMonitors={[]}
              selectedChannels={[]}
              selectedMetrics={panelMetrics[0]}
              onPeriodChange={handlePeriodChange}
              onMonthChange={handleMonthChange}
              onGroupsChange={() => {}}
              onMonitorsChange={() => {}}
              onChannelsChange={() => {}}
              onMetricsChange={(v) => handleMetricsChange(0, v)}
            />

            <KPICards {...kpiData} />

            <div className="bg-muted/50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">当前数据范围</h3>
                  <p className="text-sm text-muted-foreground">
                    {selectedMonth === 'all' ? '全部月份' : `${selectedMonth}月`} ×{' '}
                    {selectedPeriod.length === 0 ? '全部营期' : selectedPeriod.map(p => `第${p}期`).join('、')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold">{filteredData.length}</p>
                  <p className="text-xs text-muted-foreground">个小组</p>
                </div>
              </div>
            </div>

            <div ref={chartRef} className="rounded-xl border bg-card shadow-sm">
              <div className="px-5 py-3 border-b flex items-center gap-3">
                <h2 className="text-sm font-semibold text-muted-foreground whitespace-nowrap">数据明细</h2>
                <div className="flex-1 max-w-xs">
                  <MultiSelect options={allMetrics} selected={panelMetrics[0]} onChange={(v) => handleMetricsChange(0, v)} placeholder="选择指标" groups={metricCategories} />
                </div>
                <button onClick={() => setShowChart(!showChart)} className="flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md hover:bg-muted transition-colors text-muted-foreground">
                  {showChart ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {showChart ? '隐藏图表' : '显示图表'}
                </button>
              </div>
              <div className={`grid ${showChart ? 'lg:grid-cols-[55fr_45fr]' : ''} divide-y lg:divide-y-0 lg:divide-x`}>
                <div className="p-4">
                  <DataTable data={filteredData} displayMetrics={panelMetrics[0]} maxHeight="400px" />
                </div>
                {showChart && (
                  <div className="p-4">
                    <Charts data={filteredData} displayMetrics={panelMetrics[0]} />
                  </div>
                )}
              </div>
            </div>
            <div className="rounded-xl border bg-card shadow-sm">
              <div className="px-5 py-3 border-b flex items-center gap-3">
                <h2 className="text-sm font-semibold text-muted-foreground whitespace-nowrap">数据明细</h2>
                <div className="flex-1 max-w-xs">
                  <MultiSelect options={allMetrics} selected={panelMetrics[1]} onChange={(v) => handleMetricsChange(1, v)} placeholder="选择指标" groups={metricCategories} />
                </div>
              </div>
              <div className={`grid ${showChart ? 'lg:grid-cols-[55fr_45fr]' : ''} divide-y lg:divide-y-0 lg:divide-x`}>
                <div className="p-4">
                  <DataTable data={filteredData} displayMetrics={panelMetrics[1]} maxHeight="400px" />
                </div>
                {showChart && (
                  <div className="p-4">
                    <Charts data={filteredData} displayMetrics={panelMetrics[1]} />
                  </div>
                )}
              </div>
            </div>
            <div className="rounded-xl border bg-card shadow-sm">
              <div className="px-5 py-3 border-b flex items-center gap-3">
                <h2 className="text-sm font-semibold text-muted-foreground whitespace-nowrap">数据明细</h2>
                <div className="flex-1 max-w-xs">
                  <MultiSelect options={allMetrics} selected={panelMetrics[2]} onChange={(v) => handleMetricsChange(2, v)} placeholder="选择指标" groups={metricCategories} />
                </div>
              </div>
              <div className={`grid ${showChart ? 'lg:grid-cols-[55fr_45fr]' : ''} divide-y lg:divide-y-0 lg:divide-x`}>
                <div className="p-4">
                  <DataTable data={filteredData} displayMetrics={panelMetrics[2]} maxHeight="400px" />
                </div>
                {showChart && (
                  <div className="p-4">
                    <Charts data={filteredData} displayMetrics={panelMetrics[2]} />
                  </div>
                )}
              </div>
            </div>
            <div className="rounded-xl border bg-card shadow-sm">
              <div className="px-5 py-3 border-b flex items-center gap-3">
                <h2 className="text-sm font-semibold text-muted-foreground whitespace-nowrap">数据明细</h2>
                <div className="flex-1 max-w-xs">
                  <MultiSelect options={allMetrics} selected={panelMetrics[3]} onChange={(v) => handleMetricsChange(3, v)} placeholder="选择指标" groups={metricCategories} />
                </div>
              </div>
              <div className={`grid ${showChart ? 'lg:grid-cols-[55fr_45fr]' : ''} divide-y lg:divide-y-0 lg:divide-x`}>
                <div className="p-4">
                  <DataTable data={filteredData} displayMetrics={panelMetrics[3]} maxHeight="400px" />
                </div>
                {showChart && (
                  <div className="p-4">
                    <Charts data={filteredData} displayMetrics={panelMetrics[3]} />
                  </div>
                )}
              </div>
            </div>
            <div className="rounded-xl border bg-card shadow-sm">
              <div className="px-5 py-3 border-b flex items-center gap-3">
                <h2 className="text-sm font-semibold text-muted-foreground whitespace-nowrap">数据明细</h2>
                <div className="flex-1 max-w-xs">
                  <MultiSelect options={allMetrics} selected={panelMetrics[4]} onChange={(v) => handleMetricsChange(4, v)} placeholder="选择指标" groups={metricCategories} />
                </div>
              </div>
              <div className={`grid ${showChart ? 'lg:grid-cols-[55fr_45fr]' : ''} divide-y lg:divide-y-0 lg:divide-x`}>
                <div className="p-4">
                  <DataTable data={filteredData} displayMetrics={panelMetrics[4]} maxHeight="400px" />
                </div>
                {showChart && (
                  <div className="p-4">
                    <Charts data={filteredData} displayMetrics={panelMetrics[4]} />
                  </div>
                )}
              </div>
            </div>

            {/* AI 智能分析 - 小组维度 */}
            {filteredData.length > 0 && (
              <div className="mt-6">
                <AIAnalysis
                  data={filteredData}
                  selectedMetrics={panelMetrics[0]}
                  filters={{
                    selectedMonth,
                    selectedPeriod,
                    selectedGroups: [],
                  }}
                  dashboardType="group"
                />
              </div>
            )}
          </>
        )}

        {allData.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center bg-muted/30 rounded-lg">
            <div className="p-4 bg-muted rounded-full mb-4">
              <Users className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold mb-2">暂无数据</h3>
            <p className="text-sm text-muted-foreground max-w-md">
              请上传包含班级详细数据的 Excel 文件，系统将自动按小组聚合并展示分析结果
            </p>
          </div>
        )}
      </main>

      <footer className="border-t mt-12">
        <div className="container mx-auto px-4 py-4 text-center text-sm text-muted-foreground">
          小组数据分析看板 © 2026
        </div>
      </footer>
    </div>
  );
}
