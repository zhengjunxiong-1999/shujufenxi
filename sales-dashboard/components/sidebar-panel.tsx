'use client';

import { useState, useEffect } from 'react';
import { X, ChevronRight, BarChart3, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FileUpload } from '@/components/file-upload';
import { KPICards } from '@/components/kpi-cards';
import { DataTable } from '@/components/data-table';
import { Charts } from '@/components/charts';
import { DataFilters } from '@/components/data-filters';
import { parseExcelFile, calculateKPI, filterData, sortByGroupAndClass } from '@/lib/excel-parser';
import { ClassData } from '@/types';

interface SidebarPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SidebarPanel({ isOpen, onClose }: SidebarPanelProps) {
  const [allData, setAllData] = useState<ClassData[]>([]);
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
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(['总流水', '总产值']);
  const [isLoading, setIsLoading] = useState(false);

  // 处理文件上传
  const handleFileUpload = async (file: File) => {
    setIsLoading(true);
    try {
      const data = await parseExcelFile(file);
      console.log('侧边栏解析的数据:', data.length, '条');

      setAllData(data);

      const kpi = calculateKPI(data);
      setKpiData(kpi);

      // 应用筛选
      applyFilters(data, selectedPeriod, selectedMonth);
    } catch (error) {
      console.error('文件解析失败:', error);
      alert('文件解析失败，请确保上传的是有效的 Excel 文件');
    } finally {
      setIsLoading(false);
    }
  };

  // 应用筛选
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
    const groupMap = new Map<string, ClassData>();

    data.forEach((row) => {
      const groupKey = `${row.营期}-${row.月份}-${row.小组}`;

      if (!groupMap.has(groupKey)) {
        groupMap.set(groupKey, {
          ...row,
          id: groupKey,
          班级: row.小组, // 小组维度，班级字段显示小组名
        });
      }

      const groupData = groupMap.get(groupKey)!;

      // 聚合数值字段
      Object.keys(row).forEach((key) => {
        if (!['营期', '月份', '小组', '班级', 'id'].includes(key)) {
          const value = row[key as keyof ClassData];
          const numValue = typeof value === 'number' ? value : parseFloat(String(value ?? 0));

          if (!isNaN(numValue)) {
            const currentValue = (groupData as any)[key] || 0;
            (groupData as any)[key] = currentValue + numValue;
          }
        }
      });
    });

    return Array.from(groupMap.values());
  };

  const handlePeriodChange = (value: number[]) => {
    setSelectedPeriod(value);
    applyFilters(allData, value, selectedMonth);
  };

  const handleMonthChange = (value: number | 'all') => {
    setSelectedMonth(value);
    applyFilters(allData, selectedPeriod, value);
  };

  const handleMetricsChange = (value: string[]) => {
    setSelectedMetrics(value);
  };

  return (
    <>
      {/* 触发区域（左侧边缘） */}
      {!isOpen && (
        <div
          className="fixed left-0 top-0 h-full w-1 hover:w-2 bg-primary/20 hover:bg-primary/40 transition-all duration-200 cursor-pointer z-40"
          onClick={onClose}
          title="点击打开小组维度分析"
        />
      )}

      {/* 侧边栏 */}
      <div
        className={`fixed left-0 top-0 h-full bg-background border-r shadow-2xl transition-transform duration-300 ease-in-out z-50 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ width: '85vw', maxWidth: '1200px' }}
      >
        <div className="h-full flex flex-col">
          {/* 头部 */}
          <div className="flex items-center justify-between p-4 border-b bg-primary/5">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <BarChart3 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-bold">小组维度数据分析</h2>
                <p className="text-xs text-muted-foreground">Group Dimension Analysis</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="hover:bg-primary/10"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* 内容区域 */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* 数据上传 */}
            <div className="bg-muted/50 p-4 rounded-lg">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Upload className="h-4 w-4" />
                上传小组数据
              </h3>
              <FileUpload onFileUpload={handleFileUpload} isLoading={isLoading} />
              <p className="text-xs text-muted-foreground mt-2">
                💡 提示：上传包含小组维度数据的 Excel 文件，系统会自动按小组聚合分析
              </p>
            </div>

            {allData.length > 0 && (
              <>
                {/* 数据筛选 */}
                <DataFilters
                  data={allData}
                  selectedPeriod={selectedPeriod}
                  selectedMonth={selectedMonth}
                  selectedGroups={[]}
                  selectedMonitors={[]}
                  selectedChannels={[]}
                  selectedMetrics={selectedMetrics}
                  onPeriodChange={handlePeriodChange}
                  onMonthChange={handleMonthChange}
                  onGroupsChange={() => {}}
                  onMonitorsChange={() => {}}
                  onChannelsChange={() => {}}
                  onMetricsChange={handleMetricsChange}
                />

                {/* KPI 卡片 */}
                <KPICards {...kpiData} />

                {/* 数据统计信息 */}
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

                {/* 数据表格 */}
                <div>
                  <h3 className="font-semibold mb-3">小组数据明细</h3>
                  <DataTable
                    data={filteredData}
                    displayMetrics={selectedMetrics}
                    maxHeight="400px"
                  />
                </div>

                {/* 数据可视化 */}
                <div>
                  <h3 className="font-semibold mb-3">小组数据可视化</h3>
                  <Charts data={filteredData} displayMetrics={selectedMetrics} />
                </div>
              </>
            )}

            {allData.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="p-4 bg-muted rounded-full mb-4">
                  <Upload className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="font-semibold mb-2">暂无数据</h3>
                <p className="text-sm text-muted-foreground max-w-md">
                  请上传包含小组维度数据的 Excel 文件，系统将自动按小组聚合并展示分析结果
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 遮罩层 */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 transition-opacity duration-300"
          onClick={onClose}
        />
      )}

      {/* 悬浮按钮（当侧边栏关闭时显示） */}
      {!isOpen && (
        <Button
          size="sm"
          variant="default"
          onClick={onClose}
          className="fixed left-2 top-1/2 -translate-y-1/2 z-40 shadow-lg"
          title="打开小组维度分析"
        >
          <ChevronRight className="h-4 w-4 mr-1" />
          小组分析
        </Button>
      )}
    </>
  );
}
