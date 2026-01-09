/**
 * MonitorCore 核心类测试
 */

import MonitorCore from '../../src/core/Monitor';
import { MonitorOptions, MonitorPlugin } from '../../src/core/types';

// Mock 插件模块 - 返回类构造函数
jest.mock('../../src/plugins', () => {
    const createMockPlugin = (name: string) => {
        return class MockPlugin {
            name = name;
            install = jest.fn();
            destroy = jest.fn();
        };
    };

    return {
        ErrorPlugin: createMockPlugin('error'),
        PerformancePlugin: createMockPlugin('performance'),
        BehaviorPlugin: createMockPlugin('behavior'),
        APIPlugin: createMockPlugin('api'),
    };
});

describe('MonitorCore', () => {
    let monitor: MonitorCore;
    const defaultOptions: MonitorOptions = {
        url: 'https://example.com/report',
        appId: 'test-app',
        userId: 'test-user',
    };

    beforeEach(() => {
        jest.useFakeTimers();
        (navigator.sendBeacon as jest.Mock).mockClear();
    });

    afterEach(() => {
        monitor?.destroy();
        jest.useRealTimers();
    });

    describe('初始化', () => {
        it('应该使用默认配置创建实例', () => {
            monitor = new MonitorCore(defaultOptions);
            const options = monitor.getOptions();

            expect(options.url).toBe(defaultOptions.url);
            expect(options.appId).toBe(defaultOptions.appId);
            expect(options.userId).toBe('test-user');
            expect(options.env).toBe('production');
            expect(options.sampleRate).toBe(1);
            expect(options.enablePerformance).toBe(true);
            expect(options.enableError).toBe(true);
            expect(options.enableBehavior).toBe(true);
            expect(options.enableAPI).toBe(true);
            expect(options.maxQueueSize).toBe(100);
            expect(options.batchSize).toBe(10);
            expect(options.batchTimeout).toBe(5000);
        });

        it('应该使用自定义配置创建实例', () => {
            const customOptions: MonitorOptions = {
                url: 'https://custom.com/report',
                appId: 'custom-app',
                userId: 'custom-user',
                env: 'development',
                sampleRate: 0.5,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
                maxQueueSize: 50,
                batchSize: 5,
                batchTimeout: 3000,
            };

            monitor = new MonitorCore(customOptions);
            const options = monitor.getOptions();

            expect(options.env).toBe('development');
            expect(options.sampleRate).toBe(0.5);
            expect(options.enablePerformance).toBe(false);
            expect(options.maxQueueSize).toBe(50);
            expect(options.batchSize).toBe(5);
            expect(options.batchTimeout).toBe(3000);
        });

        it('应该处理 userId 为空的情况', () => {
            monitor = new MonitorCore({
                url: 'https://example.com/report',
                appId: 'test-app',
            });
            const options = monitor.getOptions();

            expect(options.userId).toBe('');
        });
    });

    describe('插件系统', () => {
        it('应该正确注册自定义插件', () => {
            const customPlugin: MonitorPlugin = {
                name: 'custom',
                install: jest.fn(),
                destroy: jest.fn(),
            };

            monitor = new MonitorCore({
                ...defaultOptions,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
            });

            monitor.use(customPlugin);

            expect(customPlugin.install).toHaveBeenCalledWith(monitor);
        });

        it('应该阻止重复注册同名插件', () => {
            const warnSpy = jest.spyOn(console, 'warn').mockImplementation();
            const customPlugin: MonitorPlugin = {
                name: 'custom',
                install: jest.fn(),
            };

            monitor = new MonitorCore({
                ...defaultOptions,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
            });

            monitor.use(customPlugin);
            monitor.use(customPlugin);

            expect(warnSpy).toHaveBeenCalledWith('Plugin custom already installed');
            expect(customPlugin.install).toHaveBeenCalledTimes(1);

            warnSpy.mockRestore();
        });

        it('使用 use 方法应该返回 this 以支持链式调用', () => {
            const plugin1: MonitorPlugin = { name: 'plugin1', install: jest.fn() };
            const plugin2: MonitorPlugin = { name: 'plugin2', install: jest.fn() };

            monitor = new MonitorCore({
                ...defaultOptions,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
            });

            const result = monitor.use(plugin1).use(plugin2);

            expect(result).toBe(monitor);
        });
    });

    describe('数据上报', () => {
        beforeEach(() => {
            monitor = new MonitorCore({
                ...defaultOptions,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
                batchSize: 3,
                batchTimeout: 5000,
            });
        });

        it('应该在达到批量大小时立即上报', () => {
            monitor.report({ type: 'test', data: 1 });
            monitor.report({ type: 'test', data: 2 });
            expect(navigator.sendBeacon).not.toHaveBeenCalled();

            monitor.report({ type: 'test', data: 3 });
            expect(navigator.sendBeacon).toHaveBeenCalledTimes(1);
        });

        it('应该在超时后上报队列数据', () => {
            monitor.report({ type: 'test', data: 1 });
            monitor.report({ type: 'test', data: 2 });

            expect(navigator.sendBeacon).not.toHaveBeenCalled();

            jest.advanceTimersByTime(5000);

            expect(navigator.sendBeacon).toHaveBeenCalledTimes(1);
        });

        it('应该在队列超过最大长度时删除最早的数据', () => {
            const smallQueueMonitor = new MonitorCore({
                ...defaultOptions,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
                maxQueueSize: 3,
                batchSize: 10, // 设置较大的 batchSize 防止自动上报
            });

            // 添加4条数据，队列最大只保留3条
            for (let i = 1; i <= 4; i++) {
                smallQueueMonitor.report({ type: 'test', index: i });
            }

            // 手动 flush 查看最终数据
            smallQueueMonitor.flush();

            const call = (navigator.sendBeacon as jest.Mock).mock.calls[0];
            const blob = call[1] as Blob;

            // 解析 blob 内容
            const reader = new FileReader();
            return new Promise<void>((resolve) => {
                reader.onload = () => {
                    const data = JSON.parse(reader.result as string);
                    // 第一条数据应该被删除
                    expect(data[0].index).toBe(2);
                    expect(data[1].index).toBe(3);
                    expect(data[2].index).toBe(4);
                    expect(data.length).toBe(3);
                    smallQueueMonitor.destroy();
                    resolve();
                };
                reader.readAsText(blob);
            });
        });

        it('应该正确添加公共字段到上报数据', () => {
            const mockDate = 1704067200000;
            jest.setSystemTime(mockDate);

            monitor.report({ type: 'test', customField: 'value' });
            monitor.flush();

            const call = (navigator.sendBeacon as jest.Mock).mock.calls[0];
            const blob = call[1] as Blob;

            const reader = new FileReader();
            return new Promise<void>((resolve) => {
                reader.onload = () => {
                    const data = JSON.parse(reader.result as string);
                    expect(data[0].appId).toBe('test-app');
                    expect(data[0].userId).toBe('test-user');
                    expect(data[0].env).toBe('production');
                    expect(data[0].timestamp).toBe(mockDate);
                    expect(data[0].customField).toBe('value');
                    resolve();
                };
                reader.readAsText(blob);
            });
        });
    });

    describe('采样控制', () => {
        it('应该根据采样率过滤数据', () => {
            const sampledMonitor = new MonitorCore({
                ...defaultOptions,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
                sampleRate: 0, // 完全不采样
            });

            sampledMonitor.report({ type: 'test' });
            sampledMonitor.flush();

            expect(navigator.sendBeacon).not.toHaveBeenCalled();
            sampledMonitor.destroy();
        });

        it('采样率为1时应该上报所有数据', () => {
            monitor = new MonitorCore({
                ...defaultOptions,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
                sampleRate: 1,
            });

            monitor.report({ type: 'test' });
            monitor.flush();

            expect(navigator.sendBeacon).toHaveBeenCalledTimes(1);
        });
    });

    describe('beforeReport 钩子', () => {
        it('应该在上报前调用 beforeReport 处理数据', () => {
            const beforeReport = jest.fn((data) => ({
                ...data,
                processed: true,
            }));

            monitor = new MonitorCore({
                ...defaultOptions,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
                beforeReport,
            });

            monitor.report({ type: 'test' });
            monitor.flush();

            expect(beforeReport).toHaveBeenCalled();

            const call = (navigator.sendBeacon as jest.Mock).mock.calls[0];
            const blob = call[1] as Blob;

            const reader = new FileReader();
            return new Promise<void>((resolve) => {
                reader.onload = () => {
                    const data = JSON.parse(reader.result as string);
                    expect(data[0].processed).toBe(true);
                    resolve();
                };
                reader.readAsText(blob);
            });
        });

        it('beforeReport 返回 false 时应该阻止上报', () => {
            const beforeReport = jest.fn(() => false);

            monitor = new MonitorCore({
                ...defaultOptions,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
                beforeReport,
            });

            monitor.report({ type: 'test' });
            monitor.flush();

            expect(beforeReport).toHaveBeenCalled();
            expect(navigator.sendBeacon).not.toHaveBeenCalled();
        });
    });

    describe('flush 方法', () => {
        it('队列为空时不应该调用 sendBeacon', () => {
            monitor = new MonitorCore({
                ...defaultOptions,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
            });

            monitor.flush();

            expect(navigator.sendBeacon).not.toHaveBeenCalled();
        });

        it('flush 后应该清空队列', () => {
            monitor = new MonitorCore({
                ...defaultOptions,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
            });

            monitor.report({ type: 'test' });
            monitor.flush();
            monitor.flush();

            expect(navigator.sendBeacon).toHaveBeenCalledTimes(1);
        });

        it('flush 应该清除定时器', () => {
            monitor = new MonitorCore({
                ...defaultOptions,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
                batchTimeout: 5000,
            });

            monitor.report({ type: 'test' });
            monitor.flush();

            // 再等待超时时间，应该不再触发上报
            jest.advanceTimersByTime(5000);

            expect(navigator.sendBeacon).toHaveBeenCalledTimes(1);
        });
    });

    describe('destroy 方法', () => {
        it('销毁后应该阻止新的上报', () => {
            monitor = new MonitorCore({
                ...defaultOptions,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
            });

            monitor.report({ type: 'before-destroy' });
            monitor.destroy();
            monitor.report({ type: 'after-destroy' });

            // 只上报销毁前的数据
            expect(navigator.sendBeacon).toHaveBeenCalledTimes(1);
        });

        it('多次调用 destroy 应该安全', () => {
            monitor = new MonitorCore({
                ...defaultOptions,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
            });

            monitor.destroy();
            monitor.destroy();
            monitor.destroy();

            // 不应该抛出异常
            expect(true).toBe(true);
        });
    });

    describe('sendBeacon 降级', () => {
        it('sendBeacon 不可用时应该使用 fetch', async () => {
            const originalSendBeacon = navigator.sendBeacon;
            Object.defineProperty(navigator, 'sendBeacon', {
                value: undefined,
                writable: true,
            });

            const mockFetch = jest.fn().mockResolvedValue(new Response());
            (global as any).fetch = mockFetch;

            monitor = new MonitorCore({
                ...defaultOptions,
                enablePerformance: false,
                enableError: false,
                enableBehavior: false,
                enableAPI: false,
            });

            monitor.report({ type: 'test' });
            monitor.flush();

            expect(mockFetch).toHaveBeenCalledWith(
                'https://example.com/report',
                expect.objectContaining({
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    keepalive: true,
                })
            );

            Object.defineProperty(navigator, 'sendBeacon', {
                value: originalSendBeacon,
                writable: true,
            });
        });
    });
});
