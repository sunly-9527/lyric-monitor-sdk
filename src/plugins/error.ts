import type MonitorCore from '../core/Monitor'
import { MonitorPlugin } from '../core/types'

/**
 * 错误监控插件
 */

export default class ErrorPlugin implements MonitorPlugin {
  name = 'error';
  private monitor!: MonitorCore;

  install(monitor: MonitorCore): void {
    this.monitor = monitor;
    this.handleJSError();
    this.handleResourceError();
    this.handlePromiseError();
    this.handleConsoleError();
  }

  private handleJSError(): void {
    window.addEventListener('error', (event) => {
      if (event.target !== window) return;

      this.monitor.report({
        type: 'jsError',
        category: 'error',
        message: event.message,
        filename: event.filename,
        line: event.lineno,
        column: event.colno,
        stack: event.error?.stack,
        level: 'error'
      });
    }, true);
  }

  private handleResourceError(): void {
    window.addEventListener('error', (event) => {
      const target = event.target as any;
      if (target === window) return;

      this.monitor.report({
        type: 'resourceError',
        category: 'error',
        tagName: target.tagName,
        src: target.src || target.href,
        level: 'error'
      });
    }, true);
  }

  private handlePromiseError(): void {
    window.addEventListener('unhandledrejection', (event) => {
      this.monitor.report({
        type: 'promiseError',
        category: 'error',
        message: event.reason?.message || String(event.reason),
        stack: event.reason?.stack,
        level: 'error'
      });
    });
  }

  private handleConsoleError(): void {
    const originalError = console.error;
    console.error = (...args: any[]) => {
      this.monitor.report({
        type: 'consoleError',
        category: 'error',
        message: args.join(' '),
        level: 'warn'
      });
      originalError.apply(console, args);
    };
  }
}