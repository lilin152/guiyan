// ============================================================
// screens.ts —— 屏幕注册 / 切换机制
// #app 容器整屏替换
// ============================================================
import type { ScreenId, ScreenFactory } from '../data/types';
import { clear } from './dom';

const APP_ID = 'app';
const registry: Partial<Record<ScreenId, ScreenFactory>> = {};

/** 注册一个屏幕工厂 */
export function register(id: ScreenId, factory: ScreenFactory): void {
  registry[id] = factory;
}

/** 当前屏幕 id */
let currentId: ScreenId | null = null;

/** 切换并渲染屏幕 */
export function show(id: ScreenId, params?: any): void {
  const factory = registry[id];
  if (!factory) {
    console.error(`[screens] 未注册屏幕: ${id}`);
    return;
  }
  const app = document.getElementById(APP_ID);
  if (!app) {
    console.error('[screens] 找不到 #app 容器');
    return;
  }
  clear(app);
  const root = factory(params);
  app.appendChild(root);
  currentId = id;
  // 滚动归位
  app.scrollTop = 0;
}

/** 取当前屏幕 id */
export function current(): ScreenId | null {
  return currentId;
}
