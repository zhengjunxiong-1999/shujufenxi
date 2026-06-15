const ExcelJS = require('exceljs');

async function main() {
  const wb = new ExcelJS.Workbook();

  // ===== Sheet 1: 过程数据目标 =====
  const ws1 = wb.addWorksheet('过程数据目标');
  const targetHeaders = ['核心指标','Day0目标','群内回收时间','Day1目标','群内回收时间','Day2目标','群内回收时间','Day3目标','群内回收时间','Day4目标','群内回收时间','Day5目标','群内回收时间'];
  const targetData = [
    ['有效跟进率','95%','15:00/18:00/21:00','96%','12:00/15:00/18:00/22:00','96%','12:00/15:00/18:00/22:00','96%','12:00/15:00/18:00/23:00','92%','12:00/15:00/18:00/23:00','92%','12:00/15:00/18:00/23:00'],
    ['跟进用户率','96%','15:00/18:00/21:00','98%','12:00/15:00/18:00/22:00','98%','12:00/15:00/18:00/22:00','98%','12:00/15:00/18:00/23:00','93%','12:00/15:00/18:00/23:00','93%','12:00/15:00/18:00/23:00'],
    ['跟进时长','20min','15:00/18:00/21:00','15min','12:00/15:00/18:00/22:00','15min','12:00/15:00/18:00/22:00','15min','12:00/15:00/18:00/23:00','15min','12:00/15:00/18:00/23:00','15min','12:00/15:00/18:00/23:00'],
    ['发送用户率','40%','15:00/18:00/21:00','40%','12:00/15:00/18:00/22:00','35%','12:00/15:00/18:00/22:00','30%','12:00/15:00/18:00/23:00','20%','12:00/15:00/18:00/23:00','10%','12:00/15:00/18:00/23:00'],
    ['到播率','40%','21:00','45%','22:00','40%','22:00','35%','23:00','30%','23:00','20%','23:00'],
    ['有效到播','30%','21:00','30%','22:00','25%','22:00','20%','23:00','15%','23:00','10%','23:00'],
    ['留存率','50%','21:00','65%','22:00','60%','22:00','55%','23:00','50%','23:00','40%','23:00'],
    ['作业率','20%','15:00/18:00/21:00','45%','12:00/15:00/18:00/22:00','40%','12:00/15:00/18:00/22:00','30%','12:00/15:00/18:00/23:00','20%','12:00/15:00/18:00/23:00','10%','12:00/15:00/18:00/23:00'],
    ['私聊信息','10分钟内','15:00/18:00/23:00','10分钟内','12:00/15:00/18:00/23:00','10分钟内','12:00/15:00/18:00/23:00','10分钟内','12:00/15:00/18:00/24:00','10分钟内','12:00/15:00/18:00/24:00','10分钟内','12:00/15:00/18:00/24:00'],
  ];

  const thinBorder = (color) => ({
    top: { style: 'thin', color: { argb: color } },
    bottom: { style: 'thin', color: { argb: color } },
    left: { style: 'thin', color: { argb: color } },
    right: { style: 'thin', color: { argb: color } },
  });

  const hr = ws1.addRow(targetHeaders);
  hr.height = 28;
  hr.eachCell(c => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = thinBorder('FFB4C6E7');
  });

  targetData.forEach((row, i) => {
    const r = ws1.addRow(row);
    r.height = 24;
    r.eachCell(c => {
      c.font = { size: 10 };
      c.alignment = { horizontal: 'center', vertical: 'middle' };
      c.border = thinBorder('FFD9D9D9');
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i % 2 === 0 ? 'FFF2F7FB' : 'FFFFFFFF' } };
      if (c.col === 1) {
        c.font = { bold: true, size: 10 };
        c.alignment = { horizontal: 'left', vertical: 'middle' };
      }
    });
  });

  ws1.getColumn(1).width = 14;
  for (let i = 2; i <= 13; i++) ws1.getColumn(i).width = (i % 2 === 0) ? 11 : 28;

  // ===== Sheet 2: 运营动作时间表 =====
  const ws2 = wb.addWorksheet('运营动作时间表');

  // Merge top-left cells
  ws2.mergeCells('A1', 'A2');
  ws2.mergeCells('B1', 'B2');
  ws2.mergeCells('C1', 'C2');
  ws2.mergeCells('E1', 'K1');

  // Row 1
  const row1 = ws2.getRow(1);
  row1.height = 30;
  [
    [1, '运营阶段', 'FF4472C4'],
    [2, '时间线', 'FF4472C4'],
    [3, '保温期', 'FFED7D31'],
    [4, '', 'FF4472C4'],
    [5, '开营学习期', 'FF4472C4'],
  ].forEach(([col, val, bg]) => {
    const c = row1.getCell(col);
    c.value = val;
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = thinBorder('FFFFFFFF');
  });

  // Row 2: sub-headers
  const row2 = ws2.getRow(2);
  row2.height = 26;
  const subHeaders = ['星期', '时间线', 'Day0', 'Day1', 'Day2', 'Day3', 'Day4', 'Day5'];
  subHeaders.forEach((val, i) => {
    const c = row2.getCell(i + 3);
    c.value = val;
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i <= 1 ? 'FFED7D31' : 'FF5B9BD5' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = thinBorder('FFFFFFFF');
  });

  // Data rows
  const scheduleData = [
    ['早上运营动作', '', '10:30', '清1轮信息', '检查SOP任务、自动回复是否正常检查完再去回复消息（先清逾期）', '检查SOP任务、自动回复是否正常检查完再去回复消息（先清逾期）', '检查SOP任务、自动回复是否正常检查完再去回复消息（先清逾期）', '检查SOP任务、自动回复是否正常检查完再去回复消息（先清逾期）', '检查SOP任务、自动回复是否正常检查完再去回复消息（先清逾期）'],
    ['早上运营动作', '', '10:30-12:00', '检查下发的SOP是否有问题持续清信息，信息控在10分钟内', '清完信息后查看智能是否有逾期记录火群+检查SOP任务是否拥堵', '清完信息后查看智能是否有逾期记录火群+检查SOP任务是否拥堵', '清完信息后查看智能是否有逾期记录火群+检查SOP任务是否拥堵+点评', '解决学员疑问，备注好学员重要信息', '解决学员疑问，跟学员打感情牌'],
    ['中午运营动作', '', '12:00-12:10', '建拉群任务+开自动回复', '更新拉黑数据+火群', '更新拉黑数据+火群', '更新拉黑数据+火群', '更新拉黑数据+火群', '更新拉黑数据+火群'],
    ['中午运营动作', '', '12:10-14:00', '开启广告监控、拉水军、开启群聊防止加好友、改群名', '午休前需要把信息清完', '午休前需要把信息清完', '午休前需要把信息清完', '午休前需要把信息清完', '午休前需要把信息清完'],
    ['下午运营动作', '', '14:00-15:00', '检查智能看看是否有漏回信息', '午休完先清空消息', '午休完先清空消息', '午休完先清空消息', '午休完先清空消息', '午休完先清空消息'],
    ['下午运营动作', '', '15:00-16:00', '清消息，清完消息添加一波已流失学员+发作业', '个性化点评学员作业', '个性化点评学员作业', '个性化点评学员作业', '开始电销，把高意向学员和待支付学员都过一遍', '开始电销，把高意向学员和待支付学员都过一遍'],
    ['下午运营动作', '', '16:00-17:00', '建催到播任务', '直播预告+火群', '语音催到播+火群', '语音催到播+火群', '语音催到播+火群+拉回学习', '语音催到播+火群+拉回学习'],
    ['下午运营动作', '', '17:00-18:00', '吃饭前把信息清零+火群引到播', '发直播间分工', '发直播间分工', '发直播间分工', '发直播间分工', '发直播间分工'],
    ['晚上运营动作', '', '18:00-19:50', '回信息+直播间分工', '登记拉黑数据+吃饭前后都需要清完信息', '登记拉黑数据+吃饭前后都需要清完信息', '登记拉黑数据+吃饭前后都需要清完信息', '登记拉黑数据+吃饭前后都需要清完信息', '登记拉黑数据+吃饭前后都需要清完信息'],
    ['晚上运营动作', '', '19:50-21:00', '保温直播中', '催到播-直播运营-离线挽回-精准发送-3630直播间氛围-快速答疑', '催到播-直播运营-离线挽回-精准发送-3630直播间氛围-快速答疑', '催到播-直播运营-离线挽回-精准发送-3630直播间氛围-快速答疑', '催到播-直播运营-离线挽回-精准发送-3630直播间氛围-快速答疑', '催到播-直播运营-离线挽回-精准发送-3630直播间氛围-快速答疑'],
    ['晚上运营动作', '', '21:00-22:00', '正式课的预告+登记拉黑数据', '登记过程数据表格', '登记过程数据表格', '电销全部待支付学员+登记过程数据表', '电销全部待支付学员+登记过程数据表', '电销全部待支付学员+登记过程数据表'],
    ['晚上运营动作', '', '22:00-23:00', '发晚安分享+清完最后一轮信息', '下播后清完一轮信息', '下播后清完一轮信息', '下播后清完一轮信息，不是高意向学员拉回学习', '下播后清完一轮信息，不是高意向学员拉回学习', '下播后清完一轮信息，跟需要打感情牌'],
    ['晚上运营动作', '', '休息前', '关闭D0自动回复，开D1自动回复', '关闭D1自动回复，开D2自动回复睡前需要清完一轮信息', '关闭D2自动回复，开D3自动回复睡前需要清完一轮信息', '关闭D3自动回复，开D4自动回复睡前需要清完一轮信息', '关闭D4自动回复，开D5自动回复睡前需要清完一轮信息', '关闭D5自动回复，开D6自动回复睡前需要清完一轮信息'],
  ];

  const actionColors = {
    '早上运营动作': 'FFFFF2CC',
    '中午运营动作': 'FFFFE6CC',
    '下午运营动作': 'FFE2EFDA',
    '晚上运营动作': 'FFD9E2F3',
  };

  scheduleData.forEach((row, ri) => {
    const r = ws2.addRow(row);
    r.height = 36;
    const actionType = row[0];
    const bgColor = actionColors[actionType] || 'FFFFFFFF';

    r.eachCell(c => {
      c.font = { size: 10 };
      c.alignment = { horizontal: c.col <= 3 ? 'center' : 'left', vertical: 'middle', wrapText: true };
      c.border = thinBorder('FFD9D9D9');
      if (c.col === 1) {
        c.font = { bold: true, size: 10 };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } };
      } else if (c.col === 3) {
        c.font = { bold: true, size: 10 };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };
      } else {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ri % 2 === 0 ? 'FFF8F9FA' : 'FFFFFFFF' } };
      }
    });
  });

  ws2.getColumn(1).width = 14;
  ws2.getColumn(2).width = 8;
  ws2.getColumn(3).width = 14;
  for (let i = 4; i <= 9; i++) ws2.getColumn(i).width = 42;

  await wb.xlsx.writeFile('C:/Users/adam1/Desktop/运营数据表格.xlsx');
  console.log('Done - saved to Desktop/运营数据表格.xlsx');
}

main().catch(console.error);
