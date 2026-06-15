export interface ClassData {
  id: string;
  月份: number;
  项目: string;
  营期: number;
  开营时间: string;
  班级: string;
  小组: string;
  大组: string;
  二级渠道: string;
  成本: number;
  ROI: number;
  添加人数: number;
  转化人数: number;
  转化率: number;
  流水: number;
  产值: number;
  个销占比: number;
  待支付率: number;
  待支付转率: number;
  高沉浸率: number;
  高沉浸转率: number;
  定金人数: number;
  定金回收率: number;
  day3出单占比: number;
  day4出单占比: number;
  day5出单占比: number;
  day6出单占比: number;
  day7出单占比: number;
  保温进群: number;
  保温到播: number;
  保温拉黑: number;
  day0发言: number;
  day0回复: number;
  day0回复时长: number;
  day1晨读: number;
  day1到播: number;
  day1留存: number;
  day1发言: number;
  day1回复: number;
  day1回复时长: number;
  day2晨读: number;
  day2到播: number;
  day2留存: number;
  day2发言: number;
  day2回复: number;
  day2回复时长: number;
  day3晨读: number;
  day3到播: number;
  day3留存: number;
  day3发言: number;
  day3回复: number;
  day3回复时长: number;
  day3单数: number;
  day3转率: number;
  day3待支付率: number;
  day3待支付转率: number;
  day3直播发言: number;
  d3到播均弹幕: number;
  day3直播单数: number;
  day3到播转率: number;
  d3到播待支付率: number;
  d3到播待支付转率: number;
  day4晨读: number;
  day4到播: number;
  day4留存: number;
  day4发言: number;
  day4回复: number;
  day4回复时长: number;
  day4单数: number;
  day4转率: number;
  day4待支付率: number;
  day4待支付转率: number;
  day4直播发言: number;
  d4到播均弹幕: number;
  day4直播单数: number;
  day4到播转率: number;
  d4到播待支付率: number;
  d4到播待支付转率: number;
  day5晨读: number;
  day5到播: number;
  day5留存: number;
  day5发言: number;
  day5回复: number;
  day5回复时长: number;
  day5单数: number;
  day5转率: number;
  day5待支付率: number;
  day5待支付转率: number;
  day5直播发言: number;
  d5到播均弹幕: number;
  day5直播单数: number;
  day5到播转率: number;
  day5下午到播转率: number;
  d5下午到播待支付率: number;
  d5下午到播待支付转率: number;
  day5晚上到播转率: number;
  d5晚上到播待支付率: number;
  d5晚上到播待支付转率: number;
  day6到播: number;
  day6留存: number;
  day6发言: number;
  day6回复: number;
  day6回复时长: number;
  day6单数: number;
  day6转率: number;
  day6待支付率: number;
  day6待支付转率: number;
  day6直播发言: number;
  d6到播均弹幕: number;
  day6直播单数: number;
  day6晚上到播转率: number;
  d6晚上到播待支付率: number;
  d6晚上到播待支付转率: number;
  day7到播: number;
  day7留存: number;
  day7发言: number;
  day7回复: number;
  day7回复时长: number;
  day7单数: number;
  day7转率: number;
  day7待支付率: number;
  day7待支付转率: number;
  day7直播单数: number;
  day7到播转率: number;
  d7到播待支付率: number;
  d7到播待支付转率: number;
}

export interface KPICard {
  title: string;
  value: string | number;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
}

export interface ChartData {
  name: string;
  value: number;
  [key: string]: string | number;
}

export interface User {
  id: number;
  username: string;
  created_at: string;
}

export interface AuthState {
  token: string;
  user: User;
}

export interface DatasetSummary {
  id: number;
  name: string;
  type: 'class' | 'group';
  row_count: number;
  created_at: string;
  updated_at: string;
}

export interface DatasetDetail extends DatasetSummary {
  data: ClassData[];
}

export interface MetricConfig {
  key: keyof ClassData;
  label: string;
  type: 'percentage' | 'number' | 'currency';
  format?: (value: number) => string;
}

export const METRIC_CATEGORIES = {
  基础指标: [
    '成本',
    'ROI',
    '添加人数',
    '转化人数',
    '转化率',
    '流水',
    '产值',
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
  转化数据: [
    'day3转率',
    'day4转率',
    'day5转率',
    'day6转率',
    'day7转率',
    'day3到播转率',
    'day4到播转率',
    'day5到播转率',
  ],
} as const;
