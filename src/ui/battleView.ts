// ============================================================
// battleView.ts —— 战斗屏纯渲染（不绑事件，只产出 DOM）
// ============================================================
import type { BattleState, CardInstance, EnemyIntent } from '../data/types';
import { el, div, span } from './dom';
import { currentIntent } from '../battle';
import { getStage } from '../data/enemies';
import { isUnlocked } from '../game';
import { art } from './art';
import { COMBINABLE_IDS } from '../data/cards';

export interface RenderCtx {
  mode: 'play' | 'deconstruct' | 'combine' | 'selectTarget';
  selected: string[]; // 选中的卡牌 uid
  targetHint?: string; // selectTarget 模式提示
  firstEnter?: boolean; // 是否首次进入战斗屏（仅首次播放淡入）
}

/** 渲染整个战斗屏 */
export function renderBattleView(state: BattleState, ctx: RenderCtx): HTMLElement {
  const stage = getStage(state.stageIndex);
  const root = el('div.screen.battle-screen');
  root.classList.add(`theme-${stage.theme}`);
  if (ctx.firstEnter) root.classList.add('screen-enter');

  root.appendChild(renderBackground(stage.theme));
  root.appendChild(renderTopBar(state));

  // 战场区：敌人（右）与玩家（左）左右并列，节省纵向空间
  const field = el('div.battlefield');
  field.appendChild(renderPlayerArea(state));
  field.appendChild(renderEnemyArea(state));
  root.appendChild(field);

  root.appendChild(renderHand(state, ctx));
  root.appendChild(renderActionBar(ctx));

  return root;
}

// ---- 战斗背景图（找不到回退 CSS 底色） ----
function renderBackground(theme: 'cyber' | 'ancient' | 'boss'): HTMLElement {
  const bg = el('div.battle-bg');
  const key = theme === 'cyber' ? 'bg-cyber' : theme === 'ancient' ? 'bg-ancient' : null;
  if (key) {
    const url = art(key);
    if (url) bg.style.backgroundImage = `url(${url})`;
  }
  // boss 关 key 为 null：不设背景图，由 .theme-boss 底色兜底
  return bg;
}

// ---- 顶部条 ----
function renderTopBar(state: BattleState): HTMLElement {
  const stage = getStage(state.stageIndex);
  return div('battle-topbar', [
    span('tb-stage', `第 ${state.stageIndex} 关 · ${stage.type}`),
    span('tb-turn', `回合 ${state.turn}`),
    el('button.btn', { text: '怪物', 'data-action': 'enemyInfo' }),
    el('button.btn', { text: '静音', 'data-action': 'mute' }),
  ]);
}

// ---- 敌人区 ----
function renderEnemyArea(state: BattleState): HTMLElement {
  const e = state.enemy;
  const area = el('div.enemy-area');

  // 敌人立绘：普通敌 enemy-<id>；Boss 第一形态 boss-1，复活后 boss-2；找不到则不显示
  const artKey = e.def.isBoss
    ? (e.revived ? 'boss-2' : 'boss-1')
    : `enemy-${e.def.id}`;
  const spriteUrl = art(artKey);
  if (spriteUrl) {
    const sprite = el('div.art-sprite.art-enemy');
    sprite.style.backgroundImage = `url(${spriteUrl})`;
    area.appendChild(sprite);
  }

  area.appendChild(div('enemy-name', [e.def.name]));

  const hpBar = el('div.hp-bar');
  const hpFill = el('div.hp-fill');
  hpFill.style.width = `${Math.max(0, (e.hp / e.def.hp) * 100)}%`;
  hpBar.appendChild(hpFill);
  hpBar.appendChild(span('hp-text', `${e.hp} / ${e.def.hp}`));
  area.appendChild(hpBar);

  const stats: string[] = [];
  if (e.block) stats.push(`护甲 ${e.block}`);
  if (e.strength) stats.push(`力量 ${e.strength}`);
  if (e.vulnerable) stats.push(`易伤 ${e.vulnerable}`);
  if (e.burn) stats.push(`燃烧 ${e.burn}`);
  if (stats.length) area.appendChild(div('enemy-stats', [stats.join('  ·  ')]));

  // 意图
  const intent = currentIntent(state);
  area.appendChild(renderIntent(e.hideIntent, intent));

  return area;
}

function renderIntent(hidden: boolean, intent: EnemyIntent | undefined): HTMLElement {
  const box = el('div.enemy-intent');
  if (hidden || !intent) {
    box.appendChild(span('intent-unknown', '意图不可知 ?'));
    return box;
  }
  // 基础标签
  const label: Record<string, string> = {
    attack: '攻', block: '甲', buff: '强', debuff: '弱', heal: '回', special: '特',
  };
  let text = label[intent.type] ?? intent.type;

  // 带诅咒的 debuff 显示"塞"而非"弱"（如梗塞屋檐了入抽牌堆）
  if (intent.type === 'debuff' && intent.curse) {
    text = '塞';
  }
  // 蚌萧店集马：散手牌
  if (intent.type === 'debuff' && intent.special === 'scatterHand') {
    text = '散';
  }

  if (intent.type === 'attack' && intent.value != null) {
    const hits = intent.hits ?? 1;
    text = `攻 ${intent.value}${hits > 1 ? `×${hits}` : ''}`;
  } else if (intent.value != null) {
    text = `${text} ${intent.value}`;
  }
  box.appendChild(span(`intent-${intent.type}`, text));
  return box;
}

// ---- 玩家状态条 ----
function renderPlayerArea(state: BattleState): HTMLElement {
  const p = state.player;
  const area = el('div.player-area');

  // 玩家立绘（林薇）；找不到则不显示
  const playerUrl = art('player');
  if (playerUrl) {
    const sprite = el('div.art-sprite.art-player');
    sprite.style.backgroundImage = `url(${playerUrl})`;
    area.appendChild(sprite);
  }

  const hpBar = el('div.hp-bar');
  const hpFill = el('div.hp-fill');
  hpFill.style.width = `${Math.max(0, (p.hp / p.maxHp) * 100)}%`;
  hpBar.appendChild(hpFill);
  hpBar.appendChild(span('hp-text', `${p.hp} / ${p.maxHp}`));
  area.appendChild(hpBar);

  const stats: string[] = [];
  stats.push(`护甲 ${p.block}`);
  stats.push(`能量 ${p.energy}`);
  if (p.strength) stats.push(`力量 ${p.strength}`);
  if (p.weakenTurns) stats.push(`弱化 ${p.weakenTurns}`);
  if (state.elementLock) stats.push(`元素锁:${state.elementLock}`);
  if (state.echoActive) stats.push('回声');
  if (state.noDraw) stats.push('屋檐了');
  if (state.stoneAttackActive) stats.push('石化');
  area.appendChild(div('player-stats', [stats.join('  ·  ')]));

  return area;
}

// ---- 手牌 ----
function renderHand(state: BattleState, ctx: RenderCtx): HTMLElement {
  const wrap = el('div.hand-area');
  const p = state.player;
  // 抽牌堆 / 弃牌堆计数
  wrap.appendChild(div('piles', [
    span('pile', `抽 ${p.drawPile.length}`),
    span('pile', `弃 ${p.discardPile.length}`),
    span('pile', `消 ${p.exhaustPile.length}`),
  ]));

  const hand = el('div.hand');
  for (const card of p.hand) {
    hand.appendChild(renderCard(state, card, ctx));
  }
  wrap.appendChild(hand);
  return wrap;
}

function renderCard(state: BattleState, card: CardInstance, ctx: RenderCtx): HTMLElement {
  const p = state.player;
  const selected = ctx.selected.includes(card.uid);

  // 是否可操作
  let disabled = false;
  if (ctx.mode === 'play') {
    if (!card.playable) disabled = true;
    else if (card.cost > p.energy) disabled = true;
    else if (state.elementLock) {
      const comps = card.components ?? [];
      const isBasicRadical = card.type === 'radical';
      const isActionCard = ['da','dun','kan','zhan','qiang','shao','yi','shi'].includes(card.id);
      if (!comps.includes(state.elementLock) && card.id !== state.elementLock && !isBasicRadical && !isActionCard) disabled = true;
    } else if (state.maxPlaysThisTurn != null && state.playsThisTurn >= state.maxPlaysThisTurn) {
      disabled = true;
    }
  } else if (ctx.mode === 'deconstruct') {
    if (!card.components || card.components.length === 0) disabled = true;
  } else if (ctx.mode === 'combine') {
    // 可合字根由合字表推导：id 在 COMBINABLE_IDS 中才可选为原料
    if (!COMBINABLE_IDS.has(card.id)) disabled = true;
  } else if (ctx.mode === 'selectTarget') {
    disabled = false; // 所有手牌均可作为目标
  }

  const node = el('div.card', null, [
    el('div.card-cost', { text: String(card.cost) }),
    div('card-char', [card.char]),
    div('card-type', [card.type]),
    div('card-desc', [card.description]),
  ]);
  node.setAttribute('data-uid', card.uid);
  node.classList.add(`card-${card.type}`);
  if (card.curse) node.classList.add('card-curse');
  // 多字卡牌（屋檐了/力竭了/锟斤拷/abandon）字号缩小，避免换行
  if (card.char.length > 1) node.classList.add('card-multi-char');
  if (selected) node.classList.add('selected');
  if (disabled) node.classList.add('disabled');
  if (card.effects?.exhaust) node.classList.add('card-exhaust');
  return node;
}

// ---- 操作栏 ----
function renderActionBar(ctx: RenderCtx): HTMLElement {
  const bar = el('div.action-bar');

  const endBtn = el('button.btn.btn-primary', { text: '结束回合', 'data-action': 'endTurn' });
  bar.appendChild(endBtn);

  if (isUnlocked('deconstruct')) {
    const deBtn = el('button.btn', { text: ctx.mode === 'deconstruct' ? '拆字中…' : '拆字', 'data-action': 'modeDeconstruct' });
    if (ctx.mode === 'deconstruct') deBtn.classList.add('active');
    bar.appendChild(deBtn);
  }
  if (isUnlocked('combine')) {
    const coBtn = el('button.btn', { text: ctx.mode === 'combine' ? `合字(${ctx.selected.length}/2)` : '合字', 'data-action': 'modeCombine' });
    if (ctx.mode === 'combine') coBtn.classList.add('active');
    bar.appendChild(coBtn);
  }

  bar.appendChild(el('button.btn', { text: '牌组', 'data-action': 'deck' }));
  bar.appendChild(el('button.btn', { text: '字典', 'data-action': 'codex' }));
  bar.appendChild(el('button.btn', { text: '日志', 'data-action': 'log' }));

  // 模式提示
  if (ctx.mode === 'deconstruct') bar.appendChild(span('mode-hint', '选择一张可拆的字'));
  else if (ctx.mode === 'combine') bar.appendChild(span('mode-hint', '选择两张可合的字根'));
  else if (ctx.mode === 'selectTarget') {
    bar.appendChild(span('mode-hint', ctx.targetHint ?? '选择一张手牌作为目标'));
    bar.appendChild(el('button.btn', { text: '取消', 'data-action': 'cancelTarget' }));
  }

  return bar;
}
