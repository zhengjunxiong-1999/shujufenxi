/**
 * API 配置文件
 *
 * 使用方法：
 * 1. 在这个文件中设置你的 API Key
 * 2. 重启开发服务器
 * 3. API Key 会永久保存，不会因为浏览器缓存清理而丢失
 */

export const API_CONFIG = {
  // ============================================
  // DeepSeek API 配置
  // ============================================
  deepseek: {
    // 在这里设置你的 API Key（sk-开头）
    // 示例：'sk-1234567890abcdef'
    apiKey: process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY || '',

    // API 端点
    baseURL: 'https://api.deepseek.com/v1',

    // 模型名称
    model: 'deepseek-chat',

    // 请求参数
    temperature: 0.7,
    maxTokens: 1500,
  },

  // 可以在这里添加其他 API 配置
  // openai: {
  //   apiKey: process.env.NEXT_PUBLIC_OPENAI_API_KEY || '',
  //   baseURL: 'https://api.openai.com/v1',
  //   model: 'gpt-4',
  // },
};

/**
 * 获取 DeepSeek API Key
 * 优先级：环境变量 > 配置文件 > localStorage
 */
export function getDeepSeekApiKey(): string {
  // 1. 检查环境变量
  if (process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY) {
    return process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY;
  }

  // 2. 检查配置文件
  if (API_CONFIG.deepseek.apiKey) {
    return API_CONFIG.deepseek.apiKey;
  }

  // 3. 检查 localStorage（浏览器端）
  if (typeof window !== 'undefined') {
    const localKey = localStorage.getItem('deepseek-api-key');
    if (localKey) {
      return localKey;
    }
  }

  return '';
}

/**
 * 保存 API Key 到 localStorage（备用）
 */
export function saveApiKeyToLocalStorage(apiKey: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('deepseek-api-key', apiKey);
    localStorage.setItem('deepseek-api-key-saved-at', new Date().toISOString());
  }
}

/**
 * 检查 API Key 是否已配置
 */
export function hasApiKey(): boolean {
  const key = getDeepSeekApiKey();
  return key.startsWith('sk-');
}

/**
 * 清除 API Key（用于测试或更换 Key）
 */
export function clearApiKey(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('deepseek-api-key');
    localStorage.removeItem('deepseek-api-key-saved-at');
  }
}
