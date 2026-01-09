/**
 * Lyric Monitor SDK
 * 前端监控 SDK 主入口
 */

import MonitorCore from './core/Monitor';
import { MonitorOptions, MonitorPlugin } from './core/types';
import { ErrorPlugin, PerformancePlugin, BehaviorPlugin, APIPlugin } from './plugins';

// 导出核心类
export { MonitorCore };

// 导出类型
export type { MonitorOptions, MonitorPlugin };

// 导出内置插件
export { ErrorPlugin, PerformancePlugin, BehaviorPlugin, APIPlugin };

// 默认导出
export default MonitorCore;
