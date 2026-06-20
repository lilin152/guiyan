// ============================================================
// art.ts —— 图片资源加载
// 用 Vite import.meta.glob 扫描 src/assets，按「文件名去后缀」作 key
// 找不到文件不报错：返回 undefined，调用方回退底色 / 立绘留空
// ============================================================

// eager: 构建时同步收集；query: '?url' 把 png 当 URL 字符串引入
const modules = import.meta.glob<string>('/src/assets/**/*.{png,jpg,jpeg,webp,gif}', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** 文件名（不含扩展名）→ URL */
const urlMap: Record<string, string> = {};
for (const [path, url] of Object.entries(modules)) {
  const base = path.split('/').pop() ?? path;
  const name = base.replace(/\.[^.]+$/, '');
  urlMap[name] = url as string;
}

/**
 * 取图片 URL。
 * @returns 找到返回 URL 字符串；找不到返回 undefined（不抛错）
 */
export function art(name: string): string | undefined {
  return urlMap[name];
}

/** 是否存在某图 */
export function hasArt(name: string): boolean {
  return name in urlMap;
}
