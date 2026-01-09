module.exports = {
  // 使用 ts-jest 预设
  preset: 'ts-jest',

  // 测试环境：jsdom 模拟浏览器环境
  testEnvironment: 'jsdom',

  // 测试文件匹配规则
  testMatch: [
    '**/__tests__/**/*.test.ts',
    '**/__tests__/**/*.test.tsx'
  ],

  // 模块路径映射
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1'
  },

  // 覆盖率配置
  collectCoverage: true,
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.test.{ts,tsx}',
    '!src/**/index.ts'
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html', 'json'],

  // 覆盖率阈值
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 75,
      lines: 75,
      statements: 75
    }
  },

  // 设置超时时间
  testTimeout: 10000,

  // 测试前运行的设置文件
  setupFilesAfterEnv: ['<rootDir>/__tests__/setup.ts'],

  // 转换配置
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: {
        esModuleInterop: true,
        allowSyntheticDefaultImports: true
      }
    }]
  },

  // 清除 mock
  clearMocks: true,
  resetMocks: true,
  restoreMocks: true
};
