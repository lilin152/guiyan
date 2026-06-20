// ============================================================
// title.ts —— 标题屏
// ============================================================
import type { ScreenFactory } from '../data/types';
import { el, div, on } from './dom';
import { show } from './screens';
import { startNewRun } from '../game';
import { OPENING } from '../data/story';
import { art } from './art';
import { playBgm, unlockAudio } from './audio';

export const titleScreen: ScreenFactory = () => {
  // 进入标题页：播放 bgm-title（首次可能被自动播放策略阻止，待解锁后播放）
  playBgm('bgm-title');

  const root = el('div.screen.title-screen');

  const bg = el('div.title-bg');
  const bgUrl = art('title');
  if (bgUrl) bg.style.backgroundImage = `url(${bgUrl})`;
  root.appendChild(bg);

  // 背景晕染光斑
  root.appendChild(el('div.title-glow'));

  // 主标题
  const logo = el('div.title-logo');
  logo.classList.add('animate__animated', 'animate__fadeInDown');
  const char1 = el('span.title-char'); char1.textContent = '言';
  const char2 = el('span.title-char'); char2.textContent = '归';
  logo.appendChild(char1);
  logo.appendChild(char2);
  root.appendChild(logo);

  // 分隔线
  root.appendChild(el('div.title-divider'));

  // 副标题
  root.appendChild(div('title-subtitle', ['以汉字字形为蓝本的卡牌肉鸽']));

  // 开始按钮
  const startBtn = el('button.btn.btn-primary.title-start', { text: '开始新局' });
  startBtn.classList.add('animate__animated', 'animate__fadeInUp');
  on(startBtn, 'click', () => {
    unlockAudio();
    startNewRun();
    show('story', OPENING);
  });
  root.appendChild(div('title-actions', [startBtn]));

  root.appendChild(div('title-hint', ['点击进入序章']));

  return root;
};
