import { MonitorOptions, MonitorPlugin } from './types'
import { ErrorPlugin, PerformancePlugin, BehaviorPlugin, APIPlugin } from '../plugins'

export default class MonitorCore {
  private options: Required<MonitorOptions>;
  private plugins: Map<string, MonitorPlugin>;
  private queue: any[];
  private timer: number | null;
  private isDestroyed: boolean;

  constructor(options: MonitorOptions) {
    this.options = this.normalizeOptions(options);
    this.plugins = new Map();
    this.queue = [];
    this.timer = null;
    this.isDestroyed = false;

    this.init();
  }

  private normalizeOptions(options: MonitorOptions): Required<MonitorOptions> {
    return {
      url: options.url,
      appId: options.appId,
      userId: options.userId || '',
      env: options.env || 'production',
      sampleRate: options.sampleRate ?? 1,
      enablePerformance: options.enablePerformance ?? true,
      enableError: options.enableError ?? true,
      enableBehavior: options.enableBehavior ?? true,
      enableAPI: options.enableAPI ?? true,
      maxQueueSize: options.maxQueueSize ?? 100,
      batchSize: options.batchSize ?? 10,
      batchTimeout: options.batchTimeout ?? 5000,
      beforeReport: options.beforeReport || ((data) => data),
      plugins: options.plugins || []
    };
  }

  private init(): void {
    // 注册内置插件
    if (this.options.enableError) {
      this.use(new ErrorPlugin());
    }
    if (this.options.enablePerformance) {
      this.use(new PerformancePlugin());
    }
    if (this.options.enableBehavior) {
      this.use(new BehaviorPlugin());
    }
    if (this.options.enableAPI) {
      this.use(new APIPlugin());
    }

    // 注册自定义插件
    this.options.plugins.forEach(plugin => this.use(plugin));

    // 页面卸载时上报
    this.addBeforeUnloadListener();
  }

  /**
   * 使用插件
   */
  use(plugin: MonitorPlugin): this {
    if (this.plugins.has(plugin.name)) {
      console.warn(`Plugin ${plugin.name} already installed`);
      return this;
    }

    this.plugins.set(plugin.name, plugin);
    plugin.install(this);
    return this;
  }

  /**
   * 上报数据
   */
  report(data: any): void {
    if (this.isDestroyed) return;

    // 采样控制
    if (Math.random() > this.options.sampleRate) return;

    // 数据预处理
    const processedData = this.options.beforeReport(data);
    if (processedData === false) return;

    const reportData = {
      ...processedData,
      appId: this.options.appId,
      userId: this.options.userId,
      env: this.options.env,
      url: location.href,
      userAgent: navigator.userAgent,
      timestamp: Date.now(),
      screen: `${window.screen.width}x${window.screen.height}`,
      viewport: `${window.innerWidth}x${window.innerHeight}`
    };

    this.addToQueue(reportData);
  }

  private addToQueue(data: any): void {
    this.queue.push(data);

    // 队列超过最大长度，删除最早的数据
    if (this.queue.length > this.options.maxQueueSize) {
      this.queue.shift();
    }

    // 达到批量大小立即上报
    if (this.queue.length >= this.options.batchSize) {
      this.flush();
    } else {
      this.startTimer();
    }
  }

  private startTimer(): void {
    if (this.timer) return;
    this.timer = window.setTimeout(() => {
      this.flush();
    }, this.options.batchTimeout);
  }

  /**
   * 立即上报队列中的数据
   */
  flush(): void {
    if (this.queue.length === 0) return;

    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    const data = this.queue.slice();
    this.queue = [];

    this.send(data);
  }

  private send(data: any[]): void {
    const payload = JSON.stringify(data);

    // 优先使用 sendBeacon
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon(this.options.url, blob);
    } else {
      // 降级使用 fetch
      fetch(this.options.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true
      }).catch(err => {
        console.error('Monitor report failed:', err);
      });
    }
  }

  private addBeforeUnloadListener(): void {
    window.addEventListener('beforeunload', () => {
      this.flush();
    });

    // 页面隐藏时也上报（处理移动端场景）
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.flush();
      }
    });
  }

  /**
   * 销毁实例
   */
  destroy(): void {
    if (this.isDestroyed) return;

    this.flush();
    this.plugins.forEach(plugin => {
      plugin.destroy?.();
    });
    this.plugins.clear();
    this.isDestroyed = true;
  }

  getOptions(): Required<MonitorOptions> {
    return this.options;
  }
}