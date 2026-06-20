// ============================================================
// battle.ts (ui) —— 战斗屏控制器（事件委托 + 调引擎）
// ============================================================
import type { ScreenFactory, BattleState } from '../data/types';
import {
  createBattle, playCard, deconstruct, combine, endPlayerTurn, canCombine,
  resolveTarget,
} from '../battle';
import { run, isUnlocked } from '../game';
import { renderBattleView, type RenderCtx } from './battleView';
import { on, el } from './dom';
import { show } from './screens';
import { getStage } from '../data/enemies';
import { openDeckView } from './deckView';
import { openCodexView } from './codexView';
import { openEnemyInfo } from './enemyInfo';
import { openLogView } from './logView';
import { playBgm, toggleMute } from './audio';

let state: BattleState | null = null;
let ctx: RenderCtx = { mode: 'play', selected: [], firstEnter: true };
let appRoot: HTMLElement | null = null;
// 上一帧血量快照，用于检测掉血并触发立绘抖动
let preEnemyHp = 0;
let prePlayerHp = 0;

export const battleScreen: ScreenFactory = (params) => {
  const stageIndex = params?.stageIndex ?? run.stageIndex;
  state = createBattle(stageIndex, run.deckIds, run.relics, run.hp, run.maxHp);
  ctx = { mode: 'play', selected: [], firstEnter: true };
  preEnemyHp = state.enemy.hp;
  prePlayerHp = state.player.hp;
  // 进入战斗：按关卡切换 BGM
  playBgm(bgmForStage(stageIndex));
  return render();
};

/** 按关卡选择战斗 BGM */
function bgmForStage(stageIndex: number): string {
  const stage = getStage(stageIndex);
  const id = stage.enemyId;
  if (id === 'kongxuwu') return 'bgm-boss';      // 最终 Boss
  if (id === 'binary') return 'bgm-binary';      // 精英 1001011 专属
  if (id === 'bxdjm') return 'bgm-bxdjm';        // 精英 蚌萧店集马 专属
  return stage.theme === 'cyber' ? 'bgm-cyber' : 'bgm-ancient';
}

function render(): HTMLElement {
  if (!state) throw new Error('battle state 未初始化');
  const root = renderBattleView(state, ctx);
  appRoot = root;
  // 仅首次进入播放淡入；重渲染不再播放
  ctx.firstEnter = false;
  on(root, 'click', onClick);
  return root;
}

function rerender(): void {
  const old = appRoot;
  if (!old?.parentElement) return;
  const parent = old.parentElement;
  ctx.firstEnter = false; // 重渲染不播淡入
  const fresh = render();          // render() 内部会把 appRoot 指向 fresh
  parent.replaceChild(fresh, old); // 用旧节点 old 作替换目标
}

function onClick(ev: Event): void {
  const target = (ev.target as HTMLElement).closest<HTMLElement>('[data-action], .card');
  if (!target) return;

  if (target.classList.contains('card')) {
    handleCardClick(target.getAttribute('data-uid') ?? '');
    return;
  }

  const action = target.getAttribute('data-action');
  switch (action) {
    case 'endTurn':
      doEndTurn();
      break;
    case 'modeDeconstruct':
      ctx = { mode: ctx.mode === 'deconstruct' ? 'play' : 'deconstruct', selected: [] };
      rerender();
      break;
    case 'modeCombine':
      ctx = { mode: ctx.mode === 'combine' ? 'play' : 'combine', selected: [] };
      rerender();
      break;
    case 'deck':
      openDeckView(state!);
      break;
    case 'codex':
      openCodexView();
      break;
    case 'enemyInfo':
      openEnemyInfo(state!.enemy.def.id);
      break;
    case 'log':
      openLogView(state!);
      break;
    case 'mute':
      toggleMute();
      break;
    case 'cancelTarget':
      if (state) state.pendingTarget = undefined;
      ctx = { mode: 'play', selected: [] };
      rerender();
      break;
  }
}

function handleCardClick(uid: string): void {
  if (!state || state.battleOver) return;
  const card = state.player.hand.find(c => c.uid === uid);
  if (!card) return;

  if (ctx.mode === 'selectTarget') {
    // 选目标：勿 removeHand / 相 copyHand
    if (resolveTarget(state, uid)) {
      ctx = { mode: 'play', selected: [] };
      afterAction();
    }
    return;
  }

  if (ctx.mode === 'play') {
    snapshot();
    if (playCard(state, uid)) {
      // 打出后若有待选目标效果（勿/相），进入选目标模式
      if (state.pendingTarget) {
        ctx = {
          mode: 'selectTarget',
          selected: [],
          targetHint: state.pendingTarget === 'removeHand'
            ? '选择一张手牌消耗掉'
            : '选择一张手牌复制',
        };
        rerender();
      } else {
        afterAction();
      }
    }
  } else if (ctx.mode === 'deconstruct') {
    if (isUnlocked('deconstruct') && deconstruct(state, uid)) {
      ctx = { mode: 'play', selected: [] };
      afterAction();
    }
  } else if (ctx.mode === 'combine') {
    if (!isUnlocked('combine')) return;
    if (ctx.selected.includes(uid)) {
      ctx.selected = ctx.selected.filter(u => u !== uid);
      rerender();
      return;
    }
    if (ctx.selected.length === 0) {
      ctx.selected = [uid];
      rerender();
      return;
    }
    const a = ctx.selected[0];
    if (a === uid) return;
    if (canCombine(state, a, uid)) {
      combine(state, a, uid);
      ctx = { mode: 'play', selected: [] };
      afterAction();
    } else {
      // 不可合，替换选择
      ctx.selected = [uid];
      rerender();
    }
  }
}

function doEndTurn(): void {
  if (!state || state.battleOver || !state.playerTurn) return;
  snapshot();
  endPlayerTurn(state);
  afterAction();
}

/** 记录行动前血量快照 */
function snapshot(): void {
  if (!state) return;
  preEnemyHp = state.enemy.hp;
  prePlayerHp = state.player.hp;
}

/** 每次行动后：检查胜负并重渲染，再触发立绘抖动 / Boss 复活白光 */
function afterAction(): void {
  if (!state) return;
  if (state.battleOver) {
    if (state.victory) {
      // 胜利：把剩余生命存回 run（精英关回满在 applyStageClear 处理）
      run.hp = state.player.hp;
      run.maxHp = state.player.maxHp;
      const stage = getStage(state.stageIndex);
      if (stage.type === 'boss') {
        show('purify', { stageIndex: state.stageIndex });
      } else {
        show('result', { victory: true, stageIndex: state.stageIndex });
      }
    } else {
      show('result', { victory: false, stageIndex: state.stageIndex });
    }
    return;
  }
  rerender();
  // Boss 复活：全屏白光闪（立绘已在 renderBattleView 按 revived 切 boss-2）
  if (state.bossRevivedFlash) {
    state.bossRevivedFlash = false;
    flashWhite();
  }
  // 掉血抖动
  if (state.enemy.hp < preEnemyHp) shake('.art-enemy');
  if (state.player.hp < prePlayerHp) shake('.art-player');
}

/** 给元素加抖动 class，动画结束移除 */
function shake(selector: string): void {
  const node = appRoot?.querySelector<HTMLElement>(selector);
  if (!node) return;
  node.classList.remove('shake');
  // 触发重排以重启动画
  void node.offsetWidth;
  node.classList.add('shake');
  node.addEventListener('animationend', () => node.classList.remove('shake'), { once: true });
}

/** Boss 复活全屏白光 */
function flashWhite(): void {
  if (!appRoot) return;
  const flash = el('div.boss-flash');
  appRoot.appendChild(flash);
  flash.addEventListener('animationend', () => flash.remove(), { once: true });
}
