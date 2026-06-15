'use client';

import { useState, useEffect } from 'react';
import { Loader2, Sparkles, AlertCircle, RefreshCw, Edit3, Check, X, Info, MessageSquare } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ClassData } from '@/types';
import { buildSystemPrompt } from '@/lib/data-context-builder';
import { getDeepSeekApiKey, saveApiKeyToLocalStorage, hasApiKey, clearApiKey } from '@/lib/api-config';
import { AIChat } from '@/components/ai-chat';

interface AIAnalysisProps {
  data: ClassData[];
  selectedMetrics: string[];
  filters: {
    selectedMonth: number | 'all';
    selectedPeriod: number[];
    selectedGroups: string[];
  };
  dashboardType?: 'class' | 'group' | 'multi';
}

interface AnalysisResult {
  summary: string;
  insights: string[];
  recommendations: string[];
  timestamp?: string;
}

export function AIAnalysis({ data, selectedMetrics, filters, dashboardType }: AIAnalysisProps) {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState<string>('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [isEditing, setIsEditing] = useState(false);  // 是否在编辑模式
  const [editedContent, setEditedContent] = useState<AnalysisResult | null>(null);  // 编辑的内容
  const [showChat, setShowChat] = useState(false);

  // 从配置系统读取 API Key 和保存的分析内容
  useEffect(() => {
    // 使用新的配置系统获取 API Key
    const savedKey = getDeepSeekApiKey();
    if (savedKey) {
      setApiKey(savedKey);
      console.log('✅ 已加载 API Key（从配置系统）');
    }

    // 读取保存的编辑内容
    const savedAnalysis = localStorage.getItem('data-analysis-edited');
    if (savedAnalysis) {
      try {
        const parsed = JSON.parse(savedAnalysis);
        // 检查筛选条件是否匹配
        const filtersMatch =
          JSON.stringify(parsed.filters) === JSON.stringify(filters);

        if (filtersMatch) {
          setAnalysis(parsed);
        }
      } catch (error) {
        console.error('读取保存的分析失败:', error);
      }
    }
  }, [filters]);

  // 保存 API Key（同时保存到 localStorage 和提示永久保存）
  const saveApiKey = (key: string) => {
    setApiKey(key);
    saveApiKeyToLocalStorage(key);
    setShowApiKeyInput(false);

    // 提示用户永久保存
    console.log('✅ API Key 已保存到浏览器');
    console.log('💡 提示：为避免每次更换端口或清除缓存后丢失，建议将 API Key 保存到环境变量：');
    console.log('   1. 创建 .env.local 文件');
    console.log('   2. 添加：NEXT_PUBLIC_DEEPSEEK_API_KEY=', key);
    console.log('   3. 重启服务器');
  };

  // 调用 DeepSeek API
  const analyzeData = async (forceRefresh = false) => {
    // 使用配置系统获取 API Key
    const currentApiKey = getDeepSeekApiKey();

    if (!currentApiKey) {
      setShowApiKeyInput(true);
      return;
    }

    // 如果有缓存且不是强制刷新，直接返回
    if (!forceRefresh && analysis && !loading) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const systemPrompt = buildSystemPrompt(data, selectedMetrics, filters, dashboardType);

      const isGroup = dashboardType === 'group';

      const prompt = isGroup
        ? `请分析以下小组维度运营数据，按营期分段，口语化叙述，不要用表格：

${systemPrompt}

请按以下结构输出，用段落叙述，把数据自然嵌在句子里：
## 📊 营期基础数据
## 📏 组间差值对比
## ⚠️ 异常数据预警
## 💡 改进建议`
        : `请按照以下框架分析班级运营数据：

${systemPrompt}

请按照以下结构输出：
## 📊 数据概览
（2-3句话总结整体情况）

## 🔍 关键发现
（4-6条洞察，包含具体数据支撑）

## 💡 改进建议
（3-4条可执行建议，标注优先级 [高/中/低]）`;

      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentApiKey}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [
            {
              role: 'system',
              content: systemPrompt
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7,
          max_tokens: 1500,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'API 调用失败');
      }

      const result = await response.json();
      const content = result.choices[0].message.content;

      // 解析 AI 返回的内容
      const parsed = parseAIResponse(content);

      setAnalysis({
        ...parsed,
        timestamp: new Date().toLocaleString('zh-CN'),
      });

    } catch (err: any) {
      console.error('AI 分析失败:', err);
      setError(err.message || '分析失败，请检查 API Key');
    } finally {
      setLoading(false);
    }
  };

  // 解析 AI 返回的内容
  const parseAIResponse = (content: string): Omit<AnalysisResult, 'timestamp'> => {
    // 简单解析，提取关键信息
    const insights: string[] = [];
    const recommendations: string[] = [];

    const lines = content.split('\n').filter(line => line.trim());

    let currentSection = '';
    lines.forEach(line => {
      if (line.includes('数据概览') || line.includes('整体情况')) {
        currentSection = 'summary';
      } else if (line.includes('关键发现') || line.includes('洞察')) {
        currentSection = 'insights';
      } else if (line.includes('改进建议') || line.includes('建议')) {
        currentSection = 'recommendations';
      } else if (line.trim() && !line.startsWith('##') && !line.startsWith('#')) {
        const cleaned = line.replace(/^[-*•]\s*/, '').trim();
        if (cleaned) {
          if (currentSection === 'insights') {
            insights.push(cleaned);
          } else if (currentSection === 'recommendations') {
            recommendations.push(cleaned);
          }
        }
      }
    });

    return {
      summary: lines.find(l => l.includes('数据概览') || l.includes('整体情况'))
        ? lines.slice(lines.findIndex(l => l.includes('数据概览') || l.includes('整体情况')) + 1,
                     lines.findIndex(l => l.includes('关键发现') || l.includes('洞察')) > 0
                     ? lines.findIndex(l => l.includes('关键发现') || l.includes('洞察'))
                     : lines.length)
             .join('\n').substring(0, 200)
        : content.substring(0, 200),
      insights: insights.length > 0 ? insights : ['数据分析完成，请查看详细指标'],
      recommendations: recommendations.length > 0 ? recommendations : ['持续关注数据变化趋势'],
    };
  };

  // 手动触发分析（不再自动分析）
  const handleAnalyze = () => {
    analyzeData(true);
  };

  if (showApiKeyInput) {
    return (
      <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-primary/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-5 w-5 text-primary" />
            配置 DeepSeek API Key
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              请输入你的 DeepSeek API Key 以启用 AI 分析功能
            </p>
            <input
              type="password"
              placeholder="sk-xxxxxxxxxxxxxxxxxxxxxxxx"
              className="w-full px-3 py-2 border rounded-md"
              onChange={(e) => setApiKey(e.target.value)}
              value={apiKey}
            />
            <div className="flex gap-2">
              <Button
                onClick={() => saveApiKey(apiKey)}
                disabled={!apiKey.startsWith('sk-')}
                size="sm"
              >
                保存到浏览器
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowApiKeyInput(false)}
                size="sm"
              >
                取消
              </Button>
            </div>

            {/* 永久保存提示 */}
            <div className="mt-4 p-3 bg-background rounded-lg border border-blue-200">
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <div className="text-xs space-y-1">
                  <p className="font-medium text-blue-900">💡 永久保存 API Key（推荐）</p>
                  <p className="text-blue-700">
                    为避免更换端口或清除缓存后丢失，建议将 API Key 保存到环境变量：
                  </p>
                  <ol className="text-blue-700 list-decimal list-inside space-y-1 mt-2">
                    <li>在项目根目录创建 <code className="bg-blue-50 px-1 rounded">.env.local</code> 文件</li>
                    <li>添加内容：<code className="bg-blue-50 px-1 rounded">NEXT_PUBLIC_DEEPSEEK_API_KEY=sk-你的密钥</code></li>
                    <li>重启服务器：<code className="bg-blue-50 px-1 rounded">npm run dev</code></li>
                  </ol>
                </div>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              🔒 你的 API Key 只存储在本地，不会上传到任何服务器
              <br />
              <a
                href="https://platform.deepseek.com/api_keys"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                获取 API Key →
              </a>
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!apiKey) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-8">
          <div className="text-center space-y-4">
            <Sparkles className="h-12 w-12 text-muted-foreground mx-auto" />
            <div>
              <p className="font-medium">启用 AI 智能分析</p>
              <p className="text-sm text-muted-foreground mt-1">
                自动分析数据趋势，发现洞察和改进建议
              </p>
            </div>
            <Button onClick={() => setShowApiKeyInput(true)}>
              配置 API Key
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
    <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-primary/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            数据分析
            {loading && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            {!loading && !analysis && (
              <span className="text-xs font-normal text-muted-foreground ml-2">
                （手动触发模式）
              </span>
            )}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant={showChat ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setShowChat(!showChat)}
              title="AI 对话"
            >
              <MessageSquare className="h-4 w-4" />
              <span className="ml-1">AI 对话</span>
            </Button>
            {analysis && !isEditing && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsEditing(true);
                  setEditedContent(analysis);
                }}
                title="编辑分析结果"
              >
                <Edit3 className="h-4 w-4" />
              </Button>
            )}
            {isEditing && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (editedContent) {
                      setAnalysis(editedContent);
                      // 保存到 localStorage
                      localStorage.setItem('data-analysis-edited', JSON.stringify({
                        ...editedContent,
                        savedAt: new Date().toISOString(),
                        filters,
                      }));
                    }
                    setIsEditing(false);
                  }}
                  title="保存编辑"
                >
                  <Check className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsEditing(false);
                    setEditedContent(null);
                  }}
                  title="取消编辑"
                >
                  <X className="h-4 w-4" />
                </Button>
              </>
            )}
            {analysis && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleAnalyze}
                disabled={loading || isEditing}
                title="重新分析"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg mb-4">
            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-red-900">分析失败</p>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
          </div>
        )}

        {!loading && !analysis && !error && (
          <div className="text-center py-8">
            <Sparkles className="h-12 w-12 text-primary mx-auto mb-3" />
            <p className="font-medium mb-4">点击下方按钮开始分析数据</p>
            <Button
              onClick={handleAnalyze}
              size="lg"
              className="bg-primary hover:bg-primary/90"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              开始分析
            </Button>
            <p className="text-xs text-muted-foreground mt-4">
              💡 提示：只在需要时分析，避免浪费 API 额度
            </p>
          </div>
        )}

        {analysis && (
          <div className={`space-y-4 ${isEditing ? 'ring-2 ring-primary/50' : ''} animate-in fade-in slide-in-from-top-2 duration-500`}>
            {/* 数据概览 */}
            <div className="p-4 bg-background rounded-lg border">
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <span className="w-2 h-2 bg-primary rounded-full"></span>
                数据概览
              </h4>
              {isEditing && editedContent ? (
                <textarea
                  value={editedContent.summary}
                  onChange={(e) => setEditedContent({ ...editedContent, summary: e.target.value })}
                  className="w-full p-2 border rounded-md text-sm min-h-[60px] resize-y"
                  placeholder="数据概览..."
                />
              ) : (
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {analysis.summary}
                </p>
              )}
            </div>

            {/* 关键发现 */}
            {analysis.insights.length > 0 && (
              <div className="p-4 bg-background rounded-lg border">
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                  关键发现
                </h4>
                {isEditing && editedContent ? (
                  <div className="space-y-2">
                    {editedContent.insights.map((insight, index) => (
                      <div key={index} className="flex gap-2">
                        <span className="text-blue-500 font-bold">•</span>
                        <input
                          type="text"
                          value={insight}
                          onChange={(e) => {
                            const newInsights = [...editedContent.insights];
                            newInsights[index] = e.target.value;
                            setEditedContent({ ...editedContent, insights: newInsights });
                          }}
                          className="flex-1 p-2 border rounded-md text-sm"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {analysis.insights.map((insight, index) => (
                      <li key={index} className="text-sm flex items-start gap-2">
                        <span className="text-blue-500 font-bold">•</span>
                        <span className="text-muted-foreground">{insight}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* 改进建议 */}
            {analysis.recommendations.length > 0 && (
              <div className="p-4 bg-background rounded-lg border">
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  改进建议
                </h4>
                {isEditing && editedContent ? (
                  <div className="space-y-2">
                    {editedContent.recommendations.map((rec, index) => (
                      <div key={index} className="flex gap-2">
                        <span className="text-green-500 font-bold">✓</span>
                        <input
                          type="text"
                          value={rec}
                          onChange={(e) => {
                            const newRecommendations = [...editedContent.recommendations];
                            newRecommendations[index] = e.target.value;
                            setEditedContent({ ...editedContent, recommendations: newRecommendations });
                          }}
                          className="flex-1 p-2 border rounded-md text-sm"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {analysis.recommendations.map((rec, index) => (
                      <li key={index} className="text-sm flex items-start gap-2">
                        <span className="text-green-500 font-bold">✓</span>
                        <span className="text-muted-foreground">{rec}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <p className="text-xs text-muted-foreground text-right">
              更新时间：{analysis.timestamp}
              {isEditing && <span className="ml-2 text-blue-600">（编辑模式）</span>}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
    {showChat && (
      <div className="mt-4">
        <AIChat data={data} selectedMetrics={selectedMetrics} filters={filters} dashboardType={dashboardType} />
      </div>
    )}
    </>
  );
}
