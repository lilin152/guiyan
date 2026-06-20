// ============================================================
// dom.ts —— DOM 创建工具：el() / div()
// ============================================================

type Attrs = Record<string, string | boolean | null | undefined>;

/**
 * 创建一个元素。
 * @param tag 标签名，支持 "div.cls1.cls2" 语法快速加 class
 * @param attrs 属性（class 会追加；text 设文本）
 * @param children 子节点（字符串会作为文本）
 */
export function el(
  tag: string,
  attrs?: Attrs | null,
  children?: (Node | string | null | undefined)[],
): HTMLElement {
  let tagName = tag;
  const classes: string[] = [];
  const dot = tag.indexOf('.');
  if (dot >= 0) {
    tagName = tag.slice(0, dot);
    classes.push(...tag.slice(dot + 1).split('.').filter(Boolean));
  }
  const node = document.createElement(tagName);
  if (classes.length) node.classList.add(...classes);

  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class' && typeof v === 'string') {
        node.classList.add(...v.split(/\s+/).filter(Boolean));
      } else if (k === 'text') {
        node.textContent = v as string;
      } else {
        node.setAttribute(k, v as string);
      }
    }
  }

  if (children) {
    for (const c of children) {
      if (c == null) continue;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
  }
  return node;
}

/** 快捷 div */
export function div(cls?: string, children?: (Node | string | null | undefined)[]): HTMLDivElement {
  return el('div', cls ? { class: cls } : null, children) as HTMLDivElement;
}

/** 快捷 span */
export function span(cls?: string, text?: string): HTMLSpanElement {
  return el('span', cls ? { class: cls } : null, text != null ? [text] : undefined) as HTMLSpanElement;
}

/** 清空容器 */
export function clear(node: HTMLElement): void {
  while (node.firstChild) node.removeChild(node.firstChild);
}

/** 绑定事件的快捷方法 */
export function on<T extends EventTarget>(
  target: T, type: string, handler: EventListenerOrEventListenerObject,
): T {
  target.addEventListener(type, handler);
  return target;
}
