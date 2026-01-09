import type MonitorCore from '../core/Monitor'
import { MonitorPlugin } from '../core/types'

/**
 * 性能监控插件
 */

export default class PerformancePlugin implements MonitorPlugin {
  name = 'performance';
  private monitor!: MonitorCore;
  private observers: PerformanceObserver[] = [];

  install(monitor: MonitorCore): void {
    this.monitor = monitor;
    this.collectPagePerformance();
    this.collectWebVitals();
    this.collectLongTask();
  }

  private collectPagePerformance(): void {
    window.addEventListener('load', () => {
      setTimeout(() => {
        const timing = performance.timing;
        const metrics = {
          type: 'pagePerformance',
          category: 'performance',
          dns: timing.domainLookupEnd - timing.domainLookupStart,
          tcp: timing.connectEnd - timing.connectStart,
          request: timing.responseEnd - timing.requestStart,
          response: timing.responseEnd - timing.responseStart,
          dom: timing.domContentLoadedEventEnd - timing.domLoading,
          load: timing.loadEventEnd - timing.fetchStart,
          firstByte: timing.responseStart - timing.requestStart,
          domReady: timing.domContentLoadedEventEnd - timing.fetchStart
        };
        this.monitor.report(metrics);
      }, 0);
    });
  }

  private collectWebVitals(): void {
    // FCP
    const paintObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === 'first-contentful-paint') {
          this.monitor.report({
            type: 'webVitals',
            category: 'performance',
            metric: 'FCP',
            value: entry.startTime
          });
        }
      }
    });
    paintObserver.observe({ entryTypes: ['paint'] });
    this.observers.push(paintObserver);

    // LCP
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1] as any;
      this.monitor.report({
        type: 'webVitals',
        category: 'performance',
        metric: 'LCP',
        value: lastEntry.startTime
      });
    });
    lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
    this.observers.push(lcpObserver);

    // FID
    const fidObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as any) {
        this.monitor.report({
          type: 'webVitals',
          category: 'performance',
          metric: 'FID',
          value: entry.processingStart - entry.startTime
        });
      }
    });
    fidObserver.observe({ entryTypes: ['first-input'] });
    this.observers.push(fidObserver);
  }

  private collectLongTask(): void {
    if (!('PerformanceObserver' in window)) return;

    const longTaskObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.duration > 50) {
          this.monitor.report({
            type: 'longTask',
            category: 'performance',
            duration: entry.duration,
            startTime: entry.startTime
          });
        }
      }
    });
    longTaskObserver.observe({ entryTypes: ['longtask'] });
    this.observers.push(longTaskObserver);
  }

  destroy(): void {
    this.observers.forEach(observer => observer.disconnect());
    this.observers = [];
  }
}
