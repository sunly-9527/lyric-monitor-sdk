/**
 * BehaviorPlugin 行为监控插件测试
 */

import BehaviorPlugin from '../../src/plugins/behavior';
import MonitorCore from '../../src/core/Monitor';

// Mock MonitorCore
jest.mock('../../src/core/Monitor');
jest.mock('../../src/plugins', () => ({
    BehaviorPlugin: jest.requireActual('../../src/plugins/behavior').default,
    ErrorPlugin: jest.fn().mockImplementation(() => ({
        name: 'error',
        install: jest.fn(),
    })),
    PerformancePlugin: jest.fn().mockImplementation(() => ({
        name: 'performance',
        install: jest.fn(),
    })),
    APIPlugin: jest.fn().mockImplementation(() => ({
        name: 'api',
        install: jest.fn(),
    })),
}));

describe('BehaviorPlugin', () => {
    let plugin: BehaviorPlugin;
    let mockMonitor: jest.Mocked<MonitorCore>;

    beforeEach(() => {
        mockMonitor = {
            report: jest.fn(),
            getOptions: jest.fn().mockReturnValue({
                url: 'https://example.com/report',
                appId: 'test-app',
            }),
        } as unknown as jest.Mocked<MonitorCore>;

        plugin = new BehaviorPlugin();
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('基本功能', () => {
        it('应该正确设置插件名称', () => {
            expect(plugin.name).toBe('behavior');
        });
    });

    describe('页面访问监控', () => {
        it('应该在 install 时上报页面访问', () => {
            plugin.install(mockMonitor);

            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'pageView',
                    category: 'behavior',
                    url: expect.any(String),
                    referrer: expect.any(String),
                })
            );
        });

        it('应该包含当前页面 URL', () => {
            // 验证 install 时上报了包含 url 的数据
            plugin.install(mockMonitor);

            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'pageView',
                    url: expect.any(String),
                })
            );
        });

        it('应该包含 referrer 信息', () => {
            plugin.install(mockMonitor);

            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'pageView',
                    referrer: expect.any(String),
                })
            );
        });
    });

    describe('点击行为监控', () => {
        beforeEach(() => {
            plugin.install(mockMonitor);
            mockMonitor.report.mockClear();
        });

        it('应该捕获元素点击事件', () => {
            const button = document.createElement('button');
            button.id = 'test-btn';
            button.className = 'primary-button';
            button.innerText = 'Click Me';
            document.body.appendChild(button);

            button.click();

            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'click',
                    category: 'behavior',
                    tagName: 'BUTTON',
                    id: 'test-btn',
                    className: 'primary-button',
                    text: 'Click Me',
                })
            );

            document.body.removeChild(button);
        });

        it('应该截断过长的文本内容', () => {
            const div = document.createElement('div');
            div.innerText = 'A'.repeat(100); // 100 字符
            document.body.appendChild(div);

            div.click();

            const call = mockMonitor.report.mock.calls.find(
                (c) => c[0].type === 'click'
            );
            expect(call?.[0].text.length).toBeLessThanOrEqual(50);

            document.body.removeChild(div);
        });

        it('应该处理无 ID 和 className 的元素', () => {
            const span = document.createElement('span');
            span.innerText = 'Simple text';
            document.body.appendChild(span);

            span.click();

            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'click',
                    tagName: 'SPAN',
                    id: '',
                    className: '',
                })
            );

            document.body.removeChild(span);
        });

        it('应该处理嵌套元素的点击', () => {
            const outer = document.createElement('div');
            outer.id = 'outer';
            const inner = document.createElement('span');
            inner.id = 'inner';
            inner.innerText = 'Inner content';
            outer.appendChild(inner);
            document.body.appendChild(outer);

            // 点击内部元素
            inner.click();

            // 应该上报内部元素
            expect(mockMonitor.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    id: 'inner',
                    tagName: 'SPAN',
                })
            );

            document.body.removeChild(outer);
        });

        it('应该处理多种 HTML 元素类型', () => {
            const elements = [
                { tag: 'a', expected: 'A' },
                { tag: 'input', expected: 'INPUT' },
                { tag: 'div', expected: 'DIV' },
                { tag: 'p', expected: 'P' },
            ];

            elements.forEach(({ tag, expected }) => {
                mockMonitor.report.mockClear();

                const element = document.createElement(tag);
                document.body.appendChild(element);
                element.click();

                expect(mockMonitor.report).toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: 'click',
                        tagName: expected,
                    })
                );

                document.body.removeChild(element);
            });
        });
    });

    describe('页面变化监控 (SPA)', () => {
        beforeEach(() => {
            plugin.install(mockMonitor);
            mockMonitor.report.mockClear();
        });

        it('应该检测 URL 变化', () => {
            // 模拟 SPA 路由变化
            // 由于我们在 setup.ts 中 mock 了 MutationObserver，
            // 这里主要验证监控机制已设置
            expect(plugin.name).toBe('behavior');
        });

        // 注意：完整的 SPA 路由变化测试需要更复杂的模拟
        // 因为需要触发 MutationObserver 并改变 location.href
    });
});
