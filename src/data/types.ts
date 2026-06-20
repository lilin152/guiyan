// ============================================================
// types.ts —— 全部类型定义
// 言归：汉字字形卡牌肉鸽
// ============================================================

/** 卡牌大类 */
export type CardType = 'radical' | 'material' | 'attack' | 'defend' | 'skill';

/** 关卡类型 */
export type StageType = 'normal' | 'elite' | 'boss';

/** 视觉主题 */
export type Theme = 'cyber' | 'ancient' | 'boss';

// ------------------------------------------------------------
// 卡牌
// ------------------------------------------------------------

/** 卡牌效果（字段均可选，按卡而异） */
export interface CardEffects {
  damage?: number;        // 直接伤害
  decay?: number;         // 破甲值：敌人有甲时伤害先减去该值
  hits?: number;          // 多段攻击次数（默认 1）
  block?: number;         // 护甲
  heal?: number;          // 回血
  draw?: number;          // 抽牌
  energy?: number;        // 获得/消耗能量（正为获得）
  burn?: number;          // 附加燃烧层数
  vulnerable?: number;    // 附加易伤层数
  strength?: number;      // 获得力量
  exhaust?: boolean;      // 打出后消耗（移出本场）
  retain?: boolean;       // 本回合未打出则保留到下回合
  /** 特殊效果标识，引擎内 switch 处理，例如：
   * 'removeHand' 勿-消耗手牌一张
   * 'randomAttackPlay' 执-随机攻击牌免费打出
   * 'immune' 侥-本回合免疫
   * 'woodToForest' 浇-木变林
   * 'addFire' / 'addField' / 'addWater' 灯/町/汀
   * 'bonusDrawPerTurn' 早-每回合多抽
   * 'reduceDamageHalf' 软-受伤-50%
   * 'stoneAttackHand' 斫-手牌攻击牌化石
   * 'maxHpUp' 肚-生命上限+3
   * 'retainOneHp' 泪-致死保留1血
   * 'reduceDamage25' 折-受伤-25%
   * 'copyHand' 相-复制手牌一张
   * 'copyToDiscard' 仄-复制本牌入弃牌堆
   * 'clearArmor' 霜-清敌方护甲
   * 'clearSelfDebuff' 霖-清自身减益+锟斤拷
   */
  special?: string;
}

/** 卡牌静态定义 */
export interface Card {
  id: string;
  char: string;            // 汉字
  type: CardType;
  cost: number;            // 能量费用
  effects?: CardEffects;
  components?: string[];   // 组成成分 id（拆字用；合成产物存直接合成原料）
  radicalCount?: number;   // 合成产物的原始基础字根数（2→合成1费，3→合成0费）
  curse?: boolean;         // 诅咒/单词牌
  playable: boolean;       // material 不可主动打出
  recombinable?: boolean;  // 合成产物可再作为合字原料（如 林）
  description: string;     // 玩家可读说明
}

/** 卡牌实例（手牌 / 牌堆中的具体一张） */
export interface CardInstance extends Card {
  uid: string;             // 本场内唯一实例 id
}

// ------------------------------------------------------------
// 合字表 / 初始牌库 / 道具
// ------------------------------------------------------------

/** 合字表：key 为两字根 id 排序后 '+' 连接，value 为产物 id */
export type CombineTable = Record<string, string>;

/** 剧情道具 */
export interface Relic {
  id: string;
  name: string;
  description: string;
}

// ------------------------------------------------------------
// 敌人 / 关卡
// ------------------------------------------------------------

export type IntentType =
  | 'attack' | 'block' | 'buff' | 'debuff'
  | 'heal' | 'special';

/** 敌人意图 */
export interface EnemyIntent {
  type: IntentType;
  value?: number;          // 攻击伤害 / 护甲 / 回血 / 力量等数值
  hits?: number;           // 多段攻击次数
  decayReduce?: number;    // 自身递减护甲（孔丙巳被动用）
  drainMaxHp?: number;     // 削玩家生命上限
  debuff?: string;         // 弱化 / 元素锁 / 封合字 等
  curse?: string;          // 塞入的诅咒/单词牌 id
  lockElement?: string;    // 元素锁字根 id
  special?: string;        // 特殊意图标识
  /** Boss 专用：失语症 / 剧情杀 */
  lethal?: boolean;
}

/** 敌人静态定义 */
export interface Enemy {
  id: string;
  name: string;
  hp: number;
  passive: string;         // 被动描述（玩家可读）
  passiveKey?: string;     // 被动引擎标识：hideIntent / discardFirst / decayArmor / drainMaxHp / pollute / warp / binary / baguwen / exhaustOnPlay / fiveCycle / reviveAphasia
  intents: EnemyIntent[];
  theme?: Theme;
  isBoss?: boolean;
  /** Boss 正字 */
  purify?: { to: string; line: string };
}

/** 关卡 */
export interface Stage {
  index: number;           // 1..11
  enemyId: string;
  type: StageType;
  theme: Theme;
  unlock?: string;         // 清关解锁功能：combine / deconstruct / simplify
  relic?: string;          // 清关掉落道具 id
}

// ------------------------------------------------------------
// 运行时战斗状态
// ------------------------------------------------------------

/** 玩家运行时状态 */
export interface PlayerState {
  hp: number;
  maxHp: number;
  block: number;
  energy: number;
  strength: number;
  weakenTurns: number;     // 弱化剩余回合
  immuneTurn: boolean;     // 本回合免疫
  reducePct: number;       // 本回合减伤百分比
  retainOneHp: boolean;    // 本回合致死保留1血
  bonusDraw: number;       // 额外抽牌（本场持续，如「早」）
  bonusDrawTurns: number;  // 仅本回合的额外抽牌
  /** 永久牌库（只存卡 id，跨关保留） */
  deckIds: string[];
  /** 本场牌堆实例 */
  drawPile: CardInstance[];
  hand: CardInstance[];
  discardPile: CardInstance[];
  exhaustPile: CardInstance[];
  relics: string[];        // 持有道具 id
}

/** 敌人运行时状态 */
export interface EnemyState {
  def: Enemy;
  hp: number;
  block: number;
  strength: number;
  vulnerable: number;
  burn: number;
  intentIndex: number;
  hideIntent: boolean;     // 意图不可知
  decayArmorBase?: number; // 递减护甲基准（孔丙巳）
  decayArmorTurn?: number; // 递减护甲当前回合计数
  revived?: boolean;       // Boss 是否已复活过
  aphasiaActive?: boolean; // 失语症是否已发动
}

/** 战斗全局状态 */
export interface BattleState {
  player: PlayerState;
  enemy: EnemyState;
  stageIndex: number;
  turn: number;
  playerTurn: boolean;
  echoActive: boolean;         // 回声：下一张牌生效两次
  elementLock?: string;        // 元素锁字根 id
  noDraw: boolean;             // 屋檐了：本回合不能再抽
  noEnergy: boolean;           // 力竭了：本回合不能再获得额外能量
  maxPlaysThisTurn?: number;   // 锟斤拷：本回合最多出牌数
  playsThisTurn: number;
  combineLocked?: boolean;     // 本回合封合字
  battleOver: boolean;
  victory: boolean;
  bossRevivedFlash?: boolean;  // Boss 复活瞬间标记（供 UI 触发白光 + 切立绘）
  discardFirstUsed?: boolean;  // 孔丙巳：本回合是否已废第一张牌
  actionCount?: number;        // binary：玩家行动计数（出牌/拆字/合字各 +1）
  exhaustOnPlay?: boolean;     // 咬文嚼字：本场出牌即消耗
  pendingTarget?: string;      // 待选择目标的特殊效果（removeHand/copyHand）
  kunjinkaoApplied?: boolean;  // 锟斤拷效果本回合已施加
  stoneAttackActive?: boolean; // 斫：攻击牌化石（本场持续）
  retainAllTurn?: boolean;     // 啬：本回合未打出的手牌全部保留到下回合
  log: LogEntry[];             // 战斗日志
}

/** 战斗日志条目 */
export interface LogEntry {
  turn: number;            // 回合数
  actor: 'player' | 'enemy' | 'system';  // 动作方
  text: string;            // 描述
}

// ------------------------------------------------------------
// 屏幕
// ------------------------------------------------------------

export type ScreenId =
  | 'title' | 'story' | 'battle'
  | 'reward' | 'purify' | 'result';

/** 屏幕工厂：接收参数返回该屏根元素 */
export type ScreenFactory = (params?: any) => HTMLElement;

/** 过场剧情数据 */
export interface StoryBeat {
  id: string;
  lines?: string[];        // 逐句播放（简单模式）
  art?: string;            // 背景图 key
  next: ScreenId;          // 播放完跳转
  nextParams?: any;
  /** 分镜列表（可选，存在则按分镜播放，覆盖 lines） */
  scenes?: StoryScene[];
}

/** 单个分镜：一段带色调/说话人/立绘的剧情段落 */
export interface StoryScene {
  tint?: [string, string]; // 背景渐变 [from, to]；无则用默认
  sprite?: string;         // 立绘 key（如 'player'）；无则不显示立绘
  speaker?: string;        // 说话人；无则旁白
  lines: string[];         // 该段台词
}
