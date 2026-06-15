'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Copy, Activity } from 'lucide-react';
import { ClassData } from '@/types';
import { exportToExcel } from '@/lib/excel-parser';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { SystemHealth } from '@/components/system-health';

interface ExportActionsProps {
  data: ClassData[];
  chartRef: React.RefObject<HTMLDivElement | null>;
}

export function ExportActions({ data, chartRef }: ExportActionsProps) {
  const handleExportExcel = () => {
    if (data.length === 0) {
      alert('暂无数据可导出');
      return;
    }
    const filename = `班级数据_${new Date().toISOString().split('T')[0]}.xlsx`;
    exportToExcel(data, filename);
  };

  const handleCopyAsImage = async () => {
    if (!chartRef.current) {
      alert('无法找到要复制的内容');
      return;
    }

    try {
      // 使用 html2canvas 截图
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(chartRef.current, {
        backgroundColor: '#ffffff',
        scale: 2,
      });

      canvas.toBlob(async (blob) => {
        if (blob) {
          try {
            await navigator.clipboard.write([
              new ClipboardItem({ 'image/png': blob }),
            ]);
            alert('图表已复制到剪贴板！');
          } catch (err) {
            console.error('复制失败:', err);
            alert('复制失败，请重试');
          }
        }
      });
    } catch (error) {
      console.error('截图失败:', error);
      alert('复制失败，请重试');
    }
  };

  return (
    <div className="flex gap-2">
      <Button onClick={handleExportExcel} variant="outline" size="sm">
        <Download className="h-4 w-4 mr-2" />
        导出Excel
      </Button>
      <Button onClick={handleCopyAsImage} variant="outline" size="sm">
        <Copy className="h-4 w-4 mr-2" />
        复制图表
      </Button>

      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <Activity className="h-4 w-4 mr-2" />
            系统状态
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>系统健康检查</DialogTitle>
            <DialogDescription>
              查看系统运行状态和性能指标
            </DialogDescription>
          </DialogHeader>
          <SystemHealth />
        </DialogContent>
      </Dialog>
    </div>
  );
}
