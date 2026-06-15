'use client';

import { useState } from 'react';
import { BarChart3, Users, LayoutGrid, ChevronRight, Home, ChevronLeft, GitCompareArrows, UserCheck, LogOut, Database } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DatasetSummary } from '@/types';

export type PageType = 'class' | 'group' | 'multi' | 'channel' | 'monitor';

interface SidebarProps {
  currentPage: PageType;
  onPageChange: (page: PageType) => void;
  username?: string;
  datasets?: DatasetSummary[];
  currentDatasetId?: number | null;
  onDatasetChange?: (id: number) => void;
  onLogout?: () => void;
}

export function FixedSidebar({
  currentPage,
  onPageChange,
  username,
  datasets = [],
  currentDatasetId,
  onDatasetChange,
  onLogout,
}: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);

  const menuItems = [
    {
      id: 'class' as PageType,
      label: '班级数据分析',
      icon: BarChart3,
      description: 'Class Dimension',
    },
    {
      id: 'group' as PageType,
      label: '小组数据分析',
      icon: Users,
      description: 'Group Dimension',
    },
    {
      id: 'multi' as PageType,
      label: '数据多维看板',
      icon: LayoutGrid,
      description: 'Multi-Dimension',
    },
    {
      id: 'channel' as PageType,
      label: '渠道对比看板',
      icon: GitCompareArrows,
      description: 'Channel Compare',
    },
    {
      id: 'monitor' as PageType,
      label: '班长对比渠道均值',
      icon: UserCheck,
      description: 'Monitor vs Channel',
    },
  ];

  return (
    <>
      {/* 触发区域（左侧边缘） */}
      {!isOpen && (
        <div
          className="fixed left-0 top-0 h-full w-2 hover:w-4 bg-gradient-to-r from-primary/20 to-primary/5 hover:from-primary/40 hover:to-primary/10 transition-all duration-300 cursor-pointer z-40"
          onMouseEnter={() => setIsOpen(true)}
        >
          <div className="absolute top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 animate-pulse">
            <ChevronRight className="h-12 w-12 text-primary/70 hover:text-primary transition-colors drop-shadow-lg" />
          </div>
        </div>
      )}

      {/* 动态侧边栏 */}
      <div
        className={cn(
          'fixed left-0 top-0 h-full bg-card/95 backdrop-blur-sm border-r shadow-2xl transition-transform duration-300 ease-in-out z-50 flex flex-col',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        style={{ width: '280px' }}
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
      >
        {/* Logo / 标题区域 */}
        <div className="p-6 border-b bg-primary">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-foreground/20 rounded-lg">
              <Home className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-primary-foreground">数据分析看板</h1>
              <p className="text-xs text-primary-foreground/70">Data Dashboard</p>
            </div>
          </div>
        </div>

        {/* 导航菜单 */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  onPageChange(item.id);
                  setIsOpen(false);
                }}
                className={cn(
                  'w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200',
                  'hover:bg-accent hover:shadow-md',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-lg'
                    : 'bg-background'
                )}
              >
                <Icon className="h-5 w-5 flex-shrink-0" />
                <div className="flex-1 text-left">
                  <div className="font-medium text-sm">{item.label}</div>
                  <div className={cn(
                    'text-xs',
                    isActive ? 'text-primary-foreground/70' : 'text-muted-foreground'
                  )}>
                    {item.description}
                  </div>
                </div>
                {isActive && (
                  <ChevronRight className="h-4 w-4 flex-shrink-0" />
                )}
              </button>
            );
          })}

          {/* 数据集列表 */}
          {datasets.length > 0 && (
            <div className="mt-4 pt-4 border-t">
              <div className="flex items-center gap-2 px-2 mb-2">
                <Database className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground">数据集</span>
              </div>
              <div className="space-y-1">
                {datasets.map((ds) => (
                  <button
                    key={ds.id}
                    onClick={() => onDatasetChange?.(ds.id)}
                    className={cn(
                      'w-full text-left px-3 py-2 rounded-md text-xs transition-colors',
                      currentDatasetId === ds.id
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'hover:bg-accent text-muted-foreground'
                    )}
                  >
                    <div className="truncate">{ds.name}</div>
                    <div className="text-[10px] opacity-60 mt-0.5">
                      {ds.type === 'class' ? '班级' : '小组'} · {ds.row_count}条
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </nav>

        {/* 底部用户信息 */}
        <div className="p-4 border-t bg-muted/30 space-y-2">
          {username && (
            <div className="flex items-center justify-between px-2">
              <span className="text-sm text-foreground font-medium truncate">{username}</span>
              <button
                onClick={onLogout}
                className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                title="退出登录"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
          <div className="text-xs text-muted-foreground text-center">
            <p>数据分析看板 v2.0.0</p>
          </div>
        </div>

        {/* 关闭提示 */}
        <div className="absolute right-2 top-1/2 -translate-y-1/2">
          <ChevronLeft className="h-5 w-5 text-muted-foreground/50" />
        </div>
      </div>
    </>
  );
}
