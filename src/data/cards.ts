// ============================================================
// cards.ts —— 卡牌字典 + 合字表 + 初始牌库 + 道具
// 数据来源：设定.md 第 4.4 / 4.5 / 4.6 / 4.7 节
// ============================================================
import type { Card, CombineTable, Relic } from './types';

// ------------------------------------------------------------
// 基础字根（0 费，可拆/合的原料，type: radical）
// combinable 由合字表自动推导，不在此手填
// ------------------------------------------------------------
const RADICALS: Card[] = [
  { id: 'huo',  char: '火', type: 'radical', cost: 0, playable: true,  effects: { damage: 2 }, description: '伤害 2' },
  { id: 'mu',   char: '木', type: 'radical', cost: 0, playable: true,  effects: { block: 3 },  description: '护甲 3' },
  { id: 'ri',   char: '日', type: 'radical', cost: 0, playable: true,  effects: { draw: 1 },   description: '抽 1' },
  { id: 'yue',  char: '月', type: 'radical', cost: 0, playable: true,  effects: { energy: 1 }, description: '能量 +1' },
  { id: 'ren',  char: '人', type: 'radical', cost: 0, playable: true,  effects: { draw: 1 },   description: '抽 1' },
  { id: 'shui', char: '水', type: 'radical', cost: 0, playable: true,  effects: { heal: 2 },   description: '回血 2' },
  { id: 'tian', char: '田', type: 'radical', cost: 0, playable: true,  effects: { block: 2 },  description: '护甲 2' },
  { id: 'yu',   char: '雨', type: 'radical', cost: 0, playable: true,  effects: { damage: 2 }, description: '伤害 2' },
  { id: 'dao',  char: '刀', type: 'radical', cost: 0, playable: true,  effects: { damage: 3 }, description: '伤害 3' },
  { id: 'tu',   char: '土', type: 'radical', cost: 0, playable: true,  effects: { block: 4 },  description: '护甲 4' },
];

// ------------------------------------------------------------
// 纯材料部件（0 费，type: material，无效果，不可打出）
// 特例：石 可打出，伤害 8
// ------------------------------------------------------------
const MATERIALS: Card[] = [
  { id: 'cai',  char: '扌', type: 'material', cost: 0, playable: false, description: '部件，仅供拆解/合成' },
  { id: 'ding', char: '丁', type: 'material', cost: 0, playable: false, description: '部件，仅供拆解/合成' },
  { id: 'han',  char: '厂', type: 'material', cost: 0, playable: false, description: '部件，仅供拆解/合成' },
  { id: 'shiu', char: '十', type: 'material', cost: 0, playable: false, description: '部件，仅供拆解/合成' },
  { id: 'mu2',  char: '目', type: 'material', cost: 0, playable: false, description: '部件，仅供拆解/合成' },
  { id: 'qian', char: '欠', type: 'material', cost: 0, playable: false, description: '部件，仅供拆解/合成' },
  { id: 'che',  char: '车', type: 'material', cost: 0, playable: false, description: '部件，仅供拆解/合成' },
  { id: 'jin',  char: '斤', type: 'material', cost: 0, playable: false, description: '部件，仅供拆解/合成' },
  { id: 'yao',  char: '尧', type: 'material', cost: 0, playable: false, description: '部件，仅供拆解/合成' },
  { id: 'li',   char: '力', type: 'material', cost: 0, playable: false, description: '部件，仅供拆解/合成' },
  { id: 'shih', char: '石', type: 'material', cost: 0, playable: true, effects: { damage: 8 }, description: '伤害 8（可打出）' },
  // 中间合成产物（合字表需要，未在 4.4 表列出）
  { id: 'zhi2', char: '直', type: 'material', cost: 0, playable: false, components: ['mu2', 'shiu'], description: '中间产物' },
];

// ------------------------------------------------------------
// 功能技能牌
// ------------------------------------------------------------
const SKILLS: Card[] = [
  { id: 'wu',  char: '勿', type: 'skill', cost: 1, playable: true, effects: { exhaust: true, special: 'removeHand' }, description: '消耗手牌中选定的一张' },
  { id: 'zhi', char: '执', type: 'skill', cost: 0, playable: true, effects: { special: 'randomAttackPlay' }, description: '随机获得一张攻击牌并立即免费打出' },
  { id: 'se',  char: '啬', type: 'skill', cost: 0, playable: true, effects: { retain: true }, description: '本回合未打出的手牌保留到下回合' },
];

// ------------------------------------------------------------
// 单字动作牌（可拆回字根，固定费）
// ------------------------------------------------------------
const ACTION_CARDS: Card[] = [
  { id: 'da',    char: '打', type: 'attack',  cost: 1, playable: true, effects: { damage: 7 },                          components: ['cai', 'ding'],     description: '伤害 6' },
  { id: 'dun',   char: '盾', type: 'defend',  cost: 1, playable: true, effects: { block: 10 },                          components: ['han', 'shiu', 'mu2'], description: '护甲 10' },
  { id: 'kan',   char: '砍', type: 'attack',  cost: 2, playable: true, effects: { damage: 15, decay: 3 },               components: ['shih', 'qian'],    description: '伤害 14（敌有甲 -3）' },
  { id: 'zhan',  char: '斩', type: 'attack',  cost: 2, playable: true, effects: { damage: 19, decay: 9 },               components: ['che', 'jin'],      description: '伤害 18（敌有甲 -9）' },
  { id: 'qiang', char: '墙', type: 'defend',  cost: 2, playable: true, effects: { block: 15 },                          components: ['se', 'tu'],        description: '护甲 15' },
  { id: 'shao',  char: '烧', type: 'attack',  cost: 2, playable: true, effects: { burn: 6, exhaust: true },             components: ['huo', 'yao'],      description: '燃烧 5（消耗）' },
  { id: 'yi',    char: '易', type: 'skill',   cost: 1, playable: true, effects: { vulnerable: 2 },                      components: ['ri', 'wu'],        description: '易伤 2' },
  { id: 'shi',   char: '势', type: 'skill',   cost: 1, playable: true, effects: { strength: 2 },                        components: ['zhi', 'li'],       description: '力量 2' },
];

// ------------------------------------------------------------
// 合成产物（不可直接抽到，由字根合出；费用由 combine() 按字根数定）
// radicalCount: 2 → 合成 1 费，3 → 合成 0 费
// ------------------------------------------------------------
const COMBINED: Card[] = [
  { id: 'yan',   char: '炎', type: 'attack', cost: 1, playable: true, effects: { burn: 6, exhaust: true },                          components: ['huo', 'huo'],     radicalCount: 2, description: '燃烧 6（消耗）' },
  { id: 'lin',   char: '林', type: 'defend', cost: 1, playable: true, effects: { block: 12 },                                       components: ['mu', 'mu'],       radicalCount: 2, recombinable: true, description: '护甲 12（可再合）' },
  { id: 'ming',  char: '明', type: 'skill',  cost: 1, playable: true, effects: { draw: 2, energy: 1 },                              components: ['ri', 'yue'],      radicalCount: 2, description: '抽 2 + 能量 1' },
  { id: 'fen',   char: '焚', type: 'attack', cost: 0, playable: true, effects: { damage: 11, burn: 5, exhaust: true },              components: ['huo', 'lin'],     radicalCount: 3, description: '伤害 11 + 燃烧 5（消耗）' },
  { id: 'xiu',   char: '休', type: 'skill',  cost: 1, playable: true, effects: { heal: 8 },                                         components: ['mu', 'ren'],      radicalCount: 2, description: '回血 8' },
  { id: 'lei',   char: '雷', type: 'attack', cost: 1, playable: true, effects: { damage: 15, decay: 6 },                            components: ['tian', 'yu'],     radicalCount: 2, description: '伤害 14（敌有甲 -6）' },
  { id: 'peng',  char: '朋', type: 'skill',  cost: 1, playable: true, effects: { draw: 2 },                                         components: ['yue', 'yue'],     radicalCount: 2, description: '抽 2' },
  { id: 'zhui',  char: '沝', type: 'defend', cost: 1, playable: true, effects: { heal: 3 },                                         components: ['shui', 'shui'],   radicalCount: 2, recombinable: true, description: '回血 3（中间产物）' },
  { id: 'miao',  char: '淼', type: 'defend', cost: 0, playable: true, effects: { heal: 6, block: 4 },                               components: ['shui', 'zhui'],   radicalCount: 3, description: '回血 6 + 护甲 4' },
  { id: 'xiao',  char: '晓', type: 'skill',  cost: 1, playable: true, effects: { draw: 4 },                                         components: ['ri', 'yao'],      radicalCount: 2, description: '抽 4' },
  { id: 'nao',   char: '挠', type: 'attack', cost: 1, playable: true, effects: { damage: 4, hits: 3 },                              components: ['cai', 'yao'],     radicalCount: 2, description: '三连击 (3+力量)×3' },
  { id: 'rao',   char: '侥', type: 'skill',  cost: 1, playable: true, effects: { special: 'immune', exhaust: true },                components: ['ren', 'yao'],     radicalCount: 2, description: '本回合免疫（消耗）' },
  { id: 'jiao',  char: '浇', type: 'skill',  cost: 1, playable: true, effects: { special: 'woodToForest', exhaust: true },          components: ['shui', 'yao'],    radicalCount: 2, description: '牌组所有「木」变「林」（消耗）' },
  { id: 'deng',  char: '灯', type: 'skill',  cost: 1, playable: true, effects: { special: 'addFire' },                              components: ['ding', 'huo'],    radicalCount: 2, description: '加 3 张「火」入手' },
  { id: 'ting',  char: '町', type: 'skill',  cost: 1, playable: true, effects: { special: 'addField' },                             components: ['ding', 'tian'],   radicalCount: 2, description: '加 3 张「田」入手' },
  { id: 'tingw', char: '汀', type: 'skill',  cost: 1, playable: true, effects: { special: 'addWater' },                             components: ['ding', 'shui'],   radicalCount: 2, description: '加 3 张「水」入手' },
  { id: 'zao',   char: '早', type: 'skill',  cost: 1, playable: true, effects: { special: 'bonusDrawPerTurn' },                     components: ['ri', 'shiu'],     radicalCount: 2, description: '本场每回合多抽 1' },
  { id: 'ruan',  char: '软', type: 'skill',  cost: 1, playable: true, effects: { special: 'reduceDamageHalf', exhaust: true },      components: ['che', 'qian'],    radicalCount: 2, description: '本回合受伤 -50%（消耗）' },
  { id: 'zhuo',  char: '斫', type: 'skill',  cost: 1, playable: true, effects: { special: 'stoneAttackHand' },                      components: ['jin', 'shih'],    radicalCount: 2, description: '手牌攻击牌化石，本场持续' },
  { id: 'du',    char: '肚', type: 'skill',  cost: 1, playable: true, effects: { special: 'maxHpUp', heal: 3, exhaust: true },       components: ['tu', 'yue'],      radicalCount: 2, description: '生命上限 +3 永久 + 回血 3（消耗）' },
  { id: 'leip',  char: '泪', type: 'skill',  cost: 1, playable: true, effects: { special: 'retainOneHp', exhaust: true },           components: ['mu2', 'shui'],    radicalCount: 2, description: '本回合致死保留 1 血（消耗）' },
  { id: 'zhe',   char: '折', type: 'skill',  cost: 1, playable: true, effects: { vulnerable: 1, special: 'reduceDamage25' },        components: ['cai', 'jin'],     radicalCount: 2, description: '易伤 1 + 本回合受伤 -25%' },
  { id: 'xiang', char: '相', type: 'skill',  cost: 1, playable: true, effects: { special: 'copyHand', exhaust: true },              components: ['mu', 'mu2'],      radicalCount: 2, recombinable: true, description: '复制手牌中选定一张（消耗，可合）' },
  { id: 'ze',    char: '仄', type: 'attack', cost: 0, playable: true, effects: { damage: 4, special: 'copyToDiscard' },             components: ['han', 'ren'],     radicalCount: 2, description: '伤害 3 + 复制本牌入弃牌堆' },
  { id: 'cong',  char: '从', type: 'skill',  cost: 1, playable: true, effects: { special: 'echo', exhaust: true },                  components: ['ren', 'ren'],     radicalCount: 2, recombinable: true, description: '回声：下一张牌生效两次（消耗，可合）' },
  { id: 'zhong', char: '众', type: 'skill',  cost: 0, playable: true, effects: { strength: 5, exhaust: true },                      components: ['cong', 'ren'],    radicalCount: 3, description: '力量 5（消耗）' },
  { id: 'shuang',char: '霜', type: 'skill',  cost: 0, playable: true, effects: { special: 'clearArmor', exhaust: true },            components: ['xiang', 'yu'],    radicalCount: 3, description: '清除敌方全部护甲（消耗）' },
  { id: 'yue2',  char: '刖', type: 'attack', cost: 1, playable: true, effects: { damage: 7, vulnerable: 2, exhaust: true },          components: ['dao', 'yue'],     radicalCount: 2, description: '伤害 6 + 易伤 1（消耗）' },
  { id: 'lin2',  char: '霖', type: 'skill',  cost: 0, playable: true, effects: { special: 'clearSelfDebuff', exhaust: true },       components: ['lin', 'yu'],      radicalCount: 3, description: '清自身减益 + 清「锟斤拷」（消耗）' },
];

// ------------------------------------------------------------
// 诅咒 / 单词牌（敌人塞入，不可主动获取，curse: true）
// ------------------------------------------------------------
const CURSES: Card[] = [
  { id: 'wuyan', char: '屋檐了', type: 'skill', cost: 0, playable: false, curse: true, effects: { special: 'noDraw' },   description: '抽到时本回合无法再抽牌（不可打出，仅霖可清）' },
  { id: 'lijie', char: '力竭了', type: 'skill', cost: 0, playable: false, curse: true, effects: { special: 'noEnergy' }, description: '抽到时本回合无法再获得额外能量（不可打出，仅霖可清）' },
  { id: 'danci', char: 'abandon', type: 'skill', cost: 1, playable: true, curse: true, effects: { special: 'mustPlayFirst' }, description: '必须优先打出，打出即弃' },
  { id: 'kunjinkao', char: '锟斤拷', type: 'skill', cost: 0, playable: false, curse: true, effects: { special: 'kunjinkao' }, description: '在手时：能量 -1 / 最多出3张 / 无法合字（不可打出，仅霖可清）' },
  { id: 'a', char: '啊', type: 'attack', cost: 3, playable: true, curse: true, effects: { damage: 1 }, description: '失语：3 费仅造成伤害 1' },
];

// ------------------------------------------------------------
// 卡牌总字典
// ------------------------------------------------------------
export const CARDS: Record<string, Card> = [...RADICALS, ...MATERIALS, ...SKILLS, ...ACTION_CARDS, ...COMBINED, ...CURSES]
  .reduce((acc, c) => { acc[c.id] = c; return acc; }, {} as Record<string, Card>);

export function getCard(id: string): Card {
  const c = CARDS[id];
  if (!c) throw new Error(`未知卡牌 id: ${id}`);
  return c;
}

// ------------------------------------------------------------
// 合字表 COMBINE_TABLE（36 条，key 为两字根 id 排序后 '+' 连接）
// ------------------------------------------------------------
export const COMBINE_TABLE: CombineTable = {
  'huo+huo': 'yan',     'mu+mu': 'lin',      'huo+lin': 'fen',    'ri+yue': 'ming',
  'mu+ren': 'xiu',      'tian+yu': 'lei',    'yue+yue': 'peng',   'shui+shui': 'zhui',
  'shui+zhui': 'miao',  'che+jin': 'zhan',   'se+tu': 'qiang',
  'ri+yao': 'xiao',     'cai+yao': 'nao',    'ren+yao': 'rao',    'shui+yao': 'jiao',
  'ding+huo': 'deng',   'ding+tian': 'ting', 'ding+shui': 'tingw',
  'ri+shiu': 'zao',     'che+qian': 'ruan',  'jin+shih': 'zhuo',  'tu+yue': 'du',
  'mu2+shui': 'leip',   'cai+jin': 'zhe',    'li+zhi': 'shi',
  'mu+mu2': 'xiang',    'han+ren': 'ze',     'ren+ren': 'cong',
  'cong+ren': 'zhong',  'xiang+yu': 'shuang','dao+yue': 'yue2',   'lin+yu': 'lin2',
  'cai+ding': 'da',     'qian+shih': 'kan',  'huo+yao': 'shao',   'ri+wu': 'yi',
  'mu2+shiu': 'zhi2',   'han+zhi2': 'dun',
};

/** 由合字表自动推导「可合字根」集合：凡在 key 中出现过的 id */
export const COMBINABLE_IDS: Set<string> = (() => {
  const set = new Set<string>();
  for (const key of Object.keys(COMBINE_TABLE)) {
    for (const id of key.split('+')) set.add(id);
  }
  return set;
})();

/** 两 id 排序后 '+' 连接，作为合字表 key */
export function combineKey(a: string, b: string): string {
  return [a, b].sort().join('+');
}

/** 查合字表：返回产物 id 或 undefined */
export function lookupCombine(a: string, b: string): string | undefined {
  return COMBINE_TABLE[combineKey(a, b)];
}

// ------------------------------------------------------------
// 初始牌库 STARTER_DECK（15 张）
// ------------------------------------------------------------
export const STARTER_DECK: string[] = [
  'da', 'da', 'dun', 'dun', 'kan',
  'huo', 'huo', 'huo', 'mu', 'mu', 'mu',
  'ri', 'yue', 'ren', 'shui',
];

// ------------------------------------------------------------
// 奖励池（由卡表属性推导，避免和卡表脱节）
// ------------------------------------------------------------
// 普通关池 = 基础动作牌(有 components 且非合成产物) + 可打出的单字牌(基础字根 + 勿/执/啬/石)
export const NORMAL_POOL: string[] = [
  ...ACTION_CARDS.map(c => c.id),
  ...RADICALS.map(c => c.id),
  ...SKILLS.map(c => c.id),
  'shih', // 石：可打出的材料牌
];

// 精英关池 = 基础动作牌 + 可由两字根合成的牌(radicalCount === 2 的 COMBINED)
export const ELITE_POOL: string[] = [
  ...ACTION_CARDS.map(c => c.id),
  ...COMBINED.filter(c => c.radicalCount === 2).map(c => c.id),
];

/** 兼容旧引用（如 codexView 等可能用到），保留导出 */
export const REWARD_POOL: string[] = [...NORMAL_POOL, ...ELITE_POOL.filter(id => !NORMAL_POOL.includes(id))];

// ------------------------------------------------------------
// 剧情道具 RELICS
// ------------------------------------------------------------
export const RELICS: Record<string, Relic> = {
  wenxin: { id: 'wenxin', name: '文心雕龙', description: '失语症只把你 1 张手牌变「啊」' },
  xiuci:  { id: 'xiuci',  name: '修辞立其诚', description: '空虚无的剧情杀攻击 999 → 10' },
};
