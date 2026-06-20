// ============================================================
// result.ts —— 结算屏（胜利 / 失败）
// ============================================================
import type { ScreenFactory } from '../data/types';
import { el, div, on } from './dom';
import { show } from './screens';
import { getStage } from '../data/enemies';
import { run } from '../game';
import { ENDING } from '../data/story';

export const resultScreen: ScreenFactory = (params: { victory: boolean; stageIndex: number }) => {
  const victory = params?.victory ?? false;
  const stageIndex = params?.stageIndex ?? run.stageIndex;
  const stage = getStage(stageIndex);
  const isBoss = stage.type === 'boss';

  // 失败：回标题前先切到标题曲（点「回到标题」时 title 屏会再 playBgm，此处无需重复）
  // 胜利 Boss：保持静默，等 purify/ending 接管

  const root = el('div.screen.result-screen');
  root.classList.add(victory ? 'result-victory' : 'result-defeat');

  root.appendChild(div('result-title', [victory ? '胜利' : '失败']));
  root.appendChild(div('result-sub', [
    victory
      ? (isBoss ? '空虚无已被净化。' : `第 ${stageIndex} 关 · ${enemyName(stage.enemyId)} 已被击败。`)
      : `林薇倒在了第 ${stageIndex} 关……`,
  ]));

  const actions = div('result-actions');

  if (victory) {
    if (isBoss) {
      // 通关 → 结局
      const btn = el('button.btn.btn-primary', { text: '见证结局' });
      on(btn, 'click', () => show('story', ENDING));
      actions.appendChild(btn);
    } else if (stage.type === 'boss') {
      // 不会进入：Boss 已由上面处理
    } else {
      // 普通 / 精英 → 奖励或正字
      const btn = el('button.btn.btn-primary', { text: '领取奖励' });
      on(btn, 'click', () => show('reward', { stageIndex }));
      actions.appendChild(btn);
    }
  } else {
    const btn = el('button.btn.btn-primary', { text: '回到标题' });
    on(btn, 'click', () => show('title'));
    actions.appendChild(btn);
  }

  root.appendChild(actions);
  return root;
};

function enemyName(id: string): string {
  return id; // 简化：用 id；UI 层可换为敌人名
}
