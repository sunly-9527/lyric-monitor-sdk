import { MonitorPlugin } from '../core/types'
import type MonitorCore from '../core/Monitor'

/**
 * 行为监控插件
 */

export default class BehaviorPlugin implements MonitorPlugin {
  name = 'behavior';
  private monitor!: MonitorCore;

  install(monitor: MonitorCore): void {
    this.monitor = monitor;
    this.trackPageView();
    this.trackClick();
    this.trackPageChange();
  }

  private trackPageView(): void {
    this.monitor.report({
      type: 'pageView',
      category: 'behavior',
      url: location.href,
      referrer: document.referrer
    });
  }

  private trackClick(): void {
    document.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      this.monitor.report({
        type: 'click',
        category: 'behavior',
        tagName: target.tagName,
        className: target.className,
        id: target.id,
        text: target.innerText?.substring(0, 50)
      });
    }, true);
  }

  private trackPageChange(): void {
    // 监听路由变化（SPA）
    let lastUrl = location.href;
    const observer = new MutationObserver(() => {
      const currentUrl = location.href;
      if (currentUrl !== lastUrl) {
        this.monitor.report({
          type: 'pageChange',
          category: 'behavior',
          from: lastUrl,
          to: currentUrl
        });
        lastUrl = currentUrl;
      }
    });

    observer.observe(document, {
      subtree: true,
      childList: true
    });
  }
}