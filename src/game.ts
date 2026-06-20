// ============================================================
// game.ts —— 全局运行状态（跨关肉鸽数据）
// 说明：设定目录未单独列出本文件，但跨关牌库/道具/解锁需要
// 一个集中状态，故新增此模块。
// ============================================================
import { STARTER_DECK } from './data/cards';
import { STAGES, getStage } from './data/enemies';
import { PLAYER_MAX_HP } from './battle';

export interface RunState {
  deckIds: string[];         // 永久牌库（只存卡 id）
  relics: string[];          // 持有道具 id
  stageIndex: number;        // 当前关卡（1..11）
  unlocked: Set<string>;     // 已解锁功能：combine / deconstruct / simplify
  totalStages: number;
  hp: number;                // 跨关生命（普通关不回满，精英关回满）
  maxHp: number;             // 跨关生命上限
}

export const run: RunState = {
  deckIds: [...STARTER_DECK],
  relics: [],
  stageIndex: 1,
  unlocked: new Set(),
  totalStages: STAGES.length,
  hp: PLAYER_MAX_HP,
  maxHp: PLAYER_MAX_HP,
};

/** 开始新一局 */
export function startNewRun(): void {
  run.deckIds = [...STARTER_DECK];
  run.relics = [];
  run.stageIndex = 1;
  run.unlocked = new Set();
  run.hp = PLAYER_MAX_HP;
  run.maxHp = PLAYER_MAX_HP;
}

/** 进入指定关卡 */
export function goToStage(index: number): void {
  run.stageIndex = index;
}

/** 下一关序号 */
export function nextStageIndex(): number {
  return run.stageIndex + 1;
}

/** 是否还有下一关 */
export function hasNextStage(): boolean {
  return run.stageIndex < run.totalStages;
}

/** 卡牌入库 */
export function addCardToDeck(id: string): void {
  run.deckIds.push(id);
}

/** 道具入手 */
export function addRelic(id: string): void {
  if (!run.relics.includes(id)) run.relics.push(id);
}

/** 解锁功能 */
export function unlock(feature: string): void {
  run.unlocked.add(feature);
}

export function isUnlocked(feature: string): boolean {
  return run.unlocked.has(feature);
}

/** 清关结算：应用解锁与道具掉落，精英关回满血，返回本次清关奖励信息 */
export function applyStageClear(stageIndex: number): { relic?: string; unlock?: string } {
  const stage = getStage(stageIndex);
  if (stage.unlock) unlock(stage.unlock);
  if (stage.relic) addRelic(stage.relic);
  // 精英关击杀后生命回满
  if (stage.type === 'elite') {
    run.hp = run.maxHp;
  }
  return { relic: stage.relic, unlock: stage.unlock };
}
