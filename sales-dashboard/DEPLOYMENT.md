# 班级数据分析看板 - 部署和维护指南

## 📋 目录
- [快速开始](#快速开始)
- [部署选项](#部署选项)
- [日常维护](#日常维护)
- [故障排查](#故障排查)
- [性能优化](#性能优化)
- [安全建议](#安全建议)

---

## 🚀 快速开始

### 本地开发

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 启动生产服务器
npm start
```

### 数据准备

1. 准备 Excel 文件（.xlsx 或 .xls）
2. 必需字段：`营期`、`月份`、`小组`、`班级`
3. 可选字段：各种指标（如 `获客`、`流水`、`转化率` 等）
4. 文件大小限制：10MB

---

## 🌐 部署选项

### 选项 1: Vercel（推荐）

**优点：**
- 免费 SSL 证书
- 自动 HTTPS
- 全球 CDN
- 零配置部署
- 每月 100GB 免费带宽

**部署步骤：**

```bash
# 1. 安装 Vercel CLI
npm i -g vercel

# 2. 登录 Vercel
vercel login

# 3. 部署
vercel

# 4. 生产部署
vercel --prod
```

**环境变量（可选）：**
- `NEXT_PUBLIC_APP_NAME`: 应用名称
- `NEXT_PUBLIC_SUPPORT_EMAIL`: 技术支持邮箱

### 选项 2: Docker 部署

**Dockerfile：**

```dockerfile
FROM node:20-alpine AS base

# 安装依赖
FROM base AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

# 构建应用
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# 生产运行
FROM base AS runner
WORKDIR /app
ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

**构建和运行：**

```bash
# 构建镜像
docker build -t sales-dashboard .

# 运行容器
docker run -p 3000:3000 sales-dashboard
```

### 选项 3: 传统服务器部署

```bash
# 1. 构建应用
npm run build

# 2. 使用 PM2 运行（推荐）
npm install -g pm2
pm2 start npm --name "dashboard" -- start

# 3. 设置开机自启
pm2 startup
pm2 save

# 4. 使用 Nginx 反向代理
# /etc/nginx/sites-available/dashboard
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 🔧 日常维护

### 数据备份

**自动备份：**
- 配置自动保存在 localStorage
- 每次保存时自动创建备份
- 保留最近 5 个备份

**手动导出：**
```javascript
// 在浏览器控制台执行
const config = localStorage.getItem('dashboard-config');
console.log(config); // 复制并保存到文件
```

**数据清理：**
```javascript
// 清理旧数据释放空间
ConfigManager.cleanupOldData();
```

### 监控建议

**性能监控：**
- 使用浏览器开发工具监控内存使用
- 关注页面加载时间（目标 < 3秒）
- 监控数据解析时间（目标 < 5秒）

**错误监控：**
```javascript
// 查看错误日志
const logs = JSON.parse(localStorage.getItem('error-logs') || '[]');
console.table(logs);
```

### 更新流程

```bash
# 1. 备份当前版本
git tag -a v1.0.0 -m "Production backup"

# 2. 拉取最新代码
git pull origin main

# 3. 安装依赖
npm install

# 4. 测试构建
npm run build

# 5. 部署
npm run start
```

---

## 🔍 故障排查

### 常见问题

**1. 页面白屏/无法加载**

**可能原因：**
- JavaScript 错误
- Turbopack 编译失败
- 浏览器不兼容

**解决方案：**
```bash
# 清理构建缓存
rm -rf .next

# 重新构建
npm run build

# 清除浏览器缓存
# Chrome: Ctrl+Shift+Delete
```

**2. 文件上传失败**

**可能原因：**
- 文件格式不正确
- 文件过大（>10MB）
- 数据格式错误

**解决方案：**
- 检查文件格式（.xlsx, .xls, .csv）
- 确认必需字段存在
- 分割大文件为多个小文件

**3. 数据加载缓慢**

**可能原因：**
- 数据量过大（>10000条）
- 浏览器性能不足
- 网络问题

**解决方案：**
- 使用筛选器减少数据量
- 启用分页功能
- 升级浏览器到最新版本

**4. 图表不显示**

**可能原因：**
- 数据格式错误
- 缺少指标数据
- Recharts 库问题

**解决方案：**
```javascript
// 检查数据格式
console.log(data);

// 重置指标选择
setSelectedMetrics(['获客']);

// 刷新页面
location.reload();
```

### 调试模式

```bash
# 启用详细日志
DEBUG=* npm run dev

# 检查 TypeScript 错误
npm run lint

# 类型检查
npx tsc --noEmit
```

---

## ⚡ 性能优化

### 已实施的优化

1. **代码层面：**
   - ✅ React.memo 防止不必要渲染
   - ✅ useMemo 缓存计算结果
   - ✅ useCallback 稳定函数引用
   - ✅ 防抖减少频繁操作

2. **数据层面：**
   - ✅ 分页显示（每页50条）
   - ✅ 虚拟滚动（长列表）
   - ✅ 数据验证和清理
   - ✅ 索引优化

3. **加载层面：**
   - ✅ 懒加载组件
   - ✅ 代码分割
   - ✅ 图片优化
   - ✅ 缓存策略

### 性能指标

**目标：**
- 首次加载：< 3秒
- 交互响应：< 100ms
- 文件解析：< 5秒
- 内存使用：< 500MB

**监控工具：**
- Chrome Lighthouse
- React DevTools Profiler
- Performance API

### 优化建议

**大数据集：**
```javascript
// 限制数据量
const MAX_DATA_SIZE = 10000;
if (data.length > MAX_DATA_SIZE) {
  alert('数据量过大，请使用筛选器减少数据量');
  return;
}

// 使用 Web Worker
const worker = new Worker('data-processor.js');
worker.postMessage(data);
worker.onmessage = (e) => {
  const processed = e.data;
  // 更新 UI
};
```

---

## 🔒 安全建议

### 数据安全

1. **本地存储：**
   - 敏感数据加密存储
   - 定期清理过期数据
   - 验证输入数据

2. **API 密钥：**
   ```javascript
   // 不要在代码中硬编码 API 密钥
   // 使用环境变量
   const API_KEY = process.env.NEXT_PUBLIC_API_KEY;

   // 或让用户输入（如 DeepSeek 密钥）
   ```

3. **文件上传：**
   - 验证文件类型
   - 限制文件大小
   - 检查恶意内容

### 网络安全

1. **使用 HTTPS：**
   - 所有生产环境必须使用 HTTPS
   - 配置 SSL 证书（Let's Encrypt 免费证书）

2. **内容安全策略：**
   ```javascript
   // next.config.js
   module.exports = {
     headers: async () => [{
       source: '/:path*',
       headers: [{
         key: 'Content-Security-Policy',
         value: "default-src 'self'; script-src 'self' 'unsafe-eval';"
       }]
     }]
   }
   ```

3. **防止 XSS：**
   - 使用 React 的自动转义
   - 验证用户输入
   - 避免使用 `dangerouslySetInnerHTML`

---

## 📞 技术支持

### 获取帮助

1. **查看日志：**
   ```bash
   # 服务器日志
   pm2 logs dashboard

   # 浏览器控制台
   F12 -> Console
   ```

2. **导出诊断信息：**
   ```javascript
   // 在浏览器控制台执行
   const diagnostics = {
     userAgent: navigator.userAgent,
     localStorage: {...localStorage},
     errors: JSON.parse(localStorage.getItem('error-logs') || '[]')
   };
   console.log(JSON.stringify(diagnostics, null, 2));
   ```

3. **联系支持：**
   - Email: support@example.com
   - GitHub Issues: 创建 Issue 并附上诊断信息

### 常用命令

```bash
# 快速重启
pm2 restart dashboard

# 查看状态
pm2 status

# 查看日志
pm2 logs dashboard --lines 100

# 清理日志
pm2 flush

# 更新应用
git pull && npm install && npm run build && pm2 restart dashboard
```

---

## 📝 更新日志

### v1.0.0 (2026-05-05)
- ✅ 初始版本发布
- ✅ 数据验证和错误处理
- ✅ 性能优化
- ✅ 配置管理和备份
- ✅ 错误边界和降级处理
- ✅ 分页功能

### 计划功能
- [ ] 数据导出为 PDF
- [ ] 多语言支持
- [ ] 深色模式优化
- [ ] 移动端适配
- [ ] 实时数据更新
- [ ] 团队协作功能

---

## 📄 许可证

MIT License - 详见 LICENSE 文件

---

**最后更新：** 2026-05-05
**维护者：** 数据分析团队
**版本：** v1.0.0
