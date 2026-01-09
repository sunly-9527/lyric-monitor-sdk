/**
 * APIPlugin API 监控插件测试
 */

import APIPlugin from '../../src/plugins/api';
import MonitorCore from '../../src/core/Monitor';

jest.mock('../../src/core/Monitor');
jest.mock('../../src/plugins', () => ({
    APIPlugin: jest.requireActual('../../src/plugins/api').default,
    ErrorPlugin: jest.fn().mockImplementation(() => ({ name: 'error', install: jest.fn() })),
    PerformancePlugin: jest.fn().mockImplementation(() => ({ name: 'performance', install: jest.fn() })),
    BehaviorPlugin: jest.fn().mockImplementation(() => ({ name: 'behavior', install: jest.fn() })),
}));

describe('APIPlugin', () => {
    let plugin: APIPlugin;
    let mockMonitor: jest.Mocked<MonitorCore>;
    let originalXHR: typeof XMLHttpRequest;
    let originalFetch: typeof fetch;

    beforeEach(() => {
        originalXHR = window.XMLHttpRequest;
        originalFetch = window.fetch;
        mockMonitor = {
            report: jest.fn(),
            getOptions: jest.fn().mockReturnValue({ url: 'https://example.com/report', appId: 'test-app' }),
        } as unknown as jest.Mocked<MonitorCore>;
        plugin = new APIPlugin();
    });

    afterEach(() => {
        plugin.destroy?.();
        window.XMLHttpRequest = originalXHR;
        window.fetch = originalFetch;
        jest.clearAllMocks();
    });

    describe('基本功能', () => {
        it('应该正确设置插件名称', () => {
            expect(plugin.name).toBe('api');
        });
    });

    describe('Fetch API 监控', () => {
        beforeEach(() => {
            plugin.install(mockMonitor);
        });

        it('应该监控成功的 fetch 请求', async () => {
            const mockResponse = new Response(JSON.stringify({ data: 'test' }), { status: 200 });
            (APIPlugin.prototype as any).originalFetch = jest.fn().mockResolvedValue(mockResponse);
            await window.fetch('https://api.example.com/data', { method: 'GET' });

            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'api',
                    category: 'api',
                    method: 'GET',
                    url: 'https://api.example.com/data',
                    status: 200,
                    success: true,
                })
            );
        });

        it('应该监控网络错误', async () => {
            const networkError = new Error('Network Error');
            (APIPlugin.prototype as any).originalFetch = jest.fn().mockRejectedValue(networkError);

            await expect(window.fetch('https://api.example.com/error')).rejects.toThrow('Network Error');

            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({ type: 'api', status: 0, success: false, error: 'Network Error' })
            );
        });
    });

    describe('destroy 方法', () => {
        it('多次调用 destroy 应该安全', () => {
            plugin.install(mockMonitor);
            plugin.destroy?.();
            plugin.destroy?.();
            expect(true).toBe(true);
        });
    });
});
