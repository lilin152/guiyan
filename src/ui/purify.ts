// ============================================================
// purify.ts —— 「正字」过场屏（Boss 击败后）
// ============================================================
import type { ScreenFactory } from '../data/types';
import { el, div, on } from './dom';
import { show } from './screens';
import { getEnemy } from '../data/enemies';
import { run, applyStageClear, nextStageIndex, hasNextStage } from '../game';
import { stopBgm } from './audio';

export const purifyScreen: ScreenFactory = (params: { stageIndex: number }) => {
  const stageIndex = params?.stageIndex ?? run.stageIndex;
  // Boss 清关结算（解锁/道具，Boss 关通常无）
  applyStageClear(stageIndex);
  // Boss 战结束：淡出 boss 战斗曲（结局过场会播 bgm-ending）
  stopBgm();

  const enemy = getEnemy('kongxuwu');
  const purify = enemy.purify ?? { to: '达', line: '辞，达而已矣。' };

  const root = el('div.screen.purify-screen');

  root.appendChild(div('purify-before', [enemy.name]));

  const glyph = el('div.purify-glyph');
  glyph.textContent = enemy.name;
  glyph.classList.add('animate__animated', 'animate__fadeOut');
  root.appendChild(glyph);

  const to = el('div.purify-to');
  to.textContent = purify.to;
  to.classList.add('animate__animated', 'animate__fadeIn');
  root.appendChild(to);

  root.appendChild(div('purify-line', [purify.line]));

  const btn = el('button.btn.btn-primary', { text: '继续' });
  on(btn, 'click', () => {
    if (hasNextStage()) {
      run.stageIndex = nextStageIndex();
      show('battle', { stageIndex: run.stageIndex });
    } else {
      // 已是最终关，通关结局
      import('../data/story').then(({ ENDING }) => show('story', ENDING));
    }
  });
  root.appendChild(div('purify-actions', [btn]));

  return root;
};
