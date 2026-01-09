# Lyric Monitor SDK

前端监控 SDK，用于收集和上报前端应用的错误、性能、用户行为和 API 请求数据。

## 📦 安装

```bash
npm install lyric-monitor-sdk
# 或
yarn add lyric-monitor-sdk
# 或
pnpm add lyric-monitor-sdk
```

## 🚀 快速开始

### 基础用法

```typescript
import MonitorCore from 'lyric-monitor-sdk';

// 创建监控实例
const monitor = new MonitorCore({
  url: 'https://your-server.com/api/report',  // 上报地址
  appId: 'your-app-id',                        // 应用 ID
  userId: 'user-123',                          // 用户 ID（可选）
});

// SDK 会自动开始监控以下内容：
// - JavaScript 错误
// - 资源加载错误
// - Promise 拒绝错误
// - 页面性能指标
// - Web Vitals (FCP, LCP, FID)
// - 用户点击行为
// - 页面访问
// - API 请求
```

### 完整配置示例

```typescript
import MonitorCore from 'lyric-monitor-sdk';

const monitor = new MonitorCore({
  // 必填配置
  url: 'https://your-server.com/api/report',
  appId: 'your-app-id',
  
  // 可选配置
  userId: 'user-123',                    // 用户标识
  env: 'production',                     // 环境：'production' | 'development' | 'test'
  sampleRate: 1,                         // 采样率：0-1，默认 1（全量上报）
  
  // 功能开关
  enableError: true,                     // 开启错误监控（默认 true）
  enablePerformance: true,               // 开启性能监控（默认 true）
  enableBehavior: true,                  // 开启行为监控（默认 true）
  enableAPI: true,                       // 开启 API 监控（默认 true）
  
  // 上报配置
  maxQueueSize: 100,                     // 队列最大长度（默认 100）
  batchSize: 10,                         // 批量上报大小（默认 10）
  batchTimeout: 5000,                    // 批量上报超时时间（默认 5000ms）
  
  // 数据预处理钩子
  beforeReport: (data) => {
    // 可以在这里对数据进行处理
    // 返回 false 可以阻止上报
    console.log('即将上报:', data);
    return data;
  }
});
```

### 在不同框架中使用

#### React

```typescript
// src/monitor.ts
import MonitorCore from 'lyric-monitor-sdk';

export const monitor = new MonitorCore({
  url: process.env.REACT_APP_MONITOR_URL!,
  appId: 'my-react-app',
  env: process.env.NODE_ENV as any,
});

// src/index.tsx
import './monitor';  // 在应用入口尽早引入
import React from 'react';
import ReactDOM from 'react-dom';
import App from './App';

ReactDOM.render(<App />, document.getElementById('root'));
```

#### Vue

```typescript
// src/plugins/monitor.ts
import MonitorCore from 'lyric-monitor-sdk';

export const monitor = new MonitorCore({
  url: import.meta.env.VITE_MONITOR_URL,
  appId: 'my-vue-app',
  env: import.meta.env.MODE as any,
});

// main.ts
import './plugins/monitor';  // 在应用入口尽早引入
import { createApp } from 'vue';
import App from './App.vue';

createApp(App).mount('#app');
```

#### 原生 HTML

```html
<script src="https://unpkg.com/lyric-monitor-sdk/dist/monitor.min.js"></script>
<script>
  const monitor = new MonitorCore({
    url: 'https://your-server.com/api/report',
    appId: 'my-web-app'
  });
</script>
```

## 📊 监控数据类型

### 错误监控 (ErrorPlugin)

| 类型 | 说明 |
|------|------|
| `jsError` | JavaScript 运行时错误 |
| `resourceError` | 资源加载错误（图片、脚本、样式等） |
| `promiseError` | 未处理的 Promise 拒绝 |
| `consoleError` | console.error 调用 |

### 性能监控 (PerformancePlugin)

| 类型 | 说明 |
|------|------|
| `pagePerformance` | 页面加载性能（DNS、TCP、首字节等） |
| `webVitals` | Web Vitals 指标（FCP、LCP、FID） |
| `longTask` | 长任务监控（>50ms） |

### 行为监控 (BehaviorPlugin)

| 类型 | 说明 |
|------|------|
| `pageView` | 页面访问 |
| `click` | 用户点击 |
| `pageChange` | 页面路由变化（SPA） |

### API 监控 (APIPlugin)

| 类型 | 说明 |
|------|------|
| `api` | XMLHttpRequest 和 Fetch 请求 |

## 🔧 高级用法

### 手动上报数据

```typescript
// 手动上报自定义数据
monitor.report({
  type: 'custom',
  category: 'business',
  action: 'button-click',
  label: 'submit-form',
  value: 1
});
```

### 强制立即上报

```typescript
// 立即上报队列中的所有数据
monitor.flush();
```

### 自定义插件

```typescript
import { MonitorPlugin, MonitorCore } from 'lyric-monitor-sdk';

// 创建自定义插件
class CustomPlugin implements MonitorPlugin {
  name = 'custom';
  private monitor!: MonitorCore;
  
  install(monitor: MonitorCore): void {
    this.monitor = monitor;
    
    // 在这里添加你的监控逻辑
    window.addEventListener('my-custom-event', (e) => {
      this.monitor.report({
        type: 'customEvent',
        category: 'custom',
        data: (e as CustomEvent).detail
      });
    });
  }
  
  destroy(): void {
    // 清理逻辑
  }
}

// 使用自定义插件
const monitor = new MonitorCore({
  url: 'https://your-server.com/api/report',
  appId: 'my-app',
  plugins: [new CustomPlugin()]
});

// 或者通过 use 方法添加
monitor.use(new CustomPlugin());
```

### 数据过滤

```typescript
const monitor = new MonitorCore({
  url: 'https://your-server.com/api/report',
  appId: 'my-app',
  beforeReport: (data) => {
    // 过滤掉某些 URL
    if (data.url && data.url.includes('/health')) {
      return false;  // 返回 false 阻止上报
    }
    
    // 添加额外信息
    return {
      ...data,
      customField: 'value'
    };
  }
});
```

### 采样控制

```typescript
// 只上报 10% 的数据
const monitor = new MonitorCore({
  url: 'https://your-server.com/api/report',
  appId: 'my-app',
  sampleRate: 0.1
});
```

### 销毁实例

```typescript
// 在 SPA 应用卸载时销毁监控
monitor.destroy();
```

## 📤 上报数据格式

所有上报的数据都会包含以下公共字段：

```typescript
interface ReportData {
  appId: string;          // 应用 ID
  userId: string;         // 用户 ID
  env: string;            // 环境
  url: string;            // 当前页面 URL
  userAgent: string;      // 用户代理
  timestamp: number;      // 时间戳
  screen: string;         // 屏幕分辨率
  viewport: string;       // 视口大小
  
  // 以下为业务数据
  type: string;           // 数据类型
  category: string;       // 数据类别
  // ... 其他业务字段
}
```

## 🛠️ 开发

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建
npm run build

# 运行测试
npm test

# 代码检查
npm run lint

# 代码格式化
npm run format
```

## 📁 项目结构

```
lyric-monitor-sdk/
├── src/
│   ├── core/
│   │   ├── Monitor.ts           # 核心类
│   │   └── types.ts             # 类型定义
│   ├── plugins/
│   │   ├── error.ts             # 错误监控插件
│   │   ├── performance.ts       # 性能监控插件
│   │   ├── behavior.ts          # 行为监控插件
│   │   ├── api.ts               # API监控插件
│   │   └── index.ts
│   ├── utils/
│   │   ├── report.ts            # 上报工具
│   │   ├── storage.ts           # 本地存储
│   │   └── helpers.ts           # 辅助函数
│   └── index.ts                 # 入口文件
├── __tests__/                   # 测试文件
├── dist/                        # 构建输出
├── rollup.config.js
├── tsconfig.json
├── jest.config.js
└── package.json
```

## 📄 License

MIT
