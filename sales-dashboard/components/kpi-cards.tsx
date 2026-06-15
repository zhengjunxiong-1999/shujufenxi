'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Users, DollarSign, Target } from 'lucide-react';

interface KPICardsProps {
  总添加人数: number;
  总流水: number;
  总产值: number;
  平均ROI: number;
  总转化人数: number;
  平均转化率: number;
}

export function KPICards({
  总添加人数,
  总流水,
  总产值,
  平均ROI,
  总转化人数,
  平均转化率,
}: KPICardsProps) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    return `${(value * 100).toFixed(2)}%`;
  };

  const kpiData = [
    {
      title: '总添加人数',
      value: 总添加人数.toLocaleString(),
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-600/10',
    },
    {
      title: '总流水',
      value: formatCurrency(总流水),
      icon: DollarSign,
      color: 'text-green-600',
      bgColor: 'bg-green-600/10',
    },
    {
      title: '总产值',
      value: formatCurrency(总产值),
      icon: TrendingUp,
      color: 'text-purple-600',
      bgColor: 'bg-purple-600/10',
    },
    {
      title: '平均ROI',
      value: 平均ROI.toFixed(2),
      icon: Target,
      color: 'text-orange-600',
      bgColor: 'bg-orange-600/10',
    },
    {
      title: '总转化人数',
      value: 总转化人数.toLocaleString(),
      icon: Users,
      color: 'text-cyan-600',
      bgColor: 'bg-cyan-600/10',
    },
    {
      title: '平均转化率',
      value: formatPercentage(平均转化率),
      icon: Target,
      color: 'text-pink-600',
      bgColor: 'bg-pink-600/10',
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
      {kpiData.map((item, index) => {
        const Icon = item.icon;
        return (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {item.title}
              </CardTitle>
              <div className={`p-1.5 rounded-lg ${item.bgColor}`}>
                <Icon className={`h-4 w-4 ${item.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold">{item.value}</div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
