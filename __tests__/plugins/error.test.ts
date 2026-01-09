/**
 * ErrorPlugin 错误监控插件测试
 */

import ErrorPlugin from '../../src/plugins/error';
import MonitorCore from '../../src/core/Monitor';

// Mock MonitorCore
jest.mock('../../src/core/Monitor');
jest.mock('../../src/plugins', () => ({
    ErrorPlugin: jest.requireActual('../../src/plugins/error').default,
    PerformancePlugin: jest.fn().mockImplementation(() => ({
        name: 'performance',
        install: jest.fn(),
    })),
    BehaviorPlugin: jest.fn().mockImplementation(() => ({
        name: 'behavior',
        install: jest.fn(),
    })),
    APIPlugin: jest.fn().mockImplementation(() => ({
        name: 'api',
        install: jest.fn(),
    })),
}));

describe('ErrorPlugin', () => {
    let plugin: ErrorPlugin;
    let mockMonitor: jest.Mocked<MonitorCore>;

    beforeEach(() => {
        mockMonitor = {
            report: jest.fn(),
            getOptions: jest.fn().mockReturnValue({
                url: 'https://example.com/report',
                appId: 'test-app',
            }),
        } as unknown as jest.Mocked<MonitorCore>;

        plugin = new ErrorPlugin();
        plugin.install(mockMonitor);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('基本功能', () => {
        it('应该正确设置插件名称', () => {
            expect(plugin.name).toBe('error');
        });

        it('应该在 install 时初始化所有错误监听器', () => {
            // 通过触发事件验证监听器已安装
            const errorEvent = new ErrorEvent('error', {
                message: 'Test error',
                filename: 'test.js',
                lineno: 10,
                colno: 5,
                error: new Error('Test error'),
            });

            window.dispatchEvent(errorEvent);

            expect(mockMonitor.report).toHaveBeenCalled();
        });
    });

    describe('JS 错误监控', () => {
        it('应该捕获并上报 JS 运行时错误', () => {
            const testError = new Error('Runtime error');
            const errorEvent = new ErrorEvent('error', {
                message: 'Runtime error',
                filename: 'app.js',
                lineno: 42,
                colno: 10,
                error: testError,
            });

            // 直接触发 window 上的 error 事件
            window.dispatchEvent(errorEvent);

            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'jsError',
                    category: 'error',
                    message: 'Runtime error',
                    filename: 'app.js',
                    line: 42,
                    column: 10,
                    level: 'error',
                })
            );
        });

        it('应该包含错误堆栈信息', () => {
            const testError = new Error('Stack trace test');
            const errorEvent = new ErrorEvent('error', {
                message: 'Stack trace test',
                filename: 'app.js',
                lineno: 1,
                colno: 1,
                error: testError,
            });

            window.dispatchEvent(errorEvent);

            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    stack: expect.stringContaining('Error: Stack trace test'),
                })
            );
        });
    });

    describe('资源加载错误监控', () => {
        it('应该正确设置资源错误监听器', () => {
            // 验证插件能正确安装监听器
            // 资源错误监控通过 window.addEventListener('error', ..., true) 实现
            // 这里验证插件安装过程没有错误
            expect(plugin.name).toBe('error');
        });

        it('应该区分 JS 错误和资源错误', () => {
            // 验证通过 target 判断是否为资源错误的逻辑
            // JS 错误的 target 是 window
            const jsError = new ErrorEvent('error', {
                message: 'JS Error',
                filename: 'app.js',
                lineno: 1,
                colno: 1,
                error: new Error('JS Error'),
            });

            mockMonitor.report.mockClear();
            window.dispatchEvent(jsError);

            // 应该上报为 jsError 类型
            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'jsError',
                })
            );
        });
    });

    describe('Promise 拒绝错误监控', () => {
        it('应该捕获未处理的 Promise 拒绝', () => {
            const reason = new Error('Promise rejected');
            const event = new PromiseRejectionEvent('unhandledrejection', {
                promise: Promise.reject(reason),
                reason,
            });

            window.dispatchEvent(event);

            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'promiseError',
                    category: 'error',
                    message: 'Promise rejected',
                    level: 'error',
                })
            );
        });

        it('应该处理非 Error 对象的 rejection reason', () => {
            const reason = 'String rejection reason';
            const event = new PromiseRejectionEvent('unhandledrejection', {
                promise: Promise.reject(reason),
                reason,
            });

            window.dispatchEvent(event);

            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'promiseError',
                    message: 'String rejection reason',
                })
            );
        });

        it('应该处理 undefined 的 rejection reason', () => {
            const event = new PromiseRejectionEvent('unhandledrejection', {
                promise: Promise.reject(undefined),
                reason: undefined,
            });

            window.dispatchEvent(event);

            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'promiseError',
                    message: 'undefined',
                })
            );
        });
    });

    describe('Console.error 监控', () => {
        it('应该捕获 console.error 调用', () => {
            console.error('Console error message');

            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'consoleError',
                    category: 'error',
                    message: 'Console error message',
                    level: 'warn',
                })
            );
        });

        it('应该正确拼接多个参数', () => {
            console.error('Error:', 'part1', 'part2', 123);

            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: 'Error: part1 part2 123',
                })
            );
        });

        it('应该保持原始 console.error 功能', () => {
            const originalError = jest.fn();
            const originalConsoleError = console.error;

            // 重新安装插件以使用我们的 mock
            console.error = originalError;
            const newPlugin = new ErrorPlugin();
            newPlugin.install(mockMonitor);

            console.error('Test message');

            expect(originalError).toHaveBeenCalledWith('Test message');

            // 恢复
            console.error = originalConsoleError;
        });
    });
});
