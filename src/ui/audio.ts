// ============================================================
// audio.ts —— BGM 控制
// 扫描 src/audio，按文件名去后缀作 key
// 规则：
//   1. 同一首正在播放则不重启
//   2. 切换不同曲子做 ~700ms 淡入淡出
//   3. 目标音量 0.55
//   4. 浏览器自动播放策略：标题页「开始」按钮首次点击时解锁
// 找不到文件不报错，静默忽略
// ============================================================

const modules = import.meta.glob<string>('/src/audio/**/*.{mp3,wav,ogg}', {
  eager: true,
  query: '?url',
  import: 'default',
});

const urlMap: Record<string, string> = {};
for (const [path, url] of Object.entries(modules)) {
  const base = path.split('/').pop() ?? path;
  const name = base.replace(/\.[^.]+$/, '');
  urlMap[name] = url as string;
}

// ---- 常量 ----
const TARGET_VOLUME = 0.55;
const FADE_MS = 700;

// ---- 状态 ----
let currentName: string | null = null;   // 逻辑上「当前应播放」的曲名
let audioEl: HTMLAudioElement | null = null;
let muted = false;
let unlocked = false;                    // 是否已通过用户手势解锁播放

/** 取音频 URL；找不到返回 undefined */
export function audioUrl(name: string): string | undefined {
  return urlMap[name];
}

/**
 * 播放 BGM。
 * - 同名不重启
 * - 异名则淡出旧曲、淡入新曲
 * - 找不到曲子：仅淡出当前曲，不报错
 * - 若尚未解锁（自动播放策略阻止），记录为当前曲，待 unlockAudio 后播放
 */
export function playBgm(name: string, loop = true): void {
  // 同一曲不重启
  if (name === currentName) return;
  currentName = name;

  const url = urlMap[name];
  // 淡出旧
  if (audioEl) {
    const old = audioEl;
    audioEl = null;
    fadeTo(old, 0, FADE_MS, () => old.pause());
  }
  if (!url) return; // 找不到：静默，留底（无音乐）

  const a = new Audio(url);
  a.loop = loop;
  a.volume = 0;
  audioEl = a;

  const start = () => {
    a.play().then(() => { if (!muted) fadeTo(a, TARGET_VOLUME, FADE_MS); })
      .catch(() => { /* 未解锁或被阻止，等 unlockAudio */ });
  };
  start();
}

/** 停止 BGM（淡出后暂停） */
export function stopBgm(): void {
  currentName = null;
  if (!audioEl) return;
  const old = audioEl;
  audioEl = null;
  fadeTo(old, 0, FADE_MS, () => old.pause());
}

/**
 * 解锁播放（在用户首次手势内调用，如标题「开始」按钮 click）。
 * 解锁后重试当前待播曲目。
 */
export function unlockAudio(): void {
  if (unlocked) return;
  unlocked = true;
  if (audioEl) {
    audioEl.play().then(() => { if (!muted) fadeTo(audioEl!, TARGET_VOLUME, FADE_MS); })
      .catch(() => { /* 仍失败则忽略 */ });
  }
}

/** 静音切换，返回当前是否静音 */
export function toggleMute(): boolean {
  muted = !muted;
  if (audioEl) fadeTo(audioEl, muted ? 0 : TARGET_VOLUME, 200);
  return muted;
}

export function isMuted(): boolean { return muted; }
export function currentBgm(): string | null { return currentName; }

// ---- 音量渐变 ----
function fadeTo(a: HTMLAudioElement, target: number, ms: number, done?: () => void): void {
  const from = a.volume;
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / ms);
    a.volume = from + (target - from) * t;
    if (t < 1) requestAnimationFrame(step);
    else { a.volume = target; done?.(); }
  };
  requestAnimationFrame(step);
}
