// ============================================================
// story.ts —— 过场播放屏（复用于开场 / 结局 / 关卡间）
// 支持 StoryBeat.scenes 分镜式剧情：色调/说话人/立绘 + 逐句播放
// 兼容简单 lines[] 模式
// ============================================================
import type { ScreenFactory, StoryBeat, StoryScene } from '../data/types';
import { el, on, clear } from './dom';
import { show } from './screens';
import { art } from './art';
import { playBgm } from './audio';

export const storyScreen: ScreenFactory = (beat: StoryBeat) => {
  // 结局过场播放 bgm-ending；开场过场保持标题曲不切
  if (beat.id === 'ending') playBgm('bgm-ending');

  const root = el('div.screen.story-screen');

  // 背景层（分镜色调 / 图片背景）
  const bg = el('div.story-bg');
  root.appendChild(bg);

  // 立绘层
  const spriteEl = el('div.story-sprite');
  root.appendChild(spriteEl);

  // 说话人标签
  const speakerEl = el('div.story-speaker');
  root.appendChild(speakerEl);

  // 台词框
  const textBox = el('div.story-text');
  root.appendChild(textBox);

  const hint = el('div.story-hint', { text: '点击继续 ▸' });
  root.appendChild(hint);

  // 统一为「场景 + 句索引」的扁平播放序列
  type Frame = { scene: StoryScene | null; line: string };
  const frames: Frame[] = [];
  if (beat.scenes && beat.scenes.length > 0) {
    for (const scene of beat.scenes) {
      for (const line of scene.lines) frames.push({ scene, line });
    }
  } else if (beat.lines) {
    for (const line of beat.lines) frames.push({ scene: null, line });
  }

  let i = 0;
  let currentScene: StoryScene | null = null;

  const applyScene = (scene: StoryScene | null) => {
    if (scene === currentScene) return;
    currentScene = scene;

    // 色调渐变背景
    if (scene?.tint) {
      bg.style.background = `linear-gradient(180deg, ${scene.tint[0]}, ${scene.tint[1]})`;
      bg.style.backgroundImage = 'none';
    } else {
      const bgUrl = art(beat.art ?? 'story');
      bg.style.background = '';
      if (bgUrl) bg.style.backgroundImage = `url(${bgUrl})`;
    }

    // 立绘
    clear(spriteEl);
    if (scene?.sprite) {
      const url = art(scene.sprite);
      if (url) {
        spriteEl.style.backgroundImage = `url(${url})`;
        spriteEl.classList.add('visible');
      } else {
        spriteEl.classList.remove('visible');
      }
    } else {
      spriteEl.classList.remove('visible');
      spriteEl.style.backgroundImage = 'none';
    }

    // 说话人
    clear(speakerEl);
    if (scene?.speaker) {
      speakerEl.textContent = scene.speaker;
      speakerEl.classList.add('visible');
    } else {
      speakerEl.classList.remove('visible');
    }
  };

  const renderNext = () => {
    if (i >= frames.length) {
      show(beat.next, beat.nextParams);
      return;
    }
    const { scene, line } = frames[i];
    applyScene(scene);

    clear(textBox);
    const lineEl = el('p.story-line');
    lineEl.textContent = line;
    lineEl.classList.add('animate__animated', 'animate__fadeIn');
    textBox.appendChild(lineEl);
    i++;
  };

  on(root, 'click', renderNext);
  // 首句
  renderNext();

  return root;
};
