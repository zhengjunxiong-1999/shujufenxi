'use client';

import { ClassData } from '@/types';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MultiSelect } from '@/components/multi-select';

interface DataFiltersProps {
  data: ClassData[];
  selectedPeriod: number[];
  selectedMonth: number | 'all';
  selectedGroups: string[];
  selectedMonitors: string[];
  selectedChannels: string[];
  selectedMetrics: string[];
  onPeriodChange: (value: number[]) => void;
  onMonthChange: (value: number | 'all') => void;
  onGroupsChange: (value: string[]) => void;
  onMonitorsChange: (value: string[]) => void;
  onChannelsChange: (value: string[]) => void;
  onMetricsChange: (value: string[]) => void;
}

export function DataFilters({
  data,
  selectedPeriod,
  selectedMonth,
  selectedGroups,
  selectedMonitors,
  selectedChannels,
  selectedMetrics,
  onPeriodChange,
  onMonthChange,
  onGroupsChange,
  onMonitorsChange,
  onChannelsChange,
  onMetricsChange,
}: DataFiltersProps) {
  const periods = Array.from(new Set(data.map((d) => d.营期))).sort((a, b) => a - b);
  const months = Array.from(new Set(data.map((d) => d.月份))).sort((a, b) => a - b);
  const periodFilteredData = selectedPeriod.length > 0
    ? data.filter((d) => selectedPeriod.includes(Number(d.营期)))
    : data;
  const groups = Array.from(new Set(periodFilteredData.map((d) => d.小组))).sort((a, b) =>
    a.localeCompare(b, 'zh')
  );
  const monitors = Array.from(new Set(periodFilteredData.map((d) => d.班级))).sort((a, b) =>
    a.localeCompare(b, 'zh')
  );
  const channels = Array.from(new Set(periodFilteredData.map((d) => d.二级渠道))).filter(Boolean).sort((a, b) =>
    a.localeCompare(b, 'zh')
  );

  // 完整的指标分类（包含所有134个列中的数据指标）
  const metricCategories = {
    基础指标: [
      '成本',
      'ROI',
      '添加人数',
      '转化人数',
      '转化率',
      '流水',
      '产值',
      '个销占比',
    ],
    晨读数据: [
      'day1晨读',
      'day2晨读',
      'day3晨读',
      'day4晨读',
      'day5晨读',
    ],
    到播数据: [
      'day1到播',
      'day2到播',
      'day3到播',
      'day4到播',
      'day5到播',
      'day6到播',
      'day7到播',
    ],
    留存数据: [
      'day1留存',
      'day2留存',
      'day3留存',
      'day4留存',
      'day5留存',
      'day6留存',
      'day7留存',
    ],
    发言数据: [
      'day0发言',
      'day1发言',
      'day2发言',
      'day3发言',
      'day4发言',
      'day5发言',
      'day6发言',
      'day7发言',
    ],
    回复数据: [
      'day0回复',
      'day1回复',
      'day2回复',
      'day3回复',
      'day4回复',
      'day5回复',
      'day6回复',
      'day7回复',
    ],
    回复时长: [
      'day0回复时长',
      'day1回复时长',
      'day2回复时长',
      'day3回复时长',
      'day4回复时长',
      'day5回复时长',
      'day6回复时长',
      'day7回复时长',
    ],
    转化数据: [
      'day3转率',
      'day4转率',
      'day5转率',
      'day6转率',
      'day7转率',
    ],
    到播转率: [
      'day3到播转率',
      'day4到播转率',
      'day5到播转率',
      'day6晚上到播转率',
      'day7到播转率',
    ],
    待支付率: [
      '待支付率',
      'day3待支付率',
      'day4待支付率',
      'day5待支付率',
      'day6待支付率',
      'day7待支付率',
    ],
    待支付转率: [
      '待支付转率',
      'day3待支付转率',
      'day4待支付转率',
      'day5待支付转率',
      'day6待支付转率',
      'day7待支付转率',
    ],
    到播待支付率: [
      'd3到播待支付率',
      'd4到播待支付率',
      'd5下午到播待支付率',
      'd5晚上到播待支付率',
      'd6晚上到播待支付率',
      'd7到播待支付率',
    ],
    到播待支付转率: [
      'd3到播待支付转率',
      'd4到播待支付转率',
      'd5下午到播待支付转率',
      'd5晚上到播待支付转率',
      'd6晚上到播待支付转率',
      'd7到播待支付转率',
    ],
    单数数据: [
      'day3单数',
      'day4单数',
      'day5单数',
      'day6单数',
      'day7单数',
    ],
    直播单数: [
      'day3直播单数',
      'day4直播单数',
      'day5直播单数',
      'day6直播单数',
      'day7直播单数',
    ],
    直播发言: [
      'day3直播发言',
      'day4直播发言',
      'day5直播发言',
      'day6直播发言',
    ],
    到播均弹幕: [
      'd3到播均弹幕',
      'd4到播均弹幕',
      'd5到播均弹幕',
      'd6到播均弹幕',
    ],
    出单占比: [
      'day3出单占比',
      'day4出单占比',
      'day5出单占比',
      'day6出单占比',
      'day7出单占比',
    ],
    其他指标: [
      '高沉浸率',
      '高沉浸转率',
      '定金人数',
      '定金回收率',
      '保温进群',
      '保温到播',
      '保温拉黑',
    ],
  };

  // 将所有指标展平为一个数组
  const allMetrics = Object.values(metricCategories).flat();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">数据筛选</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-6">
          <div className="space-y-2">
            <Label htmlFor="month-select">月份</Label>
            <Select
              value={selectedMonth === 'all' ? 'all' : String(selectedMonth)}
              onValueChange={(value) => onMonthChange(value === 'all' ? 'all' : Number(value))}
            >
              <SelectTrigger id="month-select">
                <SelectValue placeholder="选择月份" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部月份</SelectItem>
                {months.map((month) => (
                  <SelectItem key={month} value={String(month)}>
                    {month}月
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="period-select">营期（多选）</Label>
            <MultiSelect
              options={periods.map(p => `第${p}期`)}
              selected={selectedPeriod.length > 0 ? selectedPeriod.map(p => `第${p}期`) : []}
              onChange={(values) => {
                const nums = values.map(v => Number(v.replace('第', '').replace('期', '')));
                onPeriodChange(nums);
              }}
              placeholder="选择要对比的营期"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="group-select">小组（多选）</Label>
            <MultiSelect
              options={groups}
              selected={selectedGroups}
              onChange={onGroupsChange}
              placeholder="选择要对比的小组"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="monitor-select">班长（多选）</Label>
            <MultiSelect
              options={monitors}
              selected={selectedMonitors}
              onChange={onMonitorsChange}
              placeholder="选择要对比的班长"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="channel-select">渠道（多选）</Label>
            <MultiSelect
              options={channels}
              selected={selectedChannels}
              onChange={onChannelsChange}
              placeholder="选择要对比的渠道"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="metric-select">数据指标（多选）</Label>
            <MultiSelect
              options={allMetrics}
              selected={selectedMetrics}
              onChange={onMetricsChange}
              placeholder="选择要对比的指标"
              groups={metricCategories}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
