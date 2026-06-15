import * as XLSX from 'xlsx';
import { ClassData } from '@/types';

export function parseExcelFile(file: File): Promise<ClassData[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    // 安全的数值转换函数
    const safeNumber = (value: any): number => {
      if (value === null || value === undefined || value === '') {
        return 0;
      }

      // 处理字符串：移除千分位逗号（处理"16,813"这样的格式）
      let processedValue = value;
      if (typeof value === 'string') {
        // 移除所有逗号（千分位分隔符）
        processedValue = value.replace(/,/g, '');
      }

      const num = Number(processedValue);
      return isNaN(num) ? 0 : num;
    };

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        if (!data) {
          reject(new Error('文件读取失败：无法获取文件内容'));
          return;
        }

        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        console.log('Excel解析成功，共', jsonData.length, '行数据');

        // 调试：打印前几行的原始数据（详细）
        console.log('========== 详细调试信息 ==========');
        console.log('前3行原始数据:', jsonData.slice(0, 3).map((row: any, i: number) => ({
          行号: i + 1,
          班级: row['班级'],
          成本原始值: row['总成本'] || row['成本'],
          成本类型: typeof (row['总成本'] || row['成本']),
          成本处理后: safeNumber(row['总成本'] || row['成本']),
          流水原始值: row['流水'],
          流水类型: typeof row['流水'],
          流水处理后: safeNumber(row['流水']),
        })));
        console.log('==================================');

        const classData: ClassData[] = jsonData.map((row: any, index) => {
          return {
            id: `row-${index}`,
            月份: row['月份'] || 0,
            项目: row['项目'] || '',
            营期: row['营期'] || 0,
            开营时间: row['开营时间'] || '',
            班级: row['班级'] || '',
            小组: row['小组'] || '',
            大组: row['大组'] || '',
            二级渠道: row['二级渠道'] || '',
            成本: safeNumber(row['总成本'] || row['成本']),
            ROI: safeNumber(row['ROI']),
            添加人数: safeNumber(row['添加人数']),
            转化人数: safeNumber(row['转化人数']),
            转化率: safeNumber(row['转化率']),
            流水: safeNumber(row['流水']),
            产值: safeNumber(row['产值']),
          个销占比: safeNumber(row['个销占比']),
          待支付率: safeNumber(row['待支付率']),
          待支付转率: safeNumber(row['待支付转率']),
          高沉浸率: safeNumber(row['高沉浸率']),
          高沉浸转率: safeNumber(row['高沉浸转率']),
          定金人数: safeNumber(row['定金人数']),
          定金回收率: safeNumber(row['定金回收率']),
          day3出单占比: safeNumber(row['day3出单占比']),
          day4出单占比: safeNumber(row['day4出单占比']),
          day5出单占比: safeNumber(row['day5出单占比']),
          day6出单占比: safeNumber(row['day6出单占比']),
          day7出单占比: safeNumber(row['day7出单占比']),
          保温进群: safeNumber(row['保温进群']),
          保温到播: safeNumber(row['保温到播']),
          保温拉黑: safeNumber(row['保温拉黑']),
          day0发言: safeNumber(row['day0发言']),
          day0回复: safeNumber(row['day0回复']),
          day0回复时长: safeNumber(row['day0回复时长']),
          day1晨读: safeNumber(row['day1晨读']),
          day1到播: safeNumber(row['day1到播']),
          day1留存: safeNumber(row['day1留存']),
          day1发言: safeNumber(row['day1发言']),
          day1回复: safeNumber(row['day1回复']),
          day1回复时长: safeNumber(row['day1回复时长']),
          day2晨读: safeNumber(row['day2晨读']),
          day2到播: safeNumber(row['day2到播']),
          day2留存: safeNumber(row['day2留存']),
          day2发言: safeNumber(row['day2发言']),
          day2回复: safeNumber(row['day2回复']),
          day2回复时长: safeNumber(row['day2回复时长']),
          day3晨读: safeNumber(row['day3晨读']),
          day3到播: safeNumber(row['day3到播']),
          day3留存: safeNumber(row['day3留存']),
          day3发言: safeNumber(row['day3发言']),
          day3回复: safeNumber(row['day3回复']),
          day3回复时长: safeNumber(row['day3回复时长']),
          day3单数: safeNumber(row['day3单数']),
          day3转率: safeNumber(row['day3转率']),
          day3待支付率: safeNumber(row['day3待支付率']),
          day3待支付转率: safeNumber(row['day3待支付转率']),
          day3直播发言: safeNumber(row['day3直播发言']),
          d3到播均弹幕: safeNumber(row['d3到播均弹幕']),
          day3直播单数: safeNumber(row['day3直播单数']),
          day3到播转率: safeNumber(row['day3到播转率']),
          d3到播待支付率: safeNumber(row['d3到播待支付率']),
          d3到播待支付转率: safeNumber(row['d3到播待支付转率']),
          day4晨读: safeNumber(row['day4晨读']),
          day4到播: safeNumber(row['day4到播']),
          day4留存: safeNumber(row['day4留存']),
          day4发言: safeNumber(row['day4发言']),
          day4回复: safeNumber(row['day4回复']),
          day4回复时长: safeNumber(row['day4回复时长']),
          day4单数: safeNumber(row['day4单数']),
          day4转率: safeNumber(row['day4转率']),
          day4待支付率: safeNumber(row['day4待支付率']),
          day4待支付转率: safeNumber(row['day4待支付转率']),
          day4直播发言: safeNumber(row['day4直播发言']),
          d4到播均弹幕: safeNumber(row['d4到播均弹幕']),
          day4直播单数: safeNumber(row['day4直播单数']),
          day4到播转率: safeNumber(row['day4到播转率']),
          d4到播待支付率: safeNumber(row['d4到播待支付率']),
          d4到播待支付转率: safeNumber(row['d4到播待支付转率']),
          day5晨读: safeNumber(row['day5晨读']),
          day5到播: safeNumber(row['day5到播']),
          day5留存: safeNumber(row['day5留存']),
          day5发言: safeNumber(row['day5发言']),
          day5回复: safeNumber(row['day5回复']),
          day5回复时长: safeNumber(row['day5回复时长']),
          day5单数: safeNumber(row['day5单数']),
          day5转率: safeNumber(row['day5转率']),
          day5待支付率: safeNumber(row['day5待支付率']),
          day5待支付转率: safeNumber(row['day5待支付转率']),
          day5直播发言: safeNumber(row['day5直播发言']),
          d5到播均弹幕: safeNumber(row['d5到播均弹幕']),
          day5直播单数: safeNumber(row['day5直播单数']),
          day5到播转率: safeNumber(row['day5到播转率']),
          day5下午到播转率: safeNumber(row['day5下午到播转率']),
          d5下午到播待支付率: safeNumber(row['d5下午到播待支付率']),
          d5下午到播待支付转率: safeNumber(row['d5下午到播待支付转率']),
          day5晚上到播转率: safeNumber(row['day5晚上到播转率']),
          d5晚上到播待支付率: safeNumber(row['d5晚上到播待支付率']),
          d5晚上到播待支付转率: safeNumber(row['d5晚上到播待支付转率']),
          day6到播: safeNumber(row['day6到播']),
          day6留存: safeNumber(row['day6留存']),
          day6发言: safeNumber(row['day6发言']),
          day6回复: safeNumber(row['day6回复']),
          day6回复时长: safeNumber(row['day6回复时长']),
          day6单数: safeNumber(row['day6单数']),
          day6转率: safeNumber(row['day6转率']),
          day6待支付率: safeNumber(row['day6待支付率']),
          day6待支付转率: safeNumber(row['day6待支付转率']),
          day6直播发言: safeNumber(row['day6直播发言']),
          d6到播均弹幕: safeNumber(row['d6到播均弹幕']),
          day6直播单数: safeNumber(row['day6直播单数']),
          day6晚上到播转率: safeNumber(row['day6晚上到播转率']),
          d6晚上到播待支付率: safeNumber(row['d6晚上到播待支付率']),
          d6晚上到播待支付转率: safeNumber(row['d6晚上到播待支付转率']),
          day7到播: safeNumber(row['day7到播']),
          day7留存: safeNumber(row['day7留存']),
          day7发言: safeNumber(row['day7发言']),
          day7回复: safeNumber(row['day7回复']),
          day7回复时长: safeNumber(row['day7回复时长']),
          day7单数: safeNumber(row['day7单数']),
          day7转率: safeNumber(row['day7转率']),
          day7待支付率: safeNumber(row['day7待支付率']),
          day7待支付转率: safeNumber(row['day7待支付转率']),
          day7直播单数: safeNumber(row['day7直播单数']),
          day7到播转率: safeNumber(row['day7到播转率']),
          d7到播待支付率: safeNumber(row['d7到播待支付率']),
          d7到播待支付转率: safeNumber(row['d7到播待支付转率']),
          };
        });

        resolve(classData);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsBinaryString(file);
  });
}

export function calculateKPI(data: ClassData[]) {
  if (data.length === 0) {
    return {
      总添加人数: 0,
      总流水: 0,
      总产值: 0,
      平均ROI: 0,
      总转化人数: 0,
      平均转化率: 0,
    };
  }

  const total添加人数 = data.reduce((sum, row) => sum + (row.添加人数 || 0), 0);
  const total流水 = data.reduce((sum, row) => sum + (row.流水 || 0), 0);
  const total成本 = data.reduce((sum, row) => sum + (row.成本 || 0), 0);
  const total转化人数 = data.reduce((sum, row) => sum + (row.转化人数 || 0), 0);

  // 计算总单数（所有day单数之和）
  const total单数 = data.reduce((sum, row) => {
    let day单数总和 = 0;
    Object.keys(row).forEach(key => {
      if (key.includes('单数') && !key.includes('直播单数')) {
        const value = row[key as keyof ClassData];
        const numValue = typeof value === 'number' ? value : parseFloat(value as string);
        if (!isNaN(numValue)) {
          day单数总和 += numValue;
        }
      }
    });
    return sum + day单数总和;
  }, 0);

  // 重新计算KPI（按照新的逻辑）
  const totalOutputValue = total添加人数 > 0 ? total流水 / total添加人数 : 0; // 人均产值
  const avgROI = total成本 > 0 ? total流水 / total成本 : 0;
  const avg转化率 = total添加人数 > 0 ? total转化人数 / total添加人数 : 0; // 转化人数/添加人数

  return {
    总添加人数: total添加人数,
    总流水: total流水,
    总产值: totalOutputValue,
    平均ROI: avgROI,
    总转化人数: total转化人数,
    平均转化率: avg转化率,
  };
}

export function getUniqueValues(data: ClassData[], key: keyof ClassData) {
  return Array.from(new Set(data.map((row) => row[key]))).sort();
}

export function filterData(
  data: ClassData[],
  filters: {
    营期?: number | 'all';
    小组?: string | 'all';
  }
) {
  return data.filter((row) => {
    if (filters.营期 !== 'all' && filters.营期 !== undefined && row.营期 !== filters.营期) {
      return false;
    }
    if (filters.小组 !== 'all' && filters.小组 !== undefined && row.小组 !== filters.小组) {
      return false;
    }
    return true;
  });
}

export function sortByGroupAndClass(data: ClassData[]): ClassData[] {
  return [...data].sort((a, b) => {
    const groupCompare = a.小组.localeCompare(b.小组, 'zh');
    if (groupCompare !== 0) return groupCompare;
    return a.班级.localeCompare(b.班级, 'zh');
  });
}

export function exportToExcel(data: ClassData[], filename: string = 'export.xlsx') {
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  XLSX.writeFile(wb, filename);
}
