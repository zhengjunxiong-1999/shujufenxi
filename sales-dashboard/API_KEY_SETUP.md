# API Key 永久保存指南

## 🎯 问题描述

**问题：** 每次更换端口或清除浏览器缓存后，都需要重新配置 DeepSeek API Key

**原因：** 默认情况下，API Key 存储在浏览器的 `localStorage` 中，这个存储是按端口隔离的，且容易被清除。

---

## ✅ 解决方案：使用环境变量永久保存

### 方法 1：使用 .env.local 文件（推荐）

**步骤：**

1. **创建配置文件**
   ```bash
   # 在项目根目录创建 .env.local 文件
   cd sales-dashboard
   touch .env.local
   ```

2. **添加 API Key**
   ```env
   # .env.local 文件内容：
   NEXT_PUBLIC_DEEPSEEK_API_KEY=sk-你的实际API密钥
   ```

3. **重启服务器**
   ```bash
   # 停止当前服务器（Ctrl+C）
   # 重新启动
   npm run dev
   ```

4. **验证配置**
   - 打开浏览器控制台（F12）
   - 查看是否有：`✅ 已加载 API Key（从配置系统）`
   - AI 分析功能应该直接可用，无需重新配置

---

### 方法 2：直接修改配置文件

如果不想使用环境变量，也可以直接修改配置文件：

**步骤：**

1. **打开配置文件**
   ```bash
   # 编辑文件：lib/api-config.ts
   ```

2. **在配置文件中设置 API Key**
   ```typescript
   export const API_CONFIG = {
     deepseek: {
       // 在这里直接设置你的 API Key
       apiKey: 'sk-你的实际API密钥', // ← 替换这里
       baseURL: 'https://api.deepseek.com/v1',
       model: 'deepseek-chat',
       // ...
     },
   };
   ```

3. **重启服务器**
   ```bash
   npm run dev
   ```

---

## 🔍 获取 DeepSeek API Key

1. **访问 DeepSeek 平台**
   - 网址：https://platform.deepseek.com/api_keys

2. **注册/登录账号**
   - 如果没有账号，先注册
   - 如果已有账号，直接登录

3. **创建 API Key**
   - 点击 "创建 API Key" 按钮
   - 复制生成的 API Key（格式：sk-xxxxxxxx）

4. **保存 API Key**
   - 按照上面的方法 1 或方法 2 保存

---

## 🛡️ 安全注意事项

### ✅ 安全做法

1. **不要提交到 Git**
   - `.env.local` 已在 `.gitignore` 中排除
   - 确保不会意外提交 API Key

2. **使用环境变量**
   - 生产环境在部署平台配置（Vercel、Docker 等）
   - 不要在代码中硬编码

3. **定期更换**
   - 建议定期更换 API Key
   - 如果怀疑泄露，立即重新生成

### ⚠️ 禁止做法

1. **不要分享 API Key**
   - API Key 相当于密码，不要告诉他人
   - 不要在公开场合展示

2. **不要提交到公开仓库**
   - 即使是私有仓库也要谨慎
   - 使用环境变量而非配置文件

3. **不要在前端代码中暴露**
   - 虽然 `NEXT_PUBLIC_*` 环境变量会在前端暴露
   - 但这是唯一的选择，因为需要在前端调用 API
   - 可以在 DeepSeek 平台设置额度限制

---

## 🚀 部署到生产环境

### Vercel 部署

1. **在 Vercel 项目设置中添加环境变量**
   - 进入项目设置 → Environment Variables
   - 添加：`NEXT_PUBLIC_DEEPSEEK_API_KEY`
   - 值：你的 API Key

2. **重新部署**
   - Vercel 会自动使用环境变量
   - 无需修改代码

### Docker 部署

```dockerfile
# 在 docker-compose.yml 或启动命令中设置
environment:
  - NEXT_PUBLIC_DEEPSEEK_API_KEY=sk-你的API密钥
```

### 传统服务器部署

```bash
# 在启动命令前设置环境变量
export NEXT_PUBLIC_DEEPSEEK_API_KEY=sk-你的API密钥
npm start
```

---

## 📊 配置优先级

系统会按以下优先级查找 API Key：

1. **环境变量**（`.env.local` 或系统环境变量）- 最高优先级
2. **配置文件**（`lib/api-config.ts`）
3. **浏览器 localStorage** - 最低优先级

---

## 🔄 迁移现有配置

如果你之前已经在浏览器中配置了 API Key，可以快速迁移：

**方法 1：从浏览器导出**
```javascript
// 在浏览器控制台执行
const apiKey = localStorage.getItem('deepseek-api-key');
console.log('你的 API Key:', apiKey);
// 复制输出的 API Key，然后保存到 .env.local
```

**方法 2：重新配置**
- 直接在 .env.local 中填入新的 API Key
- 重启服务器即可

---

## ❓ 常见问题

### Q1: 修改 .env.local 后不生效？

**解决方法：**
```bash
# 1. 确认文件名是 .env.local（不是 .env.local.example）
# 2. 重启服务器
# 3. 清除浏览器缓存（Ctrl+Shift+R）
```

### Q2: 如何验证 API Key 是否正确？

**验证方法：**
```javascript
// 在浏览器控制台执行
console.log('API Key:', process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY);
// 或
import { getDeepSeekApiKey } from '@/lib/api-config';
console.log('API Key:', getDeepSeekApiKey());
```

### Q3: API Key 有额度限制吗？

**答案：**
- 是的，DeepSeek API 有使用额度限制
- 可以在 DeepSeek 平台查看余额和使用情况
- 建议设置预算提醒，避免超额

---

## 📞 获取帮助

如果遇到问题：

1. **查看浏览器控制台**（F12）
   - 查看是否有错误信息
   - 确认 API Key 是否加载成功

2. **检查网络连接**
   - 确保能访问 `https://api.deepseek.com`
   - 检查防火墙设置

3. **验证 API Key**
   - 确认 API Key 格式正确（sk-开头）
   - 在 DeepSeek 平台确认 Key 是否有效

---

**最后更新：** 2026-05-05
**版本：** v1.0.0
