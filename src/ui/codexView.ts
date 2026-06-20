// ============================================================
// codexView.ts —— 字典浮层（展示所有卡牌）
// ============================================================
import { el, div, on } from './dom';
import { CARDS, COMBINE_TABLE } from '../data/cards';

/** 打开字典浮层 */
export function openCodexView(): void {
  close();
  const overlay = el('div.overlay');
  overlay.id = 'overlay-codex';
  const panel = el('div.overlay-panel');

  panel.appendChild(div('overlay-title', ['字典 · 字卡图鉴']));

  const grid = el('div.ov-card-grid');
  const cards = Object.values(CARDS).sort((a, b) => a.char.localeCompare(b.char));
  for (const c of cards) {
    grid.appendChild(div(`ov-card ov-card-${c.type}`, [
      div('ov-char', [c.char]),
      div('ov-type', [`${c.type} · ${c.cost}费`]),
      div('ov-desc', [c.description]),
    ]));
  }
  panel.appendChild(grid);

  // 合字表
  panel.appendChild(div('ov-section-title', [`合字表（${Object.keys(COMBINE_TABLE).length} 条）`]));
  const comboList = el('div.ov-combo-list');
  for (const [key, product] of Object.entries(COMBINE_TABLE)) {
    const [a, b] = key.split('+');
    comboList.appendChild(div('ov-combo', [
      `${CARDS[a]?.char ?? a} + ${CARDS[b]?.char ?? b} → ${CARDS[product]?.char ?? product}`,
    ]));
  }
  panel.appendChild(comboList);

  const closeBtn = el('button.btn', { text: '关闭' });
  on(closeBtn, 'click', close);
  panel.appendChild(closeBtn);

  overlay.appendChild(panel);
  on(overlay, 'click', (e) => { if (e.target === overlay) close(); });
  document.body.appendChild(overlay);
}

export function close(): void {
  document.getElementById('overlay-codex')?.remove();
}
