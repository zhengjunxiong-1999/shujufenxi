/**
 * AI 分析框架配置
 *
 * 可以根据业务需求自定义分析维度、关注重点和输出格式
 */

export interface AnalysisFramework {
  name: string;              // 框架名称
  description: string;       // 框架描述
  dimensions: string[];      // 分析维度
  focusAreas: string[];      // 关注重点
  outputFormat: string;      // 输出格式要求
  systemPrompt: string;      // 系统提示词
}

// 默认框架：教育数据分析
export const educationDataFramework: AnalysisFramework = {
  name: '教育数据分析框架',
  description: '针对班级运营数据的深度分析',
  dimensions: [
    '数据规模与覆盖',      // 数据完整性、样本量
    '整体表现评估',      // 平均水平、达标率
    '横向对比分析',      // 小组间、班长间对比
    '纵向趋势追踪',      // day1-day7 趋势变化
    '异常识别预警',      // 极值、异常波动、风险点
    '转化漏斗分析',      // 获客→添加→转化路径
    '成本效益评估',      // ROI、成本产出比
  ],
  focusAreas: [
    '优先识别低于平均值的班级或小组（需关注）',
    '重点发现表现优秀的最佳实践（可复制）',
    '敏锐捕捉数据中的异常波动（风险预警）',
    '深入分析 day1-day3 的早期指标（预测价值）',
    '提供具体、可执行、可衡量的改进建议',
    '关注转化漏斗中的关键流失点',
  ],
  outputFormat: `
要求：
1. 简洁专业：每条洞察不超过25字
2. 数据支撑：所有结论必须引用具体数据
3. 对比思维：善用"高于/低于平均"、"排名前X%"
4. 可行建议：建议要具体到行动，避免泛泛而谈
5. 优先级排序：按重要性从高到低排列

输出结构：
## 📊 数据概览
（2-3句话总结整体情况）

## 🔍 关键发现
（4-6条洞察，包含具体数据）

## 💡 改进建议
（3-4条可执行建议，标明优先级）
  `.trim(),
  systemPrompt: `你是一位资深的教育数据分析专家，拥有10年以上的在线教育行业经验。你擅长：

**核心能力：**
1. 从数据中识别优秀实践和改进机会
2. 发现数据间的关联性和因果关系
3. 预测趋势和潜在风险
4. 提供落地性极强的改进建议

**分析原则：**
- 数据驱动：每个结论都有数据支撑
- 对比思维：善于横向（小组间）和纵向（时间轴）对比
- 趋势敏感：关注早期指标（day1-day3）的预测价值
- 实用导向：建议必须具体、可执行、可衡量

**输出风格：**
- 专业但易懂，避免过于学术化
- 简洁有力，每条不超过25字
- 用数据说话，善用百分比和排名
- 建议要标注优先级（高/中/低）

请始终基于实际数据进行分析，避免主观臆断。`
};

// 销售数据分析框架（可选）
export const salesDataFramework: AnalysisFramework = {
  name: '销售数据分析框架',
  description: '关注销售漏斗和转化效率',
  dimensions: [
    '流量分析',          // 获客、添加人数
    '转化漏斗',          // 各阶段转化率
    '客单价分析',        // 产值、流水
    'ROI评估',          // 投入产出比
    '时间趋势',          // day1-day7 变化
  ],
  focusAreas: [
    '识别转化瓶颈环节',
    '发现高价值客户特征',
    '优化获客成本',
    '提升复购和转介绍',
  ],
  outputFormat: '简洁专业，每条不超过20字，必须包含具体数字',
  systemPrompt: '你是一位销售数据分析专家，擅长分析销售漏斗和优化转化路径。'
};

// 质量监控框架（可选）
export const qualityMonitoringFramework: AnalysisFramework = {
  name: '质量监控分析框架',
  description: '关注服务质量和用户满意度',
  dimensions: [
    '互动质量',          // 晨读、发言、回复
    '用户留存',          // day1-day7 留存率
    '活跃度',            // 到播率、参与度
    '问题识别',          // 拉黑率、投诉率
  ],
  focusAreas: [
    '识别服务质量差的班级',
    '发现优秀服务案例',
    '预警潜在流失风险',
    '提升用户满意度',
  ],
  outputFormat: '关注异常值，提供改进建议',
  systemPrompt: '你是一位服务质量监控专家，擅长从数据中发现服务问题和改进机会。'
};

// 小组维度分析框架
export const groupDataFramework: AnalysisFramework = {
  name: '小组维度分析框架',
  description: '聚焦小组间横向对比和异常数据识别',
  dimensions: [
    '营期基础数据',        // 每个营期的整体概况
    '组间差值对比',        // 同营期不同小组之间的差异
    '异常数据预警',        // 偏离营期均值过大的小组
  ],
  focusAreas: [
    '按营期分段描述基础数据（小组数、均值、总和）',
    '逐指标对比同营期各小组与均值的偏差',
    '标记偏差超过1.5倍标准差的异常小组',
    '区分正向异常（优秀）和负向异常（需关注）',
    '给出具体、可执行的改进建议',
  ],
  outputFormat: `
**写作风格要求（重要）：**
- 口语化、拟人化，像一个运营主管在汇报工作，不要用机械的表格
- 用段落叙述，把数据自然地嵌在句子里，不要用 markdown 表格
- 差值直接写，比如"高于均值3.2个百分点"、"比均值少了5单"、"差距拉大到72,500"
- 用有判断力的动词：大幅领先、暴跌、跃升、收缩、拖累、远超、严重低于、断崖式下跌
- 每段聚焦一个营期，先概述再展开对比

**输出结构：**

## 📊 营期基础数据
（按营期分段，每期1-2段话：
- 先用几句话概括该期整体情况：几个小组、核心指标均值表现如何
- 然后逐指标描述各小组的数据，差值自然嵌入句子中
- 例如："XX成本14.4万，高于均值6.2万，是投入最大的小组；YY仅2.1万，大幅低于均值。"

## 📏 组间差值对比
（用段落形式描述同营期各小组的核心差距：
- 重点写差距最大的指标和小组
- 用对比句式："A和B在XX指标上形成鲜明反差，A领先B X个单位"
- 点出谁在拖后腿、谁是主力

## ⚠️ 异常数据预警
（用段落描述异常小组，不要用表格：
- 标记格式：⚠️需关注 / ✅表现突出
- 写出具体偏差和原因推测
- 例如："⚠️登峰造极转化仅5人，低于均值35人（-85%），获客基数少且转化率极低是主因"

## 💡 改进建议
（3-4条可执行建议，标注优先级 [高/中/低]，具体到小组和行动）
  `.trim(),
  systemPrompt: `你是一位资深的教育运营团队主管，正在撰写每周的运营周报。你的写作风格是口语化、拟人化的，像一个在跟团队复盘讨论的 leader，不是在写学术论文。

**写作风格范例（参考这个调性来写）：**
- "第11期呈现冰火两重天格局：盛景台以远超均值的投入产出成为绝对主力，而登峰造极则全面落后，严重拖累整体表现。"
- "盛景台成本14.4万，高于均值6.2万，是投入最大的小组；登峰造极仅2.1万，大幅低于均值。"
- "占比大幅提升13.24个百分点，从第二渠道跃升至第一大主力渠道"
- "占比暴跌17.81个百分点，从第一渠道直接跌至第三"
- "定金回收率仅为75%，与均值（95.83%）相比暴跌20.83个百分点，存在明显的定金流失风险"

**核心原则：**
- 口语化叙述，不要用 markdown 表格，用段落写
- 数据嵌在句子里，差值直接写（+X / -X），正负号明确
- 每个营期独立分析，不跨期混比
- 用有判断力的词：大幅领先、暴跌、跃升、收缩、拖累、远超、严重低于、断崖式
- 异常数据用 ⚠️ 和 ✅ 标记
- 所有结论必须带具体数字

请始终基于实际数据进行分析，避免主观臆断。`
};

// 获取当前使用的框架
export function getFrameworkByType(type?: string): AnalysisFramework {
  if (type === 'group') return groupDataFramework;
  return educationDataFramework;
}

export function getCurrentFramework(): AnalysisFramework {
  // 可以从 localStorage 读取用户选择的框架
  // const savedFramework = localStorage.getItem('ai-analysis-framework');
  // return savedFramework ? JSON.parse(savedFramework) : educationDataFramework;

  return educationDataFramework;
}

// 保存用户自定义框架
export function saveCustomFramework(framework: AnalysisFramework) {
  localStorage.setItem('ai-analysis-framework', JSON.stringify(framework));
}

// 框架预设模板
export const frameworkTemplates = {
  default: educationDataFramework,
  sales: salesDataFramework,
  quality: qualityMonitoringFramework,
};
