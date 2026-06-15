'use client';

import { useState, useRef, useEffect } from 'react';
import { FileUpload } from '@/components/file-upload';
import { KPICards } from '@/components/kpi-cards';
import { DataTable } from '@/components/data-table';
import { Charts } from '@/components/charts';
import { DataFilters } from '@/components/data-filters';
import { MultiSelect } from '@/components/multi-select';
import { ExportActions } from '@/components/export-actions';
import { AIAnalysis } from '@/components/ai-analysis';
import {
  calculateKPI,
  filterData,
  sortByGroupAndClass,
} from '@/lib/excel-parser';
import { safeParseExcelFile } from '@/lib/data-validator';
import { generateFormatReport } from '@/lib/data-format-validator';
import { ClassData } from '@/types';
import { Eye, EyeOff, Save, RotateCcw } from 'lucide-react';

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

interface ClassDashboardPageProps {
  initialData?: ClassData[];
  onDataUpdate?: (data: ClassData[]) => void;
}

export function ClassDashboardPage({ initialData = [], onDataUpdate }: ClassDashboardPageProps) {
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
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [selectedMonitors, setSelectedMonitors] = useState<string[]>([]);
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [panelMetrics, setPanelMetrics] = useState<string[][]>([
    ['day1晨读'], [], [], [], []
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [showChart, setShowChart] = useState(true);

  const chartRef = useRef<HTMLDivElement>(null);

  // 保存配置到 localStorage
  const saveConfiguration = () => {
    const config = {
      selectedPeriod,
      selectedMonth,
      selectedGroups,
      selectedMonitors,
      selectedChannels,
      panelMetrics,
      showChart,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem('dashboard-config', JSON.stringify(config));
  };

  // 从 localStorage 加载配置
  const loadConfiguration = () => {
    try {
      const saved = localStorage.getItem('dashboard-config');
      if (saved) {
        const config = JSON.parse(saved);
        console.log('加载已保存的配置:', config);
        return config;
      }
    } catch (error) {
      console.error('加载配置失败:', error);
    }
    return null;
  };

  // 重置配置
  const resetConfiguration = () => {
    localStorage.removeItem('dashboard-config');
    setSelectedPeriod([]);
    setSelectedMonth('all');
    setSelectedGroups([]);
    setSelectedMonitors([]);
    setSelectedChannels([]);
    setPanelMetrics([['day1晨读'], [], [], [], []]);
    setShowChart(true);
  };

  const handleFileUpload = async (file: File) => {
    setIsLoading(true);
    try {
      // 清除旧数据缓存，确保使用新上传的数据
      console.log('🗑️ 清除旧数据缓存...');
      localStorage.removeItem('class-dashboard-data');
      localStorage.removeItem('group-dashboard-data');

      const result = await safeParseExcelFile(file);

      if (!result.isValid) {
        alert(`数据验证失败：\n${result.errors.join('\n')}`);
        return;
      }

      if (result.warnings.length > 0) {
        console.warn('数据警告:', result.warnings);
      }

      const data = result.data!;
      console.log('✅ 解析的数据:', data.length, '条');

      // 打印第一条数据的成本值用于调试
      if (data.length > 0) {
        console.log('📊 第一条数据示例:', {
          班级: data[0].班级,
          成本: data[0].成本,
          成本类型: typeof data[0].成本,
        });
      }

      setAllData(data);

      // 通知父组件更新数据
      if (onDataUpdate) {
        onDataUpdate(data);
      }

      const kpi = calculateKPI(data);
      setKpiData(kpi);

      const config = loadConfiguration();
      if (config) {
        applyFilters(data, normalizePeriod(config.selectedPeriod), config.selectedMonth, config.selectedGroups, config.selectedMonitors || [], config.selectedChannels || []);
      } else {
        applyFilters(data, selectedPeriod, selectedMonth, selectedGroups, selectedMonitors, selectedChannels);
      }

      if (result.warnings.length > 0) {
        alert(`文件上传成功！\n\n注意：\n${result.warnings.join('\n')}`);
      }

      const formatReport = generateFormatReport(data);
      if (!formatReport.includes('✅ 数据格式检查通过')) {
        console.log('数据格式检测报告：\n', formatReport);
      }
    } catch (error) {
      console.error('文件处理失败:', error);
      alert(`文件处理失败：${error instanceof Error ? error.message : '未知错误'}`);
    } finally {
      setIsLoading(false);
    }
  };

  const applyFilters = (
    data: ClassData[],
    period: number[],
    month: number | 'all',
    groups: string[],
    monitors: string[],
    channels: string[]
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
      if (groups.length > 0 && !groups.includes(row.小组)) {
        return false;
      }
      if (monitors.length > 0 && !monitors.includes(row.班级)) {
        return false;
      }
      if (channels.length > 0 && !channels.includes(row.二级渠道)) {
        return false;
      }
      return true;
    });

    filtered = period.length > 1
      ? [...filtered].sort((a, b) => {
          const periodDiff = Number(b.营期) - Number(a.营期);
          if (periodDiff !== 0) return periodDiff;
          const groupCompare = a.小组.localeCompare(b.小组, 'zh');
          if (groupCompare !== 0) return groupCompare;
          return a.班级.localeCompare(b.班级, 'zh');
        })
      : sortByGroupAndClass(filtered);
    setFilteredData(filtered);

    const newKpi = calculateKPI(filtered);
    setKpiData(newKpi);
  };

  const normalizePeriod = (p: any): number[] => {
    if (Array.isArray(p)) return p;
    if (p === 'all' || p === undefined) return [];
    return [Number(p)];
  };

  const handlePeriodChange = (value: number[]) => {
    setSelectedPeriod(value);
    applyFilters(allData, value, selectedMonth, selectedGroups, selectedMonitors, selectedChannels);
  };

  const handleMonthChange = (value: number | 'all') => {
    setSelectedMonth(value);
    applyFilters(allData, selectedPeriod, value, selectedGroups, selectedMonitors, selectedChannels);
  };

  const handleGroupsChange = (value: string[]) => {
    setSelectedGroups(value);
    applyFilters(allData, selectedPeriod, selectedMonth, value, selectedMonitors, selectedChannels);
  };

  const handleMonitorsChange = (value: string[]) => {
    setSelectedMonitors(value);
    applyFilters(allData, selectedPeriod, selectedMonth, selectedGroups, value, selectedChannels);
  };

  const handleChannelsChange = (value: string[]) => {
    setSelectedChannels(value);
    applyFilters(allData, selectedPeriod, selectedMonth, selectedGroups, selectedMonitors, value);
  };

  const handleMetricsChange = (index: number, value: string[]) => {
    setPanelMetrics(prev => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  useEffect(() => {
    const config = loadConfiguration();
    if (config) {
      if (config.selectedPeriod !== undefined) {
        const p = config.selectedPeriod;
        setSelectedPeriod(Array.isArray(p) ? p : (p === 'all' ? [] : [p]));
      }
      if (config.selectedMonth !== undefined) setSelectedMonth(config.selectedMonth);
      if (config.selectedGroups) setSelectedGroups(config.selectedGroups);
      if (config.selectedMonitors) setSelectedMonitors(config.selectedMonitors);
      if (config.selectedChannels) setSelectedChannels(config.selectedChannels);
      if (config.panelMetrics) setPanelMetrics(config.panelMetrics);
      else if (config.selectedMetrics) setPanelMetrics([config.selectedMetrics, [], [], [], []]);
      if (config.showChart !== undefined) setShowChart(config.showChart);
    }
  }, []);

  // 监听从父组件传递的数据变化
  useEffect(() => {
    if (initialData.length > 0) {
      setAllData(initialData);
      const config = loadConfiguration();
      if (config) {
        applyFilters(initialData, normalizePeriod(config.selectedPeriod), config.selectedMonth, config.selectedGroups, config.selectedMonitors || [], config.selectedChannels || []);
      }
    }
  }, [initialData]);

  useEffect(() => {
    if (allData.length > 0) {
      const config = loadConfiguration();
      if (config) {
        applyFilters(allData, normalizePeriod(config.selectedPeriod), config.selectedMonth, config.selectedGroups, config.selectedMonitors || [], config.selectedChannels || []);
      }
    }
  }, [allData.length]);

  useEffect(() => {
    if (allData.length > 0) {
      const timer = setTimeout(() => {
        saveConfiguration();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [selectedPeriod, selectedMonth, selectedGroups, selectedMonitors, selectedChannels, panelMetrics, showChart]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/20">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold">班级数据分析看板</h1>
              <p className="text-xs text-muted-foreground">Class Dimension Dashboard</p>
            </div>
            {allData.length > 0 && (
              <ExportActions data={filteredData} chartRef={chartRef} />
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        <FileUpload onFileUpload={handleFileUpload} isLoading={isLoading} />

        {allData.length > 0 && (
          <>
            <DataFilters
              data={allData}
              selectedPeriod={selectedPeriod}
              selectedMonth={selectedMonth}
              selectedGroups={selectedGroups}
              selectedMonitors={selectedMonitors}
              selectedChannels={selectedChannels}
              selectedMetrics={panelMetrics[0]}
              onPeriodChange={handlePeriodChange}
              onMonthChange={handleMonthChange}
              onGroupsChange={handleGroupsChange}
              onMonitorsChange={handleMonitorsChange}
              onChannelsChange={handleChannelsChange}
              onMetricsChange={(v) => handleMetricsChange(0, v)}
            />

            <KPICards {...kpiData} />

            <div className="bg-muted/50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">当前筛选</h3>
                  <p className="text-sm text-muted-foreground">
                    {selectedMonth === 'all' ? '全部月份' : `${selectedMonth}月`} ×{' '}
                    {selectedPeriod.length === 0 ? '全部营期' : selectedPeriod.map(p => `第${p}期`).join('、')} ×{' '}
                    {selectedGroups.length === 0 ? '全部小组' : selectedGroups.join('、')} ×{' '}
                    {selectedMonitors.length === 0 ? '全部班长' : selectedMonitors.join('、')}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-2xl font-bold">{filteredData.length}</p>
                    <p className="text-xs text-muted-foreground">条记录</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={saveConfiguration}
                      className="flex items-center gap-2 px-3 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                    >
                      <Save className="h-4 w-4" />
                      保存
                    </button>
                    <button
                      onClick={resetConfiguration}
                      className="flex items-center gap-2 px-3 py-2 text-sm bg-background border rounded-md hover:bg-muted transition-colors"
                    >
                      <RotateCcw className="h-4 w-4" />
                      重置
                    </button>
                  </div>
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
                  <DataTable data={filteredData} displayMetrics={panelMetrics[0]} />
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
                  <DataTable data={filteredData} displayMetrics={panelMetrics[1]} />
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
                  <DataTable data={filteredData} displayMetrics={panelMetrics[2]} />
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
                  <DataTable data={filteredData} displayMetrics={panelMetrics[3]} />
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
                  <DataTable data={filteredData} displayMetrics={panelMetrics[4]} />
                </div>
                {showChart && (
                  <div className="p-4">
                    <Charts data={filteredData} displayMetrics={panelMetrics[4]} />
                  </div>
                )}
              </div>
            </div>

            {filteredData.length > 0 && (
              <div className="mt-6">
                <AIAnalysis
                  data={filteredData}
                  selectedMetrics={panelMetrics[0]}
                  filters={{
                    selectedMonth,
                    selectedPeriod,
                    selectedGroups,
                  }}
                />
              </div>
            )}
          </>
        )}
      </main>

      <footer className="border-t mt-12">
        <div className="container mx-auto px-4 py-4 text-center text-sm text-muted-foreground">
          班级数据分析看板 © 2026
        </div>
      </footer>
    </div>
  );
}
