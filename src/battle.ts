// ============================================================
// battle.ts —— 战斗引擎（核心逻辑，纯逻辑，不碰 DOM）
// 规则来源：设定.md 第 3 / 4 节
// ============================================================
import type {
  BattleState, CardInstance, PlayerState, EnemyState,
} from './data/types';
import { getCard, lookupCombine, COMBINABLE_IDS, CARDS } from './data/cards';
import { getEnemy, getStage } from './data/enemies';

// ------------------------------------------------------------
// 玩家基础常量（设定 4.1）
// ------------------------------------------------------------
export const PLAYER_MAX_HP = 60;
export const MAX_ENERGY = 3;
export const HAND_DRAW = 5;

// ------------------------------------------------------------
// 实例 id 生成
// ------------------------------------------------------------
let _uid = 0;
function nextUid(): string { return `c${++_uid}`; }

/** 由卡 id 创建一张实例 */
export function makeInstance(id: string): CardInstance {
  const def = getCard(id);
  return { ...def, uid: nextUid() };
}

/** 往战斗日志追加一条记录 */
function addLog(state: BattleState, actor: 'player' | 'enemy' | 'system', text: string): void {
  state.log.push({ turn: state.turn, actor, text });
}

/** 洗牌（Fisher-Yates） */
function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ------------------------------------------------------------
// 创建战斗
// ------------------------------------------------------------
export function createBattle(
  stageIndex: number,
  deckIds: string[],
  relics: string[],
  startHp?: number,
  startMaxHp?: number,
): BattleState {
  const stage = getStage(stageIndex);
  const enemyDef = getEnemy(stage.enemyId);
  const initHp = startHp ?? PLAYER_MAX_HP;
  const initMaxHp = startMaxHp ?? PLAYER_MAX_HP;

  const player: PlayerState = {
    hp: initHp,
    maxHp: initMaxHp,
    block: 0,
    energy: MAX_ENERGY,
    strength: 0,
    weakenTurns: 0,
    immuneTurn: false,
    reducePct: 0,
    retainOneHp: false,
    bonusDraw: 0,
    bonusDrawTurns: 0,
    deckIds: [...deckIds],
    drawPile: deckIds.map(makeInstance),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    relics: [...relics],
  };
  shuffle(player.drawPile);

  // 孔丙巳：初始护甲 10，每回合 -1 最低 0
  const isDecayArmor = enemyDef.passiveKey === 'discardFirst';
  const enemy: EnemyState = {
    def: enemyDef,
    hp: enemyDef.hp,
    block: isDecayArmor ? 10 : 0,
    strength: 0,
    vulnerable: 0,
    burn: 0,
    intentIndex: 0,
    hideIntent: enemyDef.passiveKey === 'hideIntent',
    decayArmorBase: isDecayArmor ? 10 : undefined,
    decayArmorTurn: isDecayArmor ? 0 : undefined,
  };

  const state: BattleState = {
    player, enemy, stageIndex, turn: 1, playerTurn: true,
    echoActive: false, noDraw: false, noEnergy: false,
    playsThisTurn: 0, battleOver: false, victory: false,
    discardFirstUsed: false, actionCount: 0, exhaustOnPlay: false,
    kunjinkaoApplied: false, stoneAttackActive: false,
    log: [],
  };

  startPlayerTurn(state);
  return state;
}

// ------------------------------------------------------------
// 抽牌 / 弃牌
// ------------------------------------------------------------
/** 抽 n 张（抽牌堆空则洗回弃牌堆） */
export function drawCards(state: BattleState, n: number): void {
  const p = state.player;
  for (let i = 0; i < n; i++) {
    if (p.drawPile.length === 0) {
      if (p.discardPile.length === 0) break;
      p.drawPile = shuffle(p.discardPile.splice(0));
    }
    let card = p.drawPile.pop();
    if (!card) break;
    // 斫：攻击牌化石（本场持续）
    if (state.stoneAttackActive && card.type === 'attack') {
      card = makeInstance('shih');
    }
    p.hand.push(card);
    onDrawCard(state, card);
  }
}

/** 抽到一张牌时的钩子（处理诅咒 onDraw） */
function onDrawCard(state: BattleState, card: CardInstance): void {
  const sp = card.effects?.special;
  if (sp === 'noDraw') state.noDraw = true;        // 屋檐了
  else if (sp === 'noEnergy') state.noEnergy = true; // 力竭了
  // 锟斤拷：抽到时施加限制
  if (card.id === 'kunjinkao') checkKunjinkao(state);
}

// ------------------------------------------------------------
// 玩家回合开始（设定 3.1 步骤1）
// ------------------------------------------------------------
export function startPlayerTurn(state: BattleState): void {
  const p = state.player;
  p.block = 0;
  p.immuneTurn = false;
  p.reducePct = 0;
  p.retainOneHp = false;
  p.bonusDrawTurns = 0;       // 本回合额外抽牌清零（「早」的 bonusDraw 是本场持续，保留）
  state.noDraw = false;
  state.noEnergy = false;
  state.echoActive = false;
  state.maxPlaysThisTurn = undefined;
  state.playsThisTurn = 0;
  state.discardFirstUsed = false;
  state.kunjinkaoApplied = false;
  state.pendingTarget = undefined;
  state.retainAllTurn = false;
  p.energy = MAX_ENERGY;
  // 抽满：HAND_DRAW + bonusDraw（本场持续）+ bonusDrawTurns（本回合）
  const drawN = HAND_DRAW + p.bonusDraw + p.bonusDrawTurns;
  // 起手强制抽满，不受 noDraw 阻挡
  state.noDraw = false;
  drawCards(state, drawN);
  // 抽牌后检测锟斤拷
  checkKunjinkao(state);
  // 抽牌后检测屋檐了/力竭了：在手则施加限制（起手抽满本身不受阻，但后续抽牌/卡牌抽牌受影响）
  checkCurseOnDraw(state);
  state.playerTurn = true;
}

// ------------------------------------------------------------
// 伤害结算（设定 4.2，严格按顺序）
// ------------------------------------------------------------

/** 玩家对敌人造成伤害 */
export function dealDamage(state: BattleState, amount: number, decay = 0): void {
  const e = state.enemy;
  let dmg = amount + state.player.strength;                 // 1. 加力量
  if (state.player.weakenTurns > 0) dmg = Math.floor(dmg * 0.75); // 2. 弱化
  if (e.block > 0 && decay > 0) dmg = Math.max(0, dmg - decay);   // 3. 破甲
  if (e.vulnerable > 0) dmg = Math.ceil(dmg * 1.25);        // 4. 易伤
  applyEnemyDamage(state, dmg);
}

/** 敌人扣血（先扣护甲，溢出扣血） */
function applyEnemyDamage(state: BattleState, dmg: number): void {
  const e = state.enemy;
  if (dmg <= 0) return;
  if (e.block > 0) {
    const absorbed = Math.min(e.block, dmg);
    e.block -= absorbed;
    dmg -= absorbed;
  }
  if (dmg > 0) {
    e.hp -= dmg;
    if (e.hp <= 0) {
      e.hp = 0;
      onEnemyDefeated(state);
    }
  }
}

/** 敌人对玩家造成伤害 */
export function takeDamage(state: BattleState, raw: number, drainMaxHp = 0): void {
  const p = state.player;
  if (p.immuneTurn) return;                                 // 1. 免疫
  let dmg = raw;
  if (p.reducePct > 0) dmg = Math.ceil(dmg * (1 - p.reducePct / 100)); // 2. 减伤%
  const hpBefore = p.hp;
  if (p.block > 0) {                                        // 3. 先扣护甲
    const absorbed = Math.min(p.block, dmg);
    p.block -= absorbed;
    dmg -= absorbed;
  }
  if (dmg > 0) {
    p.hp -= dmg;
    if (p.retainOneHp && p.hp <= 0) p.hp = 1;               // 4. 保留1血
    if (p.hp <= 0) {
      p.hp = 0;
      onPlayerDefeated(state);
    }
  }
  const realLoss = hpBefore - p.hp;
  if (drainMaxHp > 0 && realLoss > 0) {                     // 5. 削上限
    p.maxHp = Math.max(1, p.maxHp - drainMaxHp);
    if (p.hp > p.maxHp) p.hp = p.maxHp;
  }
}

// ------------------------------------------------------------
// 胜负
// ------------------------------------------------------------
function onEnemyDefeated(state: BattleState): void {
  const e = state.enemy;
  // Boss「空虚无」复活一次：首次死亡切第二形态，不结束战斗
  if (e.def.isBoss && !e.revived) {
    e.revived = true;
    e.hp = e.def.hp;
    e.block = 0;
    e.burn = 0;
    e.vulnerable = 0;
    state.bossRevivedFlash = true;
    addLog(state, 'system', `「${e.def.name}」复活！进入第二形态！`);
    return;
  }
  state.battleOver = true;
  state.victory = true;
  addLog(state, 'system', `「${state.enemy.def.name}」被击败！`);
}

function onPlayerDefeated(state: BattleState): void {
  state.battleOver = true;
  state.victory = false;
  addLog(state, 'system', '林薇倒下了……');
}

// ------------------------------------------------------------
// 出牌（设定 3.2）
// ------------------------------------------------------------
export function playCard(state: BattleState, uid: string): boolean {
  const p = state.player;
  const card = p.hand.find(c => c.uid === uid);
  if (!card || !card.playable) return false;

  // abandon（单词牌）必须优先打出：手里有它时只能先打它
  if (card.id !== 'danci' && p.hand.some(c => c.id === 'danci')) return false;

  // 元素锁：只能出含某字根的牌，或基础字根牌，或基础动作牌（打/盾/砍/斩/墙/烧/易/势不受锁限制）
  if (state.elementLock) {
    const comps = card.components ?? [];
    const isBasicRadical = card.type === 'radical';
    const isActionCard = ['da','dun','kan','zhan','qiang','shao','yi','shi'].includes(card.id);
    if (!comps.includes(state.elementLock) && card.id !== state.elementLock && !isBasicRadical && !isActionCard) return false;
  }
  // 锟斤拷限制出牌数
  if (state.maxPlaysThisTurn != null && state.playsThisTurn >= state.maxPlaysThisTurn) return false;
  // 能量检查（诅咒 abandon 必须优先打出，也需花 1 费）
  if (card.cost > p.energy) return false;

  p.energy -= card.cost;
  state.playsThisTurn++;

  // 孔丙巳：每回合第一张牌无效（扣能量但不结算效果）
  if (state.enemy.def.passiveKey === 'discardFirst' && !state.discardFirstUsed) {
    state.discardFirstUsed = true;
    addLog(state, 'system', `「孔丙巳」废掉你的第一张牌「${card.char}」（扣${card.cost}能量，效果不生效）`);
  } else {
    const times = state.echoActive ? 2 : 1;
    state.echoActive = false;
    for (let i = 0; i < times; i++) applyCardEffects(state, card);
    addLog(state, 'player', `出牌「${card.char}」（${card.cost}费）${times > 1 ? ' ×回声' : ''}`);
  }

  // 移出手牌；咬文嚼字开启后所有牌进消耗堆
  const idx = p.hand.findIndex(c => c.uid === uid);
  if (idx >= 0) p.hand.splice(idx, 1);
  if (card.effects?.exhaust || state.exhaustOnPlay) p.exhaustPile.push(card);
  else p.discardPile.push(card);

  onPlayerAction(state);
  return true;
}

/** 结算卡牌效果 */
function applyCardEffects(state: BattleState, card: CardInstance): void {
  const e = card.effects;
  if (!e) return;
  const p = state.player;
  const enemy = state.enemy;

  if (e.damage) {
    const hits = e.hits ?? 1;
    for (let i = 0; i < hits; i++) dealDamage(state, e.damage, e.decay ?? 0);
  }
  if (e.block) p.block += e.block;
  if (e.heal) p.hp = Math.min(p.maxHp, p.hp + e.heal);
  // 屋檐了：手牌中有它时，卡牌触发的抽牌无效（能量在 playCard 已扣）
  if (e.draw && !state.noDraw) drawCards(state, e.draw);
  if (e.energy) {
    if (!state.noEnergy) p.energy += e.energy;
  }
  if (e.burn) enemy.burn += e.burn;
  if (e.vulnerable) enemy.vulnerable += e.vulnerable;
  if (e.strength) p.strength += e.strength;

  // 啬：打出后本回合未打出的手牌全部保留到下回合
  if (e.retain) state.retainAllTurn = true;

  // 特殊效果
  if (e.special) applySpecial(state, card, e.special);
}

/** 特殊效果分发 */
function applySpecial(state: BattleState, card: CardInstance, special: string): void {
  const p = state.player;
  switch (special) {
    case 'immune': p.immuneTurn = true; break;
    case 'reduceDamageHalf': p.reducePct = Math.max(p.reducePct, 50); break;
    case 'reduceDamage25': p.reducePct = Math.max(p.reducePct, 25); break;
    case 'retainOneHp': p.retainOneHp = true; break;
    case 'maxHpUp': p.maxHp += 3; break;
    case 'bonusDrawPerTurn': p.bonusDraw += 1; break;
    case 'addFire': addInstances(state, 'huo', 3); break;
    case 'addField': addInstances(state, 'tian', 3); break;
    case 'addWater': addInstances(state, 'shui', 3); break;
    case 'echo': state.echoActive = true; break;
    case 'clearArmor': state.enemy.block = 0; break;
    case 'clearSelfDebuff':
      p.weakenTurns = 0;
      // 清除 Boss/敌人塞入的诅咒牌：屋檐了/力竭了/锟斤拷/啊/abandon（仅这些可被霖消耗）
      const removableCurses = ['wuyan', 'lijie', 'kunjinkao', 'a', 'danci'];
      p.hand = p.hand.filter(c => !removableCurses.includes(c.id));
      state.maxPlaysThisTurn = undefined;
      state.combineLocked = false;
      break;
    case 'woodToForest':
      // 牌组所有「木」变「林」（影响本场 drawPile/discardPile/hand）
      transformEverywhere(state, 'mu', 'lin');
      break;
    case 'copyToDiscard':
      p.discardPile.push({ ...card, uid: nextUid() });
      break;
    case 'removeHand':
    case 'copyHand':
      // 交互类：标记待选目标，由 UI 控制器进入选目标模式
      state.pendingTarget = special;
      break;
    case 'randomAttackPlay': {
      // 随机获得一张攻击牌，先入手（可见），再立即免费打出
      const attackIds = getAttackCardIds();
      if (attackIds.length > 0) {
        const id = attackIds[Math.floor(Math.random() * attackIds.length)];
        const inst = makeInstance(id);
        p.hand.push(inst);              // 先入手让玩家看到是哪张
        applyCardEffects(state, inst);   // 立即结算效果
        // 打出后移出手牌
        p.hand = p.hand.filter(c => c.uid !== inst.uid);
        if (inst.effects?.exhaust || state.exhaustOnPlay) p.exhaustPile.push(inst);
        else p.discardPile.push(inst);
      }
      break;
    }
    case 'stoneAttackHand':
      // 手牌攻击牌化石，本场持续
      state.stoneAttackActive = true;
      p.hand = p.hand.map(c => c.type === 'attack' ? makeInstance('shih') : c);
      break;
    case 'noDraw':
    case 'noEnergy':
    case 'mustPlayFirst':
    case 'kunjinkao':
      // 诅咒牌的 onDraw / 持续效果在 startPlayerTurn / onDrawCard / playCard 中处理
      break;
    default:
      console.warn('[battle] 未实现的特殊效果:', special);
  }
}

/** 往手牌加 n 张某 id 牌 */
function addInstances(state: BattleState, id: string, n: number): void {
  for (let i = 0; i < n; i++) state.player.hand.push(makeInstance(id));
}

/** 把本场所有某 id 牌变成另一 id */
function transformEverywhere(state: BattleState, fromId: string, toId: string): void {
  const p = state.player;
  const transform = (c: CardInstance): CardInstance =>
    c.id === fromId ? { ...makeInstance(toId) } : c;
  p.drawPile = p.drawPile.map(transform);
  p.discardPile = p.discardPile.map(transform);
  p.hand = p.hand.map(transform);
}

// ------------------------------------------------------------
// 拆字（设定 3.2）：把有 components 的复合字拆成字根牌入手，不回能量
// ------------------------------------------------------------
export function deconstruct(state: BattleState, uid: string): boolean {
  const p = state.player;
  const idx = p.hand.findIndex(c => c.uid === uid);
  if (idx < 0) return false;
  const card = p.hand[idx];
  if (!card.components || card.components.length === 0) return false;
  p.hand.splice(idx, 1);
  p.exhaustPile.push(card);
  for (const compId of card.components) p.hand.push(makeInstance(compId));
  addLog(state, 'player', `拆字「${card.char}」→ ${card.components!.map(id => getCard(id).char).join('+')}`);
  onPlayerAction(state);
  return true;
}

// ------------------------------------------------------------
// 合字（设定 3.2）：选两张可合字根，查表得产物
// 合成动作本身不消耗能量（费用体现在产物的 cost 上，打出时支付）
// ------------------------------------------------------------
export function combine(state: BattleState, uidA: string, uidB: string): boolean {
  const p = state.player;
  const a = p.hand.find(c => c.uid === uidA);
  const b = p.hand.find(c => c.uid === uidB);
  if (!a || !b) return false;
  if (state.combineLocked) return false;
  // 可合字根由合字表推导
  if (!COMBINABLE_IDS.has(a.id) || !COMBINABLE_IDS.has(b.id)) return false;

  const productId = lookupCombine(a.id, b.id);
  if (!productId) return false;

  // 合成免费：不扣能量
  // 移出两张原料
  p.hand = p.hand.filter(c => c.uid !== uidA && c.uid !== uidB);
  p.hand.push(makeInstance(productId));
  addLog(state, 'player', `合字「${a.char}」+「${b.char}」→「${getCard(productId).char}」`);
  onPlayerAction(state);
  return true;
}

/** 判断两张手牌是否可合 */
export function canCombine(state: BattleState, uidA: string, uidB: string): boolean {
  const p = state.player;
  const a = p.hand.find(c => c.uid === uidA);
  const b = p.hand.find(c => c.uid === uidB);
  if (!a || !b || state.combineLocked) return false;
  if (!COMBINABLE_IDS.has(a.id) || !COMBINABLE_IDS.has(b.id)) return false;
  return !!lookupCombine(a.id, b.id);
}

// ------------------------------------------------------------
// 结束玩家回合 → 敌人回合（设定 3.1 步骤3）
// ------------------------------------------------------------
export function endPlayerTurn(state: BattleState): void {
  if (!state.playerTurn || state.battleOver) return;
  state.playerTurn = false;
  // 未打出的手牌：啬生效时全部保留，否则只保留自身带 retain 的牌
  const p = state.player;
  const keep: CardInstance[] = [];
  const drop: CardInstance[] = [];
  for (const c of p.hand) (state.retainAllTurn || c.effects?.retain ? keep : drop).push(c);
  for (const c of drop) p.discardPile.push(c);
  p.hand = keep;
  if (drop.length) addLog(state, 'player', `结束回合，弃 ${drop.length} 张手牌`);
  else addLog(state, 'player', '结束回合');

  runEnemyTurn(state);
}

/** 敌人回合结算 */
export function runEnemyTurn(state: BattleState): void {
  const e = state.enemy;
  if (state.battleOver) return;

  // 1. 敌人护甲：孔丙巳递减护甲，其余清零
  if (e.def.passiveKey === 'discardFirst' && e.decayArmorBase != null) {
    e.decayArmorTurn = (e.decayArmorTurn ?? 0) + 1;
    e.block = Math.max(0, e.decayArmorBase - e.decayArmorTurn);
  } else {
    e.block = 0;
  }
  // 2. 结算燃烧
  if (e.burn > 0) {
    const burnDmg = e.burn;
    e.hp -= e.burn;
    e.burn = Math.max(0, e.burn - 1);
    addLog(state, 'system', `「${e.def.name}」燃烧结算 -${burnDmg}（剩余燃烧 ${e.burn}）`);
    if (e.hp <= 0) { e.hp = 0; onEnemyDefeated(state); return; }
  }
  if (state.battleOver) return;

  // 3. 清除上一回合的元素锁 / 封合字（敌人在此之后设置的新锁对玩家下回合生效）
  state.elementLock = undefined;
  state.combineLocked = false;
  // 4. 按意图执行
  executeEnemyIntent(state);

  // 4. 叠被动（递减护甲等）—— 见 executeEnemyIntent 内
  // 5. 易伤 -1
  if (e.vulnerable > 0) e.vulnerable -= 1;

  if (state.battleOver) return;

  // 推进意图指针
  e.intentIndex = (e.intentIndex + 1) % e.def.intents.length;
  state.turn += 1;
  startPlayerTurn(state);
}

/** 执行敌人当前意图 */
function executeEnemyIntent(state: BattleState): void {
  const e = state.enemy;
  const intent = e.def.intents[e.intentIndex % e.def.intents.length];
  const p = state.player;
  switch (intent.type) {
    case 'attack': {
      // 咬文嚼字：开启出牌即消耗
      if (intent.special === 'enableExhaustOnPlay') {
        state.exhaustOnPlay = true;
        addLog(state, 'enemy', `「${e.def.name}」开启咬文嚼字（你出牌即消耗）`);
      }
      // 朱八八：随机元素锁（火/木/水）
      if (intent.lockElement === 'random') {
        state.elementLock = (['huo', 'mu', 'shui'] as const)[Math.floor(Math.random() * 3)];
        addLog(state, 'enemy', `「${e.def.name}」锁元素：${getCard(state.elementLock).char}`);
      }
      // 蚌萧店集马：先加力量 5 再多段攻击
      if (intent.special === 'buffThenMulti') {
        e.strength += 5;
        addLog(state, 'enemy', `「${e.def.name}」力量 +5（当前 ${e.strength}）`);
      }
      const hits = intent.hits ?? 1;
      const hpBefore = p.hp;
      for (let i = 0; i < hits; i++) {
        if (state.battleOver) break;
        // Boss 剧情杀：持有「修辞立其诚」时 999 → 10
        let raw = intent.value! + e.strength;
        if (intent.lethal && p.relics.includes('xiuci')) raw = 10;
        takeDamage(state, raw, intent.drainMaxHp ?? 0);
      }
      const dmgDealt = hpBefore - p.hp;
      addLog(state, 'enemy', `「${e.def.name}」攻击 ${intent.value!}${hits > 1 ? `×${hits}` : ''}${intent.lethal ? '(剧情杀)' : ''} → 你 -${dmgDealt}${intent.drainMaxHp ? `（削上限${intent.drainMaxHp}）` : ''}`);
      // 攻击附带弱化
      if (intent.debuff === 'weaken') {
        p.weakenTurns += 1;
        addLog(state, 'enemy', `你被弱化 ${p.weakenTurns} 回合`);
      }
      break;
    }
    case 'block':
      e.block += intent.value!;
      addLog(state, 'enemy', `「${e.def.name}」护甲 +${intent.value!}（当前 ${e.block}）`);
      // 蚌萧店集马：封合字
      if (intent.special === 'sealCombine') {
        state.combineLocked = true;
        addLog(state, 'enemy', `「${e.def.name}」封合字`);
      }
      break;
    case 'buff':
      if (intent.special === 'addStrength') {
        e.strength += intent.value ?? 0;
        addLog(state, 'enemy', `「${e.def.name}」力量 +${intent.value ?? 0}（当前 ${e.strength}）`);
      }
      break;
    case 'heal':
      e.hp = Math.min(e.def.hp, e.hp + (intent.value ?? 0));
      addLog(state, 'enemy', `「${e.def.name}」回血 ${intent.value ?? 0}（HP ${e.hp}/${e.def.hp}）`);
      break;
    case 'debuff':
      if (intent.curse) {
        // curse: 'random' 时从屋檐了/力竭了中随机选一张
        const curseId = intent.curse === 'random'
          ? (['wuyan', 'lijie'] as const)[Math.floor(Math.random() * 2)]
          : intent.curse;
        if (intent.special === 'shuffleCurse') {
          p.drawPile.unshift(makeInstance(curseId));
          addLog(state, 'enemy', `「${e.def.name}」往抽牌堆塞「${getCard(curseId).char}」`);
        } else if (intent.special === 'addCurseToHand') {
          p.hand.push(makeInstance(curseId));
          addLog(state, 'enemy', `「${e.def.name}」往你手里塞「${getCard(curseId).char}」`);
        }
      }
      if (intent.debuff === 'weaken') {
        p.weakenTurns += 1;
        addLog(state, 'enemy', `你被弱化 ${p.weakenTurns} 回合`);
      }
      // 蚌萧店集马：散手牌
      if (intent.special === 'scatterHand') {
        handleEnemySpecial(state, 'scatterHand');
        addLog(state, 'enemy', `「${e.def.name}」散手牌（消耗你2张手牌）`);
      }
      break;
    case 'special':
      handleEnemySpecial(state, intent.special);
      break;
  }
}

/** 敌人特殊意图 */
function handleEnemySpecial(state: BattleState, special?: string): void {
  const p = state.player;
  switch (special) {
    case 'aphasia': {
      // 失语症：手牌变「啊」；道具「文心雕龙」仅变 1 张
      const hasWenxin = p.relics.includes('wenxin');
      const limit = hasWenxin ? 1 : p.hand.length;
      for (let i = 0; i < limit; i++) {
        if (p.hand[i]) p.hand[i] = makeInstance('a');
      }
      state.enemy.aphasiaActive = true;
      addLog(state, 'enemy', `「${state.enemy.def.name}」失语症：${limit}张手牌变「啊」${hasWenxin ? '（文心雕龙减免）' : ''}`);
      break;
    }
    case 'scatterHand': {
      // 随机消耗玩家 2 张手牌
      const idxs: number[] = [];
      for (let i = 0; i < 2 && p.hand.length - idxs.length > 0; i++) {
        let idx = Math.floor(Math.random() * p.hand.length);
        while (idxs.includes(idx)) idx = (idx + 1) % p.hand.length;
        idxs.push(idx);
      }
      idxs.sort((a, b) => b - a);
      for (const idx of idxs) {
        const [c] = p.hand.splice(idx, 1);
        p.exhaustPile.push(c);
      }
      break;
    }
    case 'sealCombine':
      state.combineLocked = true;
      break;
    default:
      break;
  }
}

// ------------------------------------------------------------
// 当前敌人意图（供 UI 显示）
// ------------------------------------------------------------
export function currentIntent(state: BattleState) {
  const e = state.enemy;
  return e.def.intents[e.intentIndex % e.def.intents.length];
}

// ------------------------------------------------------------
// 玩家行动后处理（binary 被动：每 5 次行动塞 1 张锟斤拷）
// 出牌 / 拆字 / 合字各算一次动作
// ------------------------------------------------------------
function onPlayerAction(state: BattleState): void {
  state.actionCount = (state.actionCount ?? 0) + 1;
  if (state.enemy.def.passiveKey === 'binary' && state.actionCount % 5 === 0) {
    state.player.drawPile.unshift(makeInstance('kunjinkao'));
  }
}

// ------------------------------------------------------------
// 锟斤拷效果检测：在手时能量 -1 / 最多出 3 张 / 无法合字
// ------------------------------------------------------------
function checkKunjinkao(state: BattleState): void {
  if (state.kunjinkaoApplied) return;
  const has = state.player.hand.some(c => c.id === 'kunjinkao');
  if (has) {
    state.kunjinkaoApplied = true;
    state.player.energy = Math.max(0, state.player.energy - 1);
    state.maxPlaysThisTurn = 3;
    state.combineLocked = true;
  }
}

// ------------------------------------------------------------
// 屋檐了/力竭了检测：在手则施加 noDraw / noEnergy
// （onDrawCard 抽到时已设，这里处理保留到手牌/起手就在手的情况）
// ------------------------------------------------------------
function checkCurseOnDraw(state: BattleState): void {
  const hand = state.player.hand;
  if (hand.some(c => c.id === 'wuyan')) state.noDraw = true;
  if (hand.some(c => c.id === 'lijie')) state.noEnergy = true;
}

// ------------------------------------------------------------
// 交互类卡牌：目标解析（勿 removeHand / 相 copyHand）
// ------------------------------------------------------------
export function resolveTarget(state: BattleState, targetUid: string): boolean {
  const p = state.player;
  const target = p.hand.find(c => c.uid === targetUid);
  if (!target || !state.pendingTarget) return false;
  const special = state.pendingTarget;
  state.pendingTarget = undefined;
  switch (special) {
    case 'removeHand':
      p.hand = p.hand.filter(c => c.uid !== targetUid);
      p.exhaustPile.push(target);
      break;
    case 'copyHand':
      p.hand.push(makeInstance(target.id));
      break;
  }
  return true;
}

/** 攻击牌 id 列表（执-随机攻击牌用） */
function getAttackCardIds(): string[] {
  return Object.values(CARDS)
    .filter(c => c.type === 'attack' && c.playable && !c.curse)
    .map(c => c.id);
}
