import { ClassData } from '@/types';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  data?: ClassData[];
}

/**
 * 验证上传的数据是否符合要求
 */
export function validateData(data: any[]): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 基础验证
  if (!Array.isArray(data)) {
    return {
      isValid: false,
      errors: ['数据格式错误：必须是数组格式'],
      warnings: [],
    };
  }

  if (data.length === 0) {
    return {
      isValid: false,
      errors: ['数据为空，请上传包含数据的文件'],
      warnings: [],
    };
  }

  if (data.length > 10000) {
    warnings.push(`数据量较大（${data.length}条），可能影响性能`);
  }

  // 检查必填字段
  const requiredFields = ['营期', '月份', '小组', '班级'];
  const firstRow = data[0];

  for (const field of requiredFields) {
    if (!(field in firstRow)) {
      errors.push(`缺少必填字段：${field}`);
    }
  }

  if (errors.length > 0) {
    return {
      isValid: false,
      errors,
      warnings,
    };
  }

  // 数据清理和验证
  const cleanedData: ClassData[] = [];
  const invalidRows: number[] = [];

  data.forEach((row, index) => {
    try {
      // 验证必填字段
      if (!row.营期 || !row.月份 || !row.小组 || !row.班级) {
        invalidRows.push(index + 1);
        return;
      }

      // 转换数字字段
      const cleanedRow: any = {
        id: `${row.营期}-${row.月份}-${row.小组}-${row.班级}-${index}`,
        营期: Number(row.营期),
        月份: Number(row.月份),
        小组: String(row.小组),
        班级: String(row.班级),
      };

      // 列名映射（Excel列名 → ClassData字段名）
      const columnMapping: Record<string, string> = {
        '总成本': '成本',
      };

      // 复制其他字段
      Object.keys(row).forEach(key => {
        if (!['营期', '月份', '小组', '班级'].includes(key)) {
          const value = row[key];
          // 尝试转换为数字
          let numValue: number;
          if (typeof value === 'number') {
            numValue = value;
          } else {
            // 处理字符串：移除千分位逗号（如"12,445" -> "12445"）
            const strValue = String(value ?? 0);
            const cleanedStr = strValue.replace(/,/g, ''); // 移除所有逗号
            numValue = parseFloat(cleanedStr);
          }

          const mappedKey = columnMapping[key] || key;
          if (!isNaN(numValue)) {
            (cleanedRow as any)[mappedKey] = numValue;
          } else {
            (cleanedRow as any)[mappedKey] = value;
          }
        }
      });

      cleanedData.push(cleanedRow);
    } catch (error) {
      invalidRows.push(index + 1);
    }
  });

  if (cleanedData.length === 0) {
    return {
      isValid: false,
      errors: ['没有有效的数据行'],
      warnings: [],
    };
  }

  if (invalidRows.length > 0) {
    warnings.push(`跳过了 ${invalidRows.length} 条无效数据（行号：${invalidRows.slice(0, 5).join(', ')}${invalidRows.length > 5 ? '...' : ''}）`);
  }

  return {
    isValid: true,
    errors: [],
    warnings,
    data: cleanedData,
  };
}

/**
 * 安全地解析 Excel 文件
 */
export async function safeParseExcelFile(file: File): Promise<ValidationResult> {
  try {
    // 检查文件类型
    const validTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/octet-stream',
    ];

    if (!validTypes.includes(file.type) && !file.name.match(/\.(xlsx|xls|csv)$/i)) {
      return {
        isValid: false,
        errors: ['不支持的文件格式，请上传 Excel (.xlsx, .xls) 或 CSV 文件'],
        warnings: [],
      };
    }

    // 检查文件大小（限制 10MB）
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return {
        isValid: false,
        errors: [`文件过大（${(file.size / 1024 / 1024).toFixed(2)}MB），最大支持 10MB`],
        warnings: [],
      };
    }

    // 动态导入 xlsx 库
    const XLSX = await import('xlsx');

    // 读取文件
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });

    // 获取第一个工作表
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];

    // 转换为 JSON
    const jsonData = XLSX.utils.sheet_to_json(worksheet, {
      defval: null, // 空单元格用 null 填充
      raw: true,    // 读取原始数值，避免千分位逗号问题
    });

    // 验证数据
    return validateData(jsonData);
  } catch (error) {
    return {
      isValid: false,
      errors: [`文件解析失败：${error instanceof Error ? error.message : '未知错误'}`],
      warnings: [],
    };
  }
}
