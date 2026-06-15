'use client';

import { useState, useEffect, useRef } from 'react';
import { Send, Loader2, MessageSquare, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ClassData } from '@/types';
import { buildSystemPrompt } from '@/lib/data-context-builder';
import { getDeepSeekApiKey, hasApiKey } from '@/lib/api-config';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface AIChatProps {
  data: ClassData[];
  selectedMetrics: string[];
  filters: {
    selectedMonth: number | 'all';
    selectedPeriod: number[];
    selectedGroups: string[];
  };
  dashboardType?: 'class' | 'group' | 'multi';
}

const suggestedPrompts = [
  '帮我分析各班的获客表现',
  '哪些班级需要重点关注？',
  '对比各小组的转化率',
  '从 day1-3 的数据看有什么早期预警信号？',
];

export function AIChat({ data, selectedMetrics, filters, dashboardType }: AIChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const streamingRef = useRef('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 筛选条件变化时插入提示
  const filtersRef = useRef(JSON.stringify(filters));
  useEffect(() => {
    const current = JSON.stringify(filters);
    if (filtersRef.current !== current && messages.length > 0) {
      filtersRef.current = current;
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: '📌 筛选条件已更新，后续对话将基于最新的数据。',
        timestamp: Date.now(),
      }]);
    }
  }, [filters, messages.length]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    if (!hasApiKey()) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    const assistantId = crypto.randomUUID();

    setMessages(prev => [...prev, userMsg, {
      id: assistantId,
      role: 'assistant' as const,
      content: '',
      timestamp: Date.now(),
    }]);
    setInput('');
    setIsLoading(true);
    streamingRef.current = '';

    try {
      const apiKey = getDeepSeekApiKey();
      const systemPrompt = buildSystemPrompt(data, selectedMetrics, filters, dashboardType);

      const apiMessages = [
        { role: 'system' as const, content: systemPrompt },
        ...messages.map(m => ({
          role: m.role,
          content: m.content,
        })),
        { role: 'user' as const, content: text },
      ];

      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: apiMessages,
          temperature: 0.7,
          max_tokens: 2000,
          stream: true,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error?.message || 'API 调用失败');
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ') && line !== 'data: [DONE]') {
            try {
              const parsed = JSON.parse(line.slice(6));
              const delta = parsed.choices?.[0]?.delta?.content || '';
              if (delta) {
                streamingRef.current += delta;
                const content = streamingRef.current;
                setMessages(prev => prev.map(m =>
                  m.id === assistantId ? { ...m, content } : m
                ));
              }
            } catch { /* skip */ }
          }
        }
      }
    } catch (err: any) {
      setMessages(prev => prev.map(m =>
        m.id === assistantId
          ? { ...m, content: `❌ ${err.message || '请求失败'}` }
          : m
      ));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[420px] border rounded-lg bg-background">
      {/* 消息列表 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-center py-10 text-muted-foreground">
            <MessageSquare className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm font-medium">与 AI 对话分析数据</p>
            <p className="text-xs mt-1">可以分享分析思路、提问、探讨洞察</p>
            <div className="mt-4 flex flex-wrap gap-2 justify-center">
              {suggestedPrompts.map(p => (
                <button
                  key={p}
                  onClick={() => setInput(p)}
                  className="text-xs px-3 py-1.5 rounded-full border hover:bg-muted transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[80%] rounded-lg px-3.5 py-2 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted'
              }`}
            >
              {msg.content
                ? <span className="whitespace-pre-wrap">{msg.content}</span>
                : <Loader2 className="h-4 w-4 animate-spin inline" />
              }
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* 输入区域 */}
      <div className="border-t p-3 flex gap-2">
        <Input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          placeholder="输入分析问题..."
          disabled={isLoading}
          className="flex-1"
        />
        <Button
          onClick={sendMessage}
          disabled={isLoading || !input.trim()}
          size="default"
        >
          {isLoading
            ? <Loader2 className="h-4 w-4 animate-spin" />
            : <Send className="h-4 w-4" />
          }
        </Button>
        {messages.length > 0 && (
          <Button
            variant="ghost"
            size="default"
            onClick={() => setMessages([])}
            title="清空对话"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
