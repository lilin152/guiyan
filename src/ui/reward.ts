// ============================================================
// reward.ts —— 奖励选卡屏
// 普通关：从 NORMAL_POOL 随机取 3 张，任选 1 张入库（或跳过）
// 精英关：展示 ELITE_POOL 全部，多选可取消，选满 3 张确认才入库
// ============================================================
import type { ScreenFactory } from '../data/types';
import { el, div, on } from './dom';
import { show } from './screens';
import { NORMAL_POOL, ELITE_POOL, getCard } from '../data/cards';
import { getStage } from '../data/enemies';
import { run, applyStageClear, nextStageIndex, isUnlocked } from '../game';
import { openDeckView } from './deckView';

function pickN<T>(pool: T[], n: number): T[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

function renderRewardCard(id: string): HTMLElement {
  const card = getCard(id);
  return el('div.reward-card', null, [
    div('rc-char', [card.char]),
    div('rc-type', [card.type]),
    div('rc-desc', [card.description]),
  ]);
}

export const rewardScreen: ScreenFactory = (params: { stageIndex: number }) => {
  const stageIndex = params?.stageIndex ?? run.stageIndex;
  const stage = getStage(stageIndex);
  // 应用清关解锁与道具
  const clearInfo = applyStageClear(stageIndex);

  const isElite = stage.type === 'elite';
  const root = el('div.screen.reward-screen');
  root.appendChild(div('reward-title', [isElite ? '精英关清关 · 选 3 张入库' : '清关 · 三选一']));

  // 解锁提示：醒目横幅 + 描述
  if (clearInfo.unlock) {
    const banner = el('div.unlock-banner');
    banner.classList.add('animate__animated', 'animate__fadeInDown');
    const desc = unlockDesc(clearInfo.unlock);
    banner.appendChild(div('unlock-label', [`解锁新能力`]));
    banner.appendChild(div('unlock-name', [unlockName(clearInfo.unlock)]));
    banner.appendChild(div('unlock-desc', [desc]));
    root.appendChild(banner);
  }

  if (clearInfo.relic) {
    root.appendChild(div('reward-info', [`获得道具：${relicName(clearInfo.relic)}`]));
  }

  const cardList = el('div.reward-cards');

  const advance = () => {
    run.stageIndex = nextStageIndex();
    show('battle', { stageIndex: run.stageIndex });
  };

  if (isElite) {
    // 精英关：展示 ELITE_POOL 全部，多选可取消，选满 3 张确认才入库
    const ELITE_PICK_TARGET = 3;
    const selected: Set<string> = new Set();

    const counter = el('div.reward-counter');
    counter.textContent = '已选 0 / 3';
    root.appendChild(counter);

    const updateCounter = () => {
      counter.textContent = `已选 ${selected.size} / ${ELITE_PICK_TARGET}`;
      confirmBtn.disabled = selected.size !== ELITE_PICK_TARGET;
      confirmBtn.classList.toggle('btn-primary', selected.size === ELITE_PICK_TARGET);
    };

    for (const id of ELITE_POOL) {
      const cardEl = renderRewardCard(id);
      on(cardEl, 'click', () => {
        if (selected.has(id)) {
          // 取消选择
          selected.delete(id);
          cardEl.classList.remove('picked');
        } else {
          if (selected.size >= ELITE_PICK_TARGET) return; // 未满才可选
          selected.add(id);
          cardEl.classList.add('picked');
        }
        updateCounter();
      });
      cardList.appendChild(cardEl);
    }

    const confirmBtn = el('button.btn', { text: '确认入库' }) as HTMLButtonElement;
    confirmBtn.disabled = true;
    on(confirmBtn, 'click', () => {
      if (selected.size !== ELITE_PICK_TARGET) return;
      for (const id of selected) run.deckIds.push(id);
      advance();
    });

    root.appendChild(cardList);
    root.appendChild(div('reward-confirm', [confirmBtn]));
  } else {
    // 普通关：从 NORMAL_POOL 随机取 3 张，任选 1 张入库
    const choices = pickN(NORMAL_POOL, 3);
    for (const id of choices) {
      const cardEl = renderRewardCard(id);
      on(cardEl, 'click', () => {
        run.deckIds.push(id);
        advance();
      });
      cardList.appendChild(cardEl);
    }
    // 跳过
    const skip = el('button.btn.btn-ghost', { text: '跳过' });
    on(skip, 'click', advance);
    root.appendChild(div('reward-skip', [skip]));
    root.appendChild(cardList);
  }

  // 第 7 关解锁精简牌组后：提供移除入口
  if (isUnlocked('simplify')) {
    const simplifyBtn = el('button.btn.btn-ghost', { text: '精简牌组（移除一张）' });
    on(simplifyBtn, 'click', () => openDeckView(undefined, true));
    root.appendChild(div('reward-simplify', [simplifyBtn]));
  }

  return root;
};

function unlockName(key: string): string {
  return ({ combine: '合字', deconstruct: '拆字', simplify: '精简牌组' } as Record<string, string>)[key] ?? key;
}
function unlockDesc(key: string): string {
  return ({
    combine: '选两张可合字根，查合字表得新字。合成免费，产物打出时按字根数计费。',
    deconstruct: '把有成分的复合字拆成字根牌入手。拆字不耗能量。',
    simplify: '可在奖励屏永久移除牌库中的一张卡。',
  } as Record<string, string>)[key] ?? '';
}
function relicName(id: string): string {
  return ({ wenxin: '文心雕龙', xiuci: '修辞立其诚' } as Record<string, string>)[id] ?? id;
}
