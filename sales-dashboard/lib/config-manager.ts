export interface AppConfig {
  version: string;
  createdAt: string;
  updatedAt: string;
  data: {
    selectedPeriod: number | 'all';
    selectedMonth: number | 'all';
    selectedGroups: string[];
    selectedMetrics: string[];
    showChart: boolean;
  };
}

const CONFIG_KEY = 'dashboard-config';
const BACKUP_KEY = 'dashboard-backups';
const MAX_BACKUPS = 5;

export class ConfigManager {
  /**
   * 保存当前配置
   */
  static saveConfig(config: AppConfig['data']): void {
    try {
      const now = new Date().toISOString();

      // 创建或更新配置
      const fullConfig: AppConfig = {
        version: '1.0.0',
        createdAt: this.loadConfig()?.createdAt || now,
        updatedAt: now,
        data: config,
      };

      localStorage.setItem(CONFIG_KEY, JSON.stringify(fullConfig));

      // 同时创建备份
      this.createBackup(fullConfig);
    } catch (error) {
      console.error('保存配置失败:', error);
    }
  }

  /**
   * 加载配置
   */
  static loadConfig(): AppConfig | null {
    try {
      const saved = localStorage.getItem(CONFIG_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (error) {
      console.error('加载配置失败:', error);
    }
    return null;
  }

  /**
   * 创建备份
   */
  static createBackup(config: AppConfig): void {
    try {
      const backups = this.listBackups();
      const backup = {
        ...config,
        backupId: Date.now(),
      };

      backups.push(backup);

      // 只保留最近的几个备份
      if (backups.length > MAX_BACKUPS) {
        backups.shift();
      }

      localStorage.setItem(BACKUP_KEY, JSON.stringify(backups));
    } catch (error) {
      console.error('创建备份失败:', error);
    }
  }

  /**
   * 列出所有备份
   */
  static listBackups(): AppConfig[] {
    try {
      const saved = localStorage.getItem(BACKUP_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (error) {
      console.error('加载备份列表失败:', error);
    }
    return [];
  }

  /**
   * 恢复备份
   */
  static restoreBackup(backupId: number): boolean {
    try {
      const backups = this.listBackups();
      const backup = backups.find((b: any) => b.backupId === backupId);

      if (backup) {
        localStorage.setItem(CONFIG_KEY, JSON.stringify(backup));
        return true;
      }
    } catch (error) {
      console.error('恢复备份失败:', error);
    }
    return false;
  }

  /**
   * 清除所有配置
   */
  static clearConfig(): void {
    try {
      localStorage.removeItem(CONFIG_KEY);
      console.log('配置已清除');
    } catch (error) {
      console.error('清除配置失败:', error);
    }
  }

  /**
   * 导出配置（用于跨设备同步）
   */
  static exportConfig(): string {
    const config = this.loadConfig();
    if (!config) {
      throw new Error('没有可导出的配置');
    }

    return JSON.stringify(config, null, 2);
  }

  /**
   * 导入配置
   */
  static importConfig(configJson: string): boolean {
    try {
      const config = JSON.parse(configJson);

      // 验证配置格式
      if (!config.version || !config.data) {
        throw new Error('配置格式无效');
      }

      localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
      return true;
    } catch (error) {
      console.error('导入配置失败:', error);
      return false;
    }
  }

  /**
   * 获取存储使用情况
   */
  static getStorageInfo(): { used: number; total: number; percentage: number } {
    try {
      let used = 0;
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          used += localStorage[key].length + key.length;
        }
      }

      // 估算 localStorage 限制（通常 5-10MB）
      const total = 5 * 1024 * 1024; // 5MB
      const percentage = (used / total) * 100;

      return { used, total, percentage };
    } catch (error) {
      return { used: 0, total: 0, percentage: 0 };
    }
  }

  /**
   * 清理旧数据（释放存储空间）
   */
  static cleanupOldData(): void {
    try {
      // 清理错误日志（保留最近 5 条）
      const errorLogs = JSON.parse(localStorage.getItem('error-logs') || '[]');
      if (errorLogs.length > 5) {
        localStorage.setItem('error-logs', JSON.stringify(errorLogs.slice(-5)));
      }

      // 清理旧备份（保留最近 3 个）
      const backups = this.listBackups();
      if (backups.length > 3) {
        localStorage.setItem(BACKUP_KEY, JSON.stringify(backups.slice(-3)));
      }

      console.log('数据清理完成');
    } catch (error) {
      console.error('清理数据失败:', error);
    }
  }
}
