import type MonitorCore from './Monitor'

interface MonitorOptions {
  url: string;
  appId: string;
  userId?: string;
  env?: 'production' | 'development' | 'test';
  sampleRate?: number;
  enablePerformance?: boolean;
  enableError?: boolean;
  enableBehavior?: boolean;
  enableAPI?: boolean;
  maxQueueSize?: number;
  batchSize?: number;
  batchTimeout?: number;
  beforeReport?: (data: any) => any | false;
  plugins?: MonitorPlugin[];
}

interface MonitorPlugin {
  name: string;
  install(monitor: MonitorCore): void;
  destroy?(): void;
}

export {
  MonitorOptions,
  MonitorPlugin
}