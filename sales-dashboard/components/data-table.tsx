'use client';

import { useState, useMemo } from 'react';
import { ClassData } from '@/types';
import { ChevronUp, ChevronDown, ChevronsUpDown, Palette } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type SortDirection = 'asc' | 'desc' | null;

interface DataTableProps {
  data: ClassData[];
  displayMetrics: string[];
  maxHeight?: string;
}

export function DataTable({ data, displayMetrics, maxHeight }: DataTableProps) {
  const [sortColumn, setSortColumn] = useState<string>('成本');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [showSum, setShowSum] = useState(false);
  const [showSummary, setShowSummary] = useState(true);
  const [enableGradient, setEnableGradient] = useState(true);
  const [colorScheme, setColorScheme] = useState<string>('blue');

  type ColorScheme = {
    name: string;
    aboveAvg: { r: number; g: number; b: number; alphaMin: number; alphaRange: number };
    belowAvg: { r: number; g: number; b: number; alphaMin: number; alphaRange: number };
  };

  const colorSchemes: Record<string, ColorScheme> = {
    blue: {
      name: '经典蓝',
      aboveAvg: { r: 160, g: 200, b: 255, alphaMin: 0.08, alphaRange: 0.12 },
      belowAvg: { r: 80, g: 130, b: 210, alphaMin: 0.25, alphaRange: 0.30 },
    },
    green: {
      name: '清新绿',
      aboveAvg: { r: 134, g: 239, b: 172, alphaMin: 0.10, alphaRange: 0.15 },
      belowAvg: { r: 74, g: 222, b: 128, alphaMin: 0.20, alphaRange: 0.25 },
    },
    orange: {
      name: '暖橙',
      aboveAvg: { r: 251, g: 191, b: 36, alphaMin: 0.08, alphaRange: 0.12 },
      belowAvg: { r: 245, g: 158, b: 11, alphaMin: 0.18, alphaRange: 0.28 },
    },
    purple: {
      name: '优雅紫',
      aboveAvg: { r: 192, g: 132, b: 252, alphaMin: 0.10, alphaRange: 0.14 },
      belowAvg: { r: 147, g: 51, b: 234, alphaMin: 0.20, alphaRange: 0.26 },
    },
    rose: {
      name: '玫瑰红',
      aboveAvg: { r: 251, g: 113, b: 133, alphaMin: 0.08, alphaRange: 0.14 },
      belowAvg: { r: 225, g: 29, b: 72, alphaMin: 0.18, alphaRange: 0.28 },
    },
  };
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50; // 每页显示50条数据

  // 判断字段是否应该显示为百分比
  const isPercentageField = (key: string): boolean => {
    if (key.includes('率') || key.includes('占比') || key.includes('沉浸')) {
      return true;
    }
    const dayPercentageFields = [
      '晨读', '到播', '留存', '发言', '回复',
      '保温', '拉黑', '回收率'
    ];
    return dayPercentageFields.some(field => key.includes(field));
  };

  // 判断字段是否是货币
  const isCurrencyField = (key: string): boolean => {
    return key === '流水' || key === '产值' || key === '成本';
  };

  const formatMetricValue = (key: string, value: number): string => {
    if (value === null || value === undefined || isNaN(value)) {
      return '-';
    }

    // 货币字段：取整，带千分位，不加¥符号
    if (isCurrencyField(key)) {
      return Math.round(value).toLocaleString('zh-CN');
    }

    // 百分比字段：智能判断格式
    if (isPercentageField(key)) {
      // 如果值 > 1，说明已经是百分比格式（如 53.6 表示 53.6%）
      // 如果值 <= 1，说明是小数格式（如 0.536 表示 53.6%）
      const displayValue = value > 1 ? value : value * 100;

      // 添加合理性检查：百分比不应超过 100%
      if (displayValue > 100) {
        // 如果超过100%，可能是数据格式错误，给出警告
        console.warn(`${key} 的值 ${displayValue}% 超过100%，请检查原始数据`);
      }

      return `${displayValue.toFixed(2)}%`;
    }

    // ROI保留2位小数（从3位改为2位）
    if (key === 'ROI') {
      return value.toFixed(2);
    }

    // 其他数值字段：四舍五入为整数（去掉小数位）
    return Math.round(value).toLocaleString('zh-CN');
  };

  const getMetricValue = (row: ClassData, key: string): string => {
    const value = row[key as keyof ClassData];
    // 确保值是数字类型
    const numValue = typeof value === 'number' ? value : parseFloat(String(value ?? 0));
    return formatMetricValue(key, numValue);
  };

  // 判断指标是否可以计算统计信息（非百分比类数据）
  const canCalculateStats = (metric: string): boolean => {
    // 这些字段可以计算平均值/总和：人数、金额、数值
    const calculableFields = [
      '成本', 'ROI', '添加人数', '转化人数',
      '流水', '产值', '定金人数',
      'day0发言', 'day0回复', 'day0回复时长',
      'day1发言', 'day1回复', 'day1回复时长',
      'day2发言', 'day2回复', 'day2回复时长',
      'day3发言', 'day3回复', 'day3回复时长', 'day3单数', 'day3直播发言', 'd3到播均弹幕', 'day3直播单数',
      'day4发言', 'day4回复', 'day4回复时长', 'day4单数', 'day4直播发言', 'd4到播均弹幕', 'day4直播单数',
      'day5发言', 'day5回复', 'day5回复时长', 'day5单数', 'day5直播发言', 'd5到播均弹幕', 'day5直播单数',
      'day6发言', 'day6回复', 'day6回复时长', 'day6单数', 'day6直播发言', 'd6到播均弹幕', 'day6直播单数',
      'day7发言', 'day7回复', 'day7回复时长', 'day7单数', 'day7直播单数',
      '保温进群', '保温到播', '保温拉黑'
    ];
    return calculableFields.includes(metric);
  };

  // 计算每个指标的统计信息（用于色阶和平均值显示）
  const metricStats = useMemo(() => {
    const stats: Record<string, {
      avg: number;
      sum: number;
      max: number;
      min: number;
      canShowSummary: boolean;  // 是否可以显示平均值/总和
    } | null> = {};

    displayMetrics.forEach((metric) => {
      // 收集所有有效值
      const values = data
        .map((row) => {
          const val = row[metric as keyof ClassData];
          if (val === null || val === undefined || val === '') {
            return NaN;
          }
          const numVal = typeof val === 'number' ? val : parseFloat(String(val));
          return numVal;
        })
        .filter((v) => !isNaN(v));

      if (values.length > 0) {
        const sum = values.reduce((a, b) => a + b, 0);
        const avg = sum / values.length;
        const min = Math.min(...values);
        const max = Math.max(...values);
        const canShowSummary = canCalculateStats(metric);  // 只有非百分比数据才显示汇总

        stats[metric] = { avg, sum, max, min, canShowSummary };
      } else {
        stats[metric] = null;
      }
    });

    return stats;
  }, [data, displayMetrics]);

  // 特殊计算：转化率 = 总单数 / 总添加人数，个销占比 = 个销单数 / 总单数
  const getRatioSummary = (metric: string): string | null => {
    const getSum = (key: string) => data.reduce((s, r) => {
      const v = r[key as keyof ClassData];
      return s + (typeof v === 'number' ? v : parseFloat(String(v ?? 0)));
    }, 0);

    if (metric === '转化率') {
      const totalOrders = getSum('转化人数');
      const totalAdded = getSum('添加人数');
      if (totalAdded === 0) return null;
      return formatMetricValue(metric, totalOrders / totalAdded);
    }

    if (metric === 'ROI') {
      const totalRevenue = getSum('流水');
      const totalCost = getSum('成本');
      if (totalCost === 0) return null;
      return formatMetricValue(metric, totalRevenue / totalCost);
    }

    if (metric === '产值') {
      const totalRevenue = getSum('流水');
      const totalAdded = getSum('添加人数');
      if (totalAdded === 0) return null;
      return formatMetricValue(metric, totalRevenue / totalAdded);
    }

    if (metric === '个销占比') {
      return null;
    }

    // dayN转率 = dayN单数 / 添加人数
    const dayRateMatch = metric.match(/^day(\d+)转率$/);
    if (dayRateMatch) {
      const dayNum = dayRateMatch[1];
      const totalDayOrders = getSum(`day${dayNum}单数`);
      const totalAdded = getSum('添加人数');
      if (totalAdded === 0) return null;
      return formatMetricValue(metric, totalDayOrders / totalAdded);
    }

    // dayN到播转率 = dayN单数 / 添加人数
    const dayArrivalMatch = metric.match(/^day(\d+)到播转率$/);
    if (dayArrivalMatch) {
      const dayNum = dayArrivalMatch[1];
      const totalDayOrders = getSum(`day${dayNum}单数`);
      const totalAdded = getSum('添加人数');
      if (totalAdded === 0) return null;
      return formatMetricValue(metric, totalDayOrders / totalAdded);
    }

    // dayN出单占比 = dayN单数 / 添加人数
    const dayOrderRatioMatch = metric.match(/^day(\d+)出单占比$/);
    if (dayOrderRatioMatch) {
      const dayNum = dayOrderRatioMatch[1];
      const totalDayOrders = getSum(`day${dayNum}单数`);
      const totalAdded = getSum('添加人数');
      if (totalAdded === 0) return null;
      return formatMetricValue(metric, totalDayOrders / totalAdded);
    }

    return null;
  };

  // 格式化汇总值显示（平均值或总和）
  const formatSummaryValue = (metric: string): string => {
    const ratioResult = getRatioSummary(metric);
    if (ratioResult !== null) return ratioResult;

    const stats = metricStats[metric];
    if (!stats || !stats.canShowSummary) {
      return '-';
    }

    if (showSum) {
      return formatMetricValue(metric, stats.sum);
    } else {
      return formatMetricValue(metric, stats.avg);
    }
  };

  // 获取单元格背景色阶（基于平均值判断健康度）
  const getCellBackgroundColor = (value: any, metric: string): string | undefined => {
    if (!enableGradient) return undefined;

    if (value === null || value === undefined || value === '') {
      return undefined;
    }

    const numValue = typeof value === 'number' ? value : parseFloat(String(value));

    if (isNaN(numValue)) {
      return undefined;
    }

    const stats = metricStats[metric];
    if (!stats) {
      return undefined;
    }

    const { avg, max, min } = stats;
    const scheme = colorSchemes[colorScheme];

    let deviation: number;
    if (numValue >= avg) {
      deviation = (numValue - avg) / (max - avg || 1);
    } else {
      deviation = (avg - numValue) / (avg - min || 1);
    }

    const absDeviation = Math.abs(deviation);

    let alpha: number;
    let r: number, g: number, b: number;

    if (numValue >= avg) {
      const c = scheme.aboveAvg;
      alpha = c.alphaMin + absDeviation * c.alphaRange;
      r = c.r; g = c.g; b = c.b;
    } else {
      const c = scheme.belowAvg;
      alpha = c.alphaMin + absDeviation * c.alphaRange;
      r = c.r; g = c.g; b = c.b;
    }

    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  // 排序逻辑
  const sortedData = useMemo(() => {
    if (!sortColumn || sortDirection === null) {
      return data;
    }

    return [...data].sort((a, b) => {
      const aValue = a[sortColumn as keyof ClassData];
      const bValue = b[sortColumn as keyof ClassData];

      // 处理空值
      if (aValue === null || aValue === undefined || aValue === '' ||
          bValue === null || bValue === undefined || bValue === '') {
        return 0;
      }

      // 营期是数字，直接按数值排序
      const aNum = typeof aValue === 'number' ? aValue : parseFloat(String(aValue));
      const bNum = typeof bValue === 'number' ? bValue : parseFloat(String(bValue));

      if (isNaN(aNum) || isNaN(bNum)) {
        return 0;
      }

      if (sortDirection === 'asc') {
        return aNum - bNum;
      } else {
        return bNum - aNum;
      }
    });
  }, [data, sortColumn, sortDirection]);

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      if (sortDirection === 'desc') {
        setSortDirection('asc');
      } else if (sortDirection === 'asc') {
        setSortDirection(null);
        setSortColumn('');
      } else {
        setSortDirection('desc');
      }
    } else {
      setSortColumn(column);
      setSortDirection('desc');
    }
  };

  const getSortIcon = (column: string) => {
    if (sortColumn !== column) {
      return <ChevronsUpDown className="h-4 w-4 opacity-20" />;
    }
    if (sortDirection === 'asc') {
      return <ChevronUp className="h-4 w-4" />;
    }
    if (sortDirection === 'desc') {
      return <ChevronDown className="h-4 w-4" />;
    }
    return <ChevronsUpDown className="h-4 w-4 opacity-20" />;
  };

  // 如果没有选择指标，默认显示一些基础指标
  const metricsToShow = displayMetrics.length > 0 ? displayMetrics : ['成本', '流水', '转化率'];

  // 分页逻辑
  const totalPages = Math.ceil(sortedData.length / itemsPerPage);
  const paginatedData = sortedData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // 重置页码当数据变化时
  useMemo(() => {
    setCurrentPage(1);
  }, [data.length]);

  return (
    <div className="border rounded-lg overflow-hidden">
      {/* 色阶工具栏 */}
      {sortedData.length > 0 && (
        <div className="flex items-center gap-3 px-3 py-2 border-b bg-muted/30 text-xs">
          <div className="flex items-center gap-1.5">
            <Palette className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-muted-foreground">色阶</span>
          </div>
          <button
            onClick={() => setEnableGradient(!enableGradient)}
            className={`px-2 py-0.5 rounded text-xs font-medium transition-colors ${
              enableGradient ? 'bg-muted text-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {enableGradient ? '开启' : '关闭'}
          </button>
          {enableGradient && (
            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground">配色：</span>
              {Object.entries(colorSchemes).map(([key, scheme]) => (
                <button
                  key={key}
                  onClick={() => setColorScheme(key)}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs transition-colors ${
                    colorScheme === key
                      ? 'bg-muted text-foreground font-medium'
                      : 'hover:bg-muted text-muted-foreground'
                  }`}
                >
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full border border-black/10"
                    style={{ backgroundColor: `rgb(${scheme.aboveAvg.r}, ${scheme.aboveAvg.g}, ${scheme.aboveAvg.b})` }}
                  />
                  {scheme.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="overflow-auto" style={maxHeight ? { maxHeight } : undefined}>
        <table className="w-full caption-bottom text-sm">
          <thead className="sticky top-0 z-10 bg-background shadow-md [&_tr]:border-b">
            <tr className="border-b bg-background hover:bg-background">
              <th className="w-[100px] h-10 px-2 text-left align-middle font-medium whitespace-nowrap bg-background">
                <button
                  onClick={() => handleSort('营期')}
                  className="flex items-center gap-1 hover:text-primary transition-colors"
                >
                  营期
                  {getSortIcon('营期')}
                </button>
              </th>
              <th className="w-[120px] h-10 px-2 text-left align-middle font-medium whitespace-nowrap bg-background">
                <button
                  onClick={() => handleSort('小组')}
                  className="flex items-center gap-1 hover:text-primary transition-colors"
                >
                  小组
                  {getSortIcon('小组')}
                </button>
              </th>
              <th className="w-[160px] h-10 px-2 text-left align-middle font-medium whitespace-nowrap bg-background">
                <button
                  onClick={() => handleSort('班级')}
                  className="flex items-center gap-1 hover:text-primary transition-colors"
                >
                  班长
                  {getSortIcon('班级')}
                </button>
              </th>
              {metricsToShow.map((metric) => (
                <th key={metric} className="h-10 px-2 text-right align-middle font-medium whitespace-nowrap bg-background">
                  <button
                    onClick={() => handleSort(metric)}
                    className="flex items-center gap-1 hover:text-primary transition-colors justify-end"
                  >
                    {metric}
                    {getSortIcon(metric)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="[&_tr:last-child]:border-0">
            {sortedData.length === 0 ? (
              <tr className="border-b">
                <td colSpan={3 + metricsToShow.length} className="p-2 align-middle text-center text-muted-foreground py-8">
                  暂无数据，请上传 Excel 文件
                </td>
              </tr>
            ) : (
              <>
                {/* 汇总行 - 放在顶部 */}
                {showSummary && (
                <tr className="border-b font-bold">
                  <td className="p-2 align-middle text-primary" colSpan={3}>
                    <div className="flex items-center gap-2">
                      <Select value={showSum ? 'sum' : 'avg'} onValueChange={(value) => setShowSum(value === 'sum')}>
                        <SelectTrigger className="w-[120px] h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="avg">平均值</SelectItem>
                          <SelectItem value="sum">总和</SelectItem>
                        </SelectContent>
                      </Select>
                      <button
                        onClick={() => setShowSummary(false)}
                        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                        title="隐藏汇总行"
                      >
                        隐藏
                      </button>
                    </div>
                  </td>
                  {metricsToShow.map((metric) => (
                    <td
                      key={`summary-${metric}`}
                      className="p-2 align-middle text-center text-primary font-bold"
                    >
                      {formatSummaryValue(metric)}
                    </td>
                  ))}
                </tr>
                )}
                {!showSummary && (
                <tr className="border-b text-muted-foreground">
                  <td colSpan={3 + metricsToShow.length} className="p-2 align-middle text-center py-1">
                    <button
                      onClick={() => setShowSummary(true)}
                      className="text-xs hover:text-foreground transition-colors"
                    >
                      显示汇总行
                    </button>
                  </td>
                </tr>
                )}
                {/* 数据行 - 带分页 */}
                {paginatedData.map((row) => (
                  <tr key={row.id} className="border-b transition-colors hover:bg-muted/50">
                    <td className="p-2 align-middle font-medium">第{row.营期}期</td>
                    <td className="p-2 align-middle">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                        {row.小组}
                      </span>
                    </td>
                    <td className="p-2 align-middle font-medium">{row.班级}</td>
                    {metricsToShow.map((metric) => {
                      const value = row[metric as keyof ClassData];
                      const bgColor = getCellBackgroundColor(value, metric);
                      return (
                        <td
                          key={metric}
                          className="p-2 align-middle text-center font-semibold"
                          style={{ backgroundColor: bgColor }}
                        >
                          {getMetricValue(row, metric)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </>
            )}
          </tbody>
        </table>
      </div>
      {/* 分页控件 */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t bg-background">
          <div className="text-sm text-muted-foreground">
            显示 {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, sortedData.length)} 条，共 {sortedData.length} 条
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 text-sm border rounded hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
            >
              上一页
            </button>
            <span className="px-3 py-1 text-sm">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 text-sm border rounded hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
            >
              下一页
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
