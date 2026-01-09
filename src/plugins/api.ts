import { MonitorPlugin } from '../core/types'
import type MonitorCore from '../core/Monitor'

/**
 * API监控插件
 */

export default class APIPlugin implements MonitorPlugin {
  name = 'api';
  private monitor!: MonitorCore;
  private originalXHR!: typeof XMLHttpRequest;
  private originalFetch!: typeof fetch;

  install(monitor: MonitorCore): void {
    this.monitor = monitor;
    this.interceptXHR();
    this.interceptFetch();
  }

  private interceptXHR(): void {
    this.originalXHR = window.XMLHttpRequest;
    const monitor = this.monitor;

    window.XMLHttpRequest = function() {
      const xhr = new (APIPlugin.prototype as any).originalXHR();
      const originalOpen = xhr.open;
      const originalSend = xhr.send;

      xhr.open = function(method: string, url: string) {
        (xhr as any)._method = method;
        (xhr as any)._url = url;
        (xhr as any)._startTime = Date.now();
        return originalOpen.apply(this, arguments as any);
      };

      xhr.send = function() {
        xhr.addEventListener('loadend', function() {
          const duration = Date.now() - (xhr as any)._startTime;
          const status = xhr.status;

          monitor.report({
            type: 'api',
            category: 'api',
            method: (xhr as any)._method,
            url: (xhr as any)._url,
            status,
            duration,
            success: status >= 200 && status < 400
          });
        });
        return originalSend.apply(this, arguments as any);
      };

      return xhr;
    } as any;
  }

  private interceptFetch(): void {
    this.originalFetch = window.fetch;
    const monitor = this.monitor;

    window.fetch = function(...args: any[]) {
      const [url, options = {}] = args;
      const startTime = Date.now();

      return (APIPlugin.prototype as any).originalFetch.apply(this, args)
        .then((response: Response) => {
          const duration = Date.now() - startTime;
          monitor.report({
            type: 'api',
            category: 'api',
            method: options.method || 'GET',
            url: url,
            status: response.status,
            duration,
            success: response.ok
          });
          return response;
        })
        .catch((error: Error) => {
          const duration = Date.now() - startTime;
          monitor.report({
            type: 'api',
            category: 'api',
            method: options.method || 'GET',
            url: url,
            status: 0,
            duration,
            success: false,
            error: error.message
          });
          throw error;
        });
    };
  }

  destroy(): void {
    if (this.originalXHR) {
      window.XMLHttpRequest = this.originalXHR;
    }
    if (this.originalFetch) {
      window.fetch = this.originalFetch;
    }
  }
}