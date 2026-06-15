'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Activity,
  Database,
  HardDrive,
  RefreshCw,
} from 'lucide-react';

interface HealthStatus {
  status: 'healthy' | 'warning' | 'error';
  checks: {
    name: string;
    status: 'pass' | 'warn' | 'fail';
    message: string;
    details?: string;
  }[];
}

export function SystemHealth() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const runHealthCheck = async () => {
    setIsChecking(true);
    const checks: HealthStatus['checks'] = [];

    try {
      // 1. 检查 localStorage 可用性
      try {
        localStorage.setItem('health-check', 'test');
        localStorage.removeItem('health-check');
        checks.push({
          name: '本地存储',
          status: 'pass',
          message: 'localStorage 工作正常',
        });
      } catch (error) {
        checks.push({
          name: '本地存储',
          status: 'fail',
          message: 'localStorage 不可用',
          details: String(error),
        });
      }

      // 2. 检查存储空间
      const storageUsed = new Blob(Object.values(localStorage)).size;
      const storageTotal = 5 * 1024 * 1024; // 估算 5MB
      const storagePercentage = (storageUsed / storageTotal) * 100;

      if (storagePercentage > 90) {
        checks.push({
          name: '存储空间',
          status: 'fail',
          message: `存储空间不足 (${storagePercentage.toFixed(1)}%)`,
          details: `已使用 ${storageUsed} 字节`,
        });
      } else if (storagePercentage > 70) {
        checks.push({
          name: '存储空间',
          status: 'warn',
          message: `存储空间告警 (${storagePercentage.toFixed(1)}%)`,
          details: `已使用 ${storageUsed} 字节`,
        });
      } else {
        checks.push({
          name: '存储空间',
          status: 'pass',
          message: `存储空间充足 (${storagePercentage.toFixed(1)}%)`,
        });
      }

      // 3. 检查配置文件
      const config = localStorage.getItem('dashboard-config');
      if (config) {
        try {
          JSON.parse(config);
          checks.push({
            name: '配置文件',
            status: 'pass',
            message: '配置文件有效',
          });
        } catch (error) {
          checks.push({
            name: '配置文件',
            status: 'fail',
            message: '配置文件损坏',
            details: '需要重置配置',
          });
        }
      } else {
        checks.push({
          name: '配置文件',
          status: 'warn',
          message: '未找到配置文件',
          details: '首次使用或已清除',
        });
      }

      // 4. 检查错误日志
      const errorLogs = JSON.parse(localStorage.getItem('error-logs') || '[]');
      if (errorLogs.length > 10) {
        checks.push({
          name: '错误日志',
          status: 'warn',
          message: `存在 ${errorLogs.length} 条错误记录`,
          details: '建议查看并清理',
        });
      } else if (errorLogs.length > 0) {
        checks.push({
          name: '错误日志',
          status: 'pass',
          message: `存在 ${errorLogs.length} 条错误记录`,
        });
      } else {
        checks.push({
          name: '错误日志',
          status: 'pass',
          message: '无错误记录',
        });
      }

      // 5. 检查备份
      const backups = JSON.parse(localStorage.getItem('dashboard-backups') || '[]');
      if (backups.length > 0) {
        checks.push({
          name: '数据备份',
          status: 'pass',
          message: `存在 ${backups.length} 个备份`,
        });
      } else {
        checks.push({
          name: '数据备份',
          status: 'warn',
          message: '未找到备份',
          details: '建议定期备份数据',
        });
      }

      // 6. 检查浏览器兼容性
      const isChrome = /Chrome/.test(navigator.userAgent);
      const isFirefox = /Firefox/.test(navigator.userAgent);
      const isSafari = /Safari/.test(navigator.userAgent);

      if (isChrome || isFirefox || isSafari) {
        checks.push({
          name: '浏览器兼容性',
          status: 'pass',
          message: `使用 ${isChrome ? 'Chrome' : isFirefox ? 'Firefox' : 'Safari'} 浏览器`,
        });
      } else {
        checks.push({
          name: '浏览器兼容性',
          status: 'warn',
          message: '未检测到主流浏览器',
          details: navigator.userAgent,
        });
      }

      // 7. 检查内存使用（估算）
      if ((performance as any).memory) {
        const perfMemory = (performance as any).memory;
        const usedMB = (perfMemory.usedJSHeapSize / 1024 / 1024).toFixed(2);
        const totalMB = (perfMemory.jsHeapSizeLimit / 1024 / 1024).toFixed(2);
        const percentage = (parseFloat(usedMB) / parseFloat(totalMB)) * 100;

        if (percentage > 90) {
          checks.push({
            name: '内存使用',
            status: 'fail',
            message: `内存使用过高 (${usedMB}MB / ${totalMB}MB)`,
            details: '建议刷新页面释放内存',
          });
        } else if (percentage > 70) {
          checks.push({
            name: '内存使用',
            status: 'warn',
            message: `内存使用较高 (${usedMB}MB / ${totalMB}MB)`,
          });
        } else {
          checks.push({
            name: '内存使用',
            status: 'pass',
            message: `内存使用正常 (${usedMB}MB / ${totalMB}MB)`,
          });
        }
      } else {
        checks.push({
          name: '内存使用',
          status: 'warn',
          message: '无法获取内存信息',
          details: '浏览器不支持性能 API',
        });
      }

      // 计算总体状态
      const hasFail = checks.some(c => c.status === 'fail');
      const hasWarn = checks.some(c => c.status === 'warn');

      setHealth({
        status: hasFail ? 'error' : hasWarn ? 'warning' : 'healthy',
        checks,
      });
    } catch (error) {
      setHealth({
        status: 'error',
        checks: [{
          name: '健康检查',
          status: 'fail',
          message: '健康检查失败',
          details: String(error),
        }],
      });
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    runHealthCheck();
  }, []);

  const getStatusIcon = (status: 'pass' | 'warn' | 'fail') => {
    switch (status) {
      case 'pass':
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case 'warn':
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
      case 'fail':
        return <XCircle className="h-5 w-5 text-red-600" />;
    }
  };

  const getOverallStatusIcon = () => {
    switch (health?.status) {
      case 'healthy':
        return <CheckCircle2 className="h-8 w-8 text-green-600" />;
      case 'warning':
        return <AlertTriangle className="h-8 w-8 text-yellow-600" />;
      case 'error':
        return <XCircle className="h-8 w-8 text-red-600" />;
    }
  };

  const getOverallStatusText = () => {
    switch (health?.status) {
      case 'healthy':
        return '系统正常';
      case 'warning':
        return '需要注意';
      case 'error':
        return '存在问题';
    }
  };

  const getOverallStatusColor = () => {
    switch (health?.status) {
      case 'healthy':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'warning':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'error':
        return 'text-red-600 bg-red-50 border-red-200';
    }
  };

  if (!health) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">正在检查系统状态...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={getOverallStatusColor()}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-6 w-6" />
            系统健康检查
          </CardTitle>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              {getOverallStatusIcon()}
              <span className="font-semibold">{getOverallStatusText()}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={runHealthCheck}
              disabled={isChecking}
            >
              <RefreshCw className={`h-4 w-4 mr-1 ${isChecking ? 'animate-spin' : ''}`} />
              重新检查
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {health.checks.map((check, index) => (
            <div
              key={index}
              className="flex items-start gap-3 p-3 bg-background rounded-lg border"
            >
              <div className="flex-shrink-0 mt-0.5">
                {getStatusIcon(check.status)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-sm">{check.name}</p>
                  <span className="text-xs text-muted-foreground">{check.message}</span>
                </div>
                {check.details && (
                  <p className="text-xs text-muted-foreground mt-1">{check.details}</p>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* 推荐操作 */}
        {health.status !== 'healthy' && (
          <div className="mt-4 p-3 bg-background rounded-lg border">
            <p className="font-medium text-sm mb-2">推荐操作：</p>
            <ul className="text-xs text-muted-foreground space-y-1">
              {health.checks
                .filter(c => c.status !== 'pass')
                .map((check, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="text-primary">•</span>
                    <span>{check.name}：{check.details || check.message}</span>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
