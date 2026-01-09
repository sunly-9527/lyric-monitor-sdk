/**
 * Jest 测试环境配置
 */

import '@testing-library/jest-dom';

// Mock Response 类 (如果不存在)
if (typeof (global as any).Response === 'undefined') {
  (global as any).Response = class MockResponse {
    ok: boolean;
    status: number;
    statusText: string;
    body: any;

    constructor(body?: any, init?: { status?: number; statusText?: string }) {
      this.body = body;
      this.status = init?.status ?? 200;
      this.statusText = init?.statusText ?? 'OK';
      this.ok = this.status >= 200 && this.status < 300;
    }

    json() {
      return Promise.resolve(this.body ? JSON.parse(this.body) : {});
    }

    text() {
      return Promise.resolve(this.body ?? '');
    }
  };
}

// Mock performance API
const mockPerformanceTiming = {
  navigationStart: 0,
  domainLookupStart: 10,
  domainLookupEnd: 30,
  connectStart: 30,
  connectEnd: 60,
  requestStart: 60,
  responseStart: 100,
  responseEnd: 200,
  domLoading: 200,
  domContentLoadedEventStart: 400,
  domContentLoadedEventEnd: 500,
  loadEventStart: 600,
  loadEventEnd: 700,
  fetchStart: 0,
};

// 使用 Object.defineProperty 替代直接赋值
const mockPerformance = {
  timing: mockPerformanceTiming,
  now: jest.fn(() => Date.now()),
  getEntries: jest.fn(() => []),
  getEntriesByType: jest.fn(() => []),
  getEntriesByName: jest.fn(() => []),
  mark: jest.fn(),
  measure: jest.fn(),
  clearMarks: jest.fn(),
  clearMeasures: jest.fn(),
};

Object.defineProperty(global, 'performance', {
  value: mockPerformance,
  writable: true,
  configurable: true,
});

Object.defineProperty(window, 'performance', {
  value: mockPerformance,
  writable: true,
  configurable: true,
});


// Mock PerformanceObserver
class MockPerformanceObserver {
  private callback: PerformanceObserverCallback;
  private static instances: MockPerformanceObserver[] = [];

  constructor(callback: PerformanceObserverCallback) {
    this.callback = callback;
    MockPerformanceObserver.instances.push(this);
  }

  observe(): void {
    // 模拟观察
  }

  disconnect(): void {
    const index = MockPerformanceObserver.instances.indexOf(this);
    if (index > -1) {
      MockPerformanceObserver.instances.splice(index, 1);
    }
  }

  static triggerCallback(entries: any[]): void {
    MockPerformanceObserver.instances.forEach((observer) => {
      observer.callback(
        {
          getEntries: () => entries,
          getEntriesByName: () => entries,
          getEntriesByType: () => entries,
        } as any,
        observer as any
      );
    });
  }

  static clearInstances(): void {
    MockPerformanceObserver.instances = [];
  }
}

(global as any).PerformanceObserver = MockPerformanceObserver;

// Mock navigator.sendBeacon
Object.defineProperty(navigator, 'sendBeacon', {
  value: jest.fn(() => true),
  writable: true,
});

// Mock MutationObserver
class MockMutationObserver {
  private callback: MutationCallback;

  constructor(callback: MutationCallback) {
    this.callback = callback;
  }

  observe(): void {
    // 模拟观察
  }

  disconnect(): void {
    // 模拟断开
  }

  takeRecords(): MutationRecord[] {
    return [];
  }
}

(global as any).MutationObserver = MockMutationObserver;

// Mock PromiseRejectionEvent (如果不存在)
if (typeof (global as any).PromiseRejectionEvent === 'undefined') {
  (global as any).PromiseRejectionEvent = class PromiseRejectionEvent extends Event {
    readonly promise: Promise<any>;
    readonly reason: any;

    constructor(type: string, eventInitDict: { promise: Promise<any>; reason?: any }) {
      super(type);
      this.promise = eventInitDict.promise;
      this.reason = eventInitDict.reason;
      // 捕获 promise 防止 unhandled rejection
      this.promise.catch(() => { });
    }
  };
}

// Mock global fetch (如果需要)
if (typeof (global as any).fetch === 'undefined') {
  (global as any).fetch = jest.fn().mockResolvedValue({ ok: true, status: 200 });
}

// Mock console.error 保存原始引用
const originalConsoleError = console.error;

// 清理函数
beforeEach(() => {
  jest.clearAllMocks();
  MockPerformanceObserver.clearInstances();
});

afterEach(() => {
  console.error = originalConsoleError;
});

export { MockPerformanceObserver };
