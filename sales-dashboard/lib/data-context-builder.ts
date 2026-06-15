import { ClassData } from '@/types';
import { getCurrentFramework, getFrameworkByType } from '@/lib/ai-analysis-framework';

interface DataContext {
  selectedMonth: number | 'all';
  selectedPeriod: number[];
  selectedGroups: string[];
}

export function prepareDataSummary(
  data: ClassData[],
  selectedMetrics: string[],
): string {
  if (data.length === 0) return '暂无数据';

  let summary = `数据量：${data.length} 条记录\n`;

  selectedMetrics.forEach((metric) => {
    const values = data
      .map((row) => {
        const val = row[metric as keyof ClassData];
        const numVal = typeof val === 'number' ? val : parseFloat(String(val ?? 0));
        return isNaN(numVal) ? null : numVal;
      })
      .filter((v): v is number => v !== null);

    if (values.length > 0) {
      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      const max = Math.max(...values);
      const min = Math.min(...values);

      const maxRow = data.find((row) => {
        const val = row[metric as keyof ClassData];
        const numVal = typeof val === 'number' ? val : parseFloat(String(val ?? 0));
        return numVal === max;
      });
      const minRow = data.find((row) => {
        const val = row[metric as keyof ClassData];
        const numVal = typeof val === 'number' ? val : parseFloat(String(val ?? 0));
        return numVal === min;
      });

      summary += `\n${metric}：\n`;
      summary += `- 平均值：${avg.toFixed(2)}\n`;
      summary += `- 最高：${max.toFixed(2)}（${maxRow?.班级}）\n`;
      summary += `- 最低：${min.toFixed(2)}（${minRow?.班级}）\n`;
    }
  });

  return summary;
}

// 获取数值
function getNum(row: ClassData, key: string): number {
  const val = row[key as keyof ClassData];
  return typeof val === 'number' ? val : parseFloat(String(val ?? 0));
}

// 标准差
function stdDev(values: number[], avg: number): number {
  if (values.length <= 1) return 0;
  const variance = values.reduce((sum, v) => sum + (v - avg) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

// 格式化指标值
function fmtMetric(key: string, value: number): string {
  if (isNaN(value)) return '-';
  if (key.includes('率') || key.includes('占比') || key.includes('留存') ||
      key.includes('晨读') || key.includes('到播') || key.includes('发言') ||
      key.includes('回复') || key.includes('沉浸')) {
    const display = value > 1 ? value : value * 100;
    return `${display.toFixed(2)}%`;
  }
  if (key === 'ROI') return value.toFixed(2);
  return Math.round(value).toLocaleString('zh-CN');
}

export function buildGroupDataSummary(
  data: ClassData[],
  selectedMetrics: string[],
): string {
  if (data.length === 0) return '暂无数据';

  // 按营期分组
  const periodMap = new Map<number, ClassData[]>();
  data.forEach((row) => {
    const period = Number(row.营期);
    if (!periodMap.has(period)) {
      periodMap.set(period, []);
    }
    periodMap.get(period)!.push(row);
  });

  const periods = Array.from(periodMap.keys()).sort((a, b) => a - b);
  let summary = `共 ${data.length} 个小组，分布在 ${periods.length} 个营期\n`;

  periods.forEach((period) => {
    const rows = periodMap.get(period)!;
    const groupNames = rows.map((r) => r.小组 || r.班级).filter(Boolean);
    summary += `\n--- 第${period}期（${rows.length}个小组：${groupNames.join('、')}）---\n`;

    selectedMetrics.forEach((metric) => {
      const items = rows.map((r) => ({ name: r.小组 || r.班级 || '未知', val: getNum(r, metric) })).filter((v) => !isNaN(v.val));
      if (items.length === 0) return;

      const avg = items.reduce((a, b) => a + b.val, 0) / items.length;
      const sd = stdDev(items.map(v => v.val), avg);
      const sorted = [...items].sort((a, b) => b.val - a.val);

      // 紧凑格式：小组名:值(差值) 标记，一行搞定
      summary += `${metric} 均值${fmtMetric(metric, avg)}：`;
      summary += sorted.map((item) => {
        const diff = item.val - avg;
        const sign = diff >= 0 ? '+' : '';
        let suffix = '';
        if (sd > 0) {
          const deviation = Math.abs(diff / sd);
          if (deviation > 1.5) {
            suffix = diff > 0 ? ' ✅' : ' ⚠️';
          }
        }
        return `${item.name}:${fmtMetric(metric, item.val)}(${sign}${fmtMetric(metric, diff)})${suffix}`;
      }).join(' | ');
      summary += '\n';
    });
  });

  return summary;
}

export function buildSystemPrompt(
  data: ClassData[],
  selectedMetrics: string[],
  filters: DataContext,
  dashboardType?: string,
): string {
  const framework = getFrameworkByType(dashboardType);
  const dataSummary = dashboardType === 'group'
    ? buildGroupDataSummary(data, selectedMetrics)
    : prepareDataSummary(data, selectedMetrics);

  return `${framework.systemPrompt}

【分析框架】${framework.name}
${framework.description}

请按照以下维度进行分析：
${framework.dimensions.map((d, i) => `${i + 1}. ${d}`).join('\n')}

【关注重点】
${framework.focusAreas.map((f, i) => `${i + 1}. ${f}`).join('\n')}

${framework.outputFormat}

【筛选条件】
- 月份：${filters.selectedMonth === 'all' ? '全部' : filters.selectedMonth + '月'}
- 营期：${filters.selectedPeriod.length === 0 ? '全部' : filters.selectedPeriod.map(p => '第' + p + '期').join('、')}
- 小组：${filters.selectedGroups.length > 0 ? filters.selectedGroups.join('、') : '全部'}
- 分析指标：${selectedMetrics.join('、')}

【数据摘要】
${dataSummary}`;
}
