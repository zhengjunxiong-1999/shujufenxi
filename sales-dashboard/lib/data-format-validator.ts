import { ClassData } from '@/types';

export interface FormatIssue {
  field: string;
  issue: string;
  severity: 'error' | 'warning' | 'info';
  suggestion: string;
  affectedRows: number;
}

/**
 * 检测数据格式问题
 */
export function detectDataFormatIssues(data: ClassData[]): FormatIssue[] {
  const issues: FormatIssue[] = [];

  if (data.length === 0) {
    return issues;
  }

  // 检测百分比字段
  const percentageFields = data[0]
    ? Object.keys(data[0]).filter(key =>
        key.includes('率') ||
        key.includes('占比') ||
        key.includes('沉浸') ||
        ['晨读', '到播', '留存', '发言', '回复', '保温', '拉黑'].some(field => key.includes(field))
      )
    : [];

  percentageFields.forEach(field => {
    // 检查前10行数据
    const sampleSize = Math.min(10, data.length);
    let maxPercentage = 0;
    let minPercentage = Infinity;
    let smallDecimalCount = 0; // 小于等于1的数量
    let largePercentageCount = 0; // 大于1的数量

    for (let i = 0; i < sampleSize; i++) {
      const value = data[i][field as keyof ClassData];
      const numValue = typeof value === 'number' ? value : parseFloat(String(value ?? 0));

      if (!isNaN(numValue)) {
        maxPercentage = Math.max(maxPercentage, numValue);
        minPercentage = Math.min(minPercentage, numValue);

        if (numValue <= 1) {
          smallDecimalCount++;
        } else {
          largePercentageCount++;
        }
      }
    }

    // 判断格式问题
    if (maxPercentage > 100) {
      issues.push({
        field,
        issue: `百分比字段值超过100%`,
        severity: 'error',
        suggestion: `"${field}" 字段的最大值是 ${maxPercentage.toFixed(2)}%，已超过100%的合理范围。如果原始数据是百分比格式（如53.6表示53.6%），系统会自动处理。如果是小数格式（如0.536表示53.6%），系统也会自动识别。`,
        affectedRows: largePercentageCount,
      });
    } else if (maxPercentage > 1 && minPercentage > 1) {
      // 所有值都大于1，说明是百分比格式
      issues.push({
        field,
        issue: `数据格式检测：百分比格式`,
        severity: 'info',
        suggestion: `"${field}" 字段的数据是百分比格式（如53.6表示53.6%）。系统会正确显示，无需修改。`,
        affectedRows: sampleSize,
      });
    } else if (maxPercentage <= 1 && smallDecimalCount > largePercentageCount) {
      // 大部分值小于等于1，说明是小数格式
      issues.push({
        field,
        issue: `数据格式检测：小数格式`,
        severity: 'info',
        suggestion: `"${field}" 字段的数据是小数格式（如0.536表示53.6%）。系统会自动转换为百分比显示。`,
        affectedRows: sampleSize,
      });
    } else if (smallDecimalCount > 0 && largePercentageCount > 0) {
      // 混合格式，可能有问题
      issues.push({
        field,
        issue: `数据格式不统一`,
        severity: 'warning',
        suggestion: `"${field}" 字段同时存在小数格式和百分比格式的数据，建议统一格式。`,
        affectedRows: sampleSize,
      });
    }
  });

  // 检测异常大值
  Object.keys(data[0] || {}).forEach(field => {
    if (['营期', '月份', '小组', '班级', 'id'].includes(field)) return;

    const sampleSize = Math.min(10, data.length);
    for (let i = 0; i < sampleSize; i++) {
      const value = data[i][field as keyof ClassData];
      const numValue = typeof value === 'number' ? value : parseFloat(String(value ?? 0));

      if (!isNaN(numValue) && numValue > 1000000 && !field.includes('流水') && !field.includes('产值') && !field.includes('成本')) {
        issues.push({
          field,
          issue: `数值异常大`,
          severity: 'warning',
          suggestion: `"${field}" 字段的值 ${numValue.toFixed(2)} 异常大，请确认数据是否正确。`,
          affectedRows: 1,
        });
        break; // 只报告一次
      }
    }
  });

  return issues;
}

/**
 * 生成数据格式报告
 */
export function generateFormatReport(data: ClassData[]): string {
  const issues = detectDataFormatIssues(data);

  if (issues.length === 0) {
    return '✅ 数据格式检查通过！未发现格式问题。';
  }

  let report = '📊 数据格式检测报告\n\n';
  report += `共发现 ${issues.length} 个问题：\n\n`;

  issues.forEach((issue, index) => {
    const icon = issue.severity === 'error' ? '❌' : issue.severity === 'warning' ? '⚠️' : 'ℹ️';
    report += `${index + 1}. ${icon} ${issue.field}\n`;
    report += `   问题：${issue.issue}\n`;
    report += `   建议：${issue.suggestion}\n`;
    report += `   影响：约 ${issue.affectedRows} 行数据\n\n`;
  });

  report += '\n💡 提示：系统会自动识别和修复大部分格式问题，但建议检查原始数据以确保准确性。';

  return report;
}
