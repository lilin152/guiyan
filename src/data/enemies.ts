// ============================================================
// enemies.ts —— 敌人字典 + 关卡序列
// 数据来源：设定.md 第 4.8 / 4.9 节
// ============================================================
import type { Enemy, Stage } from './types';

// ------------------------------------------------------------
// 敌人全表 ENEMIES
// 意图按数组循环取用（intentIndex % length）
// ------------------------------------------------------------
export const ENEMIES: Record<string, Enemy> = {
  gang: {
    id: 'gang', name: '杠', hp: 32, theme: 'cyber',
    // id: 'gang', name: '杠', hp: 1, theme: 'cyber',
    passive: '抬杠：自加力量', passiveKey: 'taGang',
    intents: [
      { type: 'buff', value: 3, special: 'addStrength' },   // 自加力量 3
      { type: 'attack', value: 7 },                          // 攻 7
    ],
  },
  sxahz: {
    id: 'sxahz', name: 'sxahz', hp: 34, theme: 'cyber',
    // id: 'sxahz', name: 'sxahz', hp: 1, theme: 'cyber',
    passive: '意图不可知', passiveKey: 'hideIntent',
    intents: [
      { type: 'attack', value: 13 },
      { type: 'block', value: 8 },
      { type: 'attack', value: 5 },
    ],
  },
  kongbingsi: {
    id: 'kongbingsi', name: '孔丙巳', hp: 36, theme: 'ancient',
    // id: 'kongbingsi', name: '孔丙巳', hp: 1, theme: 'ancient',
    passive: '废你每回合第一张牌；自身递减护甲(首10,每回合-1,最低0)', passiveKey: 'discardFirst',
    intents: [
      { type: 'attack', value: 14 },
      { type: 'attack', value: 3, hits: 4 },
    ],
  },
  woyouli: {
    id: 'woyouli', name: '我有理！', hp: 48, theme: 'ancient',
    // id: 'woyouli', name: '我有理！', hp: 1, theme: 'ancient',
    passive: '命中本体削你生命上限 3', passiveKey: 'drainMaxHp',
    intents: [
      { type: 'buff', value: 3, special: 'addStrength' },
      { type: 'attack', value: 2, hits: 3, drainMaxHp: 3 },
    ],
  },
  geng: {
    id: 'geng', name: '梗', hp: 38, theme: 'cyber', isBoss: false,
    // id: 'geng', name: '梗', hp: 1, theme: 'cyber', isBoss: false,
    passive: '污染抽牌堆（精英）', passiveKey: 'pollute',
    intents: [
      { type: 'debuff', curse: 'random', special: 'shuffleCurse' },   // 随机塞1张（屋檐了/力竭了）入抽牌堆
      { type: 'attack', value: 12 },
      { type: 'attack', value: 3, hits: 3 },
    ],
  },
  jiahaigui: {
    id: 'jiahaigui', name: '贾海龟', hp: 55, theme: 'ancient',
    // id: 'jiahaigui', name: '贾海龟', hp: 1, theme: 'ancient',
    passive: '歪语', passiveKey: 'warp',
    intents: [
      { type: 'attack', value: 17 },
      { type: 'debuff', curse: 'danci', special: 'addCurseToHand' },  // 塞1张单词牌入手
    ],
  },
  binary: {
    id: 'binary', name: '1001011', hp: 63, theme: 'cyber', isBoss: false,
    // id: 'binary', name: '1001011', hp: 1, theme: 'cyber', isBoss: false,
    passive: '每3动作往抽牌堆塞1张锟斤拷（精英）', passiveKey: 'binary',
    intents: [
      { type: 'attack', value: 18 },
    ],
  },
  zhubaba: {
    id: 'zhubaba', name: '朱八八', hp: 52, theme: 'ancient',
    // id: 'zhubaba', name: '朱八八', hp: 1, theme: 'ancient',
    passive: '八股文锁元素', passiveKey: 'baguwen',
    intents: [
      { type: 'attack', value: 14, lockElement: 'random', special: 'lockElement' },  // 随机锁火/木/水
      { type: 'attack', value: 9 },
    ],
  },
  yaowen: {
    id: 'yaowen', name: '咬文嚼字', hp: 50, theme: 'ancient',
    // id: 'yaowen', name: '咬文嚼字', hp: 1, theme: 'ancient',
    passive: '你出牌即消耗', passiveKey: 'exhaustOnPlay',
    intents: [
      { type: 'attack', value: 10, special: 'enableExhaustOnPlay' },
      { type: 'attack', value: 13 },
    ],
  },
  bxdjm: {
    id: 'bxdjm', name: '蚌萧店集马', hp: 52, theme: 'cyber', isBoss: false,
    // id: 'bxdjm', name: '蚌萧店集马', hp: 1, theme: 'cyber', isBoss: false,
    passive: '五段循环（精英）', passiveKey: 'fiveCycle',
    intents: [
      { type: 'attack', value: 8, debuff: 'weaken' },                 // 攻8 弱化1
      // { type: 'debuff', special: 'scatterHand' },                     // 散手牌2张
      { type: 'block', value: 14, special: 'sealCombine' },           // 护甲14 封合字1
      { type: 'attack', value: 4, hits: 4, special: 'buffThenMulti' },// 先力量+5再攻4×5
      { type: 'heal', value: 8 },                                    // 回血20
    ],
  },
  kongxuwu: {
    // id: 'kongxuwu', name: '空虚无', hp: 1, theme: 'boss', isBoss: true,
    id: 'kongxuwu', name: '空虚无', hp: 66, theme: 'boss', isBoss: true,
    passive: '复活一次；失语症→剧情杀', passiveKey: 'reviveAphasia',
    intents: [
      { type: 'special', special: 'aphasia' },                        // 失语症：手牌变啊
      { type: 'attack', value: 999, lethal: true },                   // 剧情杀 999
    ],
    purify: { to: '达', line: '辞，达而已矣。——话能把意思传达到就够了。' },
  },
};

export function getEnemy(id: string): Enemy {
  const e = ENEMIES[id];
  if (!e) throw new Error(`未知敌人 id: ${id}`);
  return e;
}

// ------------------------------------------------------------
// 关卡序列 STAGES（11 关）
// ------------------------------------------------------------
export const STAGES: Stage[] = [
  { index: 1,  enemyId: 'gang',       type: 'normal', theme: 'cyber',    unlock: 'combine' },
  { index: 2,  enemyId: 'sxahz',      type: 'normal', theme: 'cyber',    unlock: 'deconstruct' },
  { index: 3,  enemyId: 'geng',       type: 'elite',  theme: 'cyber' },
  { index: 4,  enemyId: 'kongbingsi', type: 'normal', theme: 'ancient' },
  { index: 5,  enemyId: 'woyouli',    type: 'normal', theme: 'ancient' },
  { index: 6,  enemyId: 'zhubaba',    type: 'elite',  theme: 'ancient' },
  { index: 7,  enemyId: 'yaowen',     type: 'normal', theme: 'ancient' },
  { index: 8,  enemyId: 'jiahaigui',  type: 'normal', theme: 'ancient' },
  { index: 9,  enemyId: 'bxdjm',      type: 'elite',  theme: 'cyber',    relic: 'wenxin' },
  { index: 10, enemyId: 'binary',     type: 'elite',  theme: 'cyber',    unlock: 'simplify', relic: 'xiuci' },
  { index: 11, enemyId: 'kongxuwu',   type: 'boss',   theme: 'boss' },
];

export function getStage(index: number): Stage {
  const s = STAGES.find(s => s.index === index);
  if (!s) throw new Error(`未知关卡: ${index}`);
  return s;
}
