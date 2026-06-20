// ============================================================
// deckView.ts —— 牌组浮层 + 选牌器（非屏幕）
// ============================================================
import type { BattleState } from '../data/types';
import { el, div, on } from './dom';
import { getCard, RELICS } from '../data/cards';
import { run } from '../game';

/** 打开牌组浮层（展示永久牌库 + 本场牌堆概览） */
export function openDeckView(state?: BattleState, allowRemove = false): void {
  close();
  const overlay = el('div.overlay');
  overlay.id = 'overlay-deck';
  const panel = el('div.overlay-panel');

  panel.appendChild(div('overlay-title', ['牌组']));

  // 永久牌库
  panel.appendChild(div('ov-section-title', [
    `永久牌库（${run.deckIds.length}）${allowRemove ? ' · 点击「移除」精简牌组' : ''}`,
  ]));
  const libList = el('div.ov-card-grid');
  const grouped: Record<string, number> = {};
  for (const id of run.deckIds) grouped[id] = (grouped[id] ?? 0) + 1;
  for (const [id, n] of Object.entries(grouped)) {
    const c = getCard(id);
    const cardEl = div('ov-card', [
      div('ov-char', [`${c.char} ×${n}`]),
      div('ov-type', [c.type]),
    ]);
    if (allowRemove) {
      const rmBtn = el('button.btn.btn-mini', { text: '移除', 'data-remove-id': id });
      on(rmBtn, 'click', () => {
        const idx = run.deckIds.indexOf(id);
        if (idx >= 0) run.deckIds.splice(idx, 1);
        close();
        openDeckView(state, allowRemove);
      });
      cardEl.appendChild(rmBtn);
    }
    libList.appendChild(cardEl);
  }
  panel.appendChild(libList);

  // 持有道具
  if (run.relics.length) {
    panel.appendChild(div('ov-section-title', ['道具']));
    const relicList = el('div.ov-relic-list');
    for (const id of run.relics) {
      const name = RELICS[id]?.name ?? id;
      relicList.appendChild(div('ov-relic', [name]));
    }
    panel.appendChild(relicList);
  }

  // 本场牌堆（可选）：列出具体卡牌，让塞入的诅咒牌可见
  if (state) {
    const p = state.player;

    // 抽牌堆
    panel.appendChild(div('ov-section-title', [`抽牌堆（${p.drawPile.length}）`]));
    const drawList = el('div.ov-card-grid');
    const drawGrouped: Record<string, number> = {};
    for (const c of p.drawPile) drawGrouped[c.id] = (drawGrouped[c.id] ?? 0) + 1;
    for (const [id, n] of Object.entries(drawGrouped)) {
      const c = getCard(id);
      const cardEl = div('ov-card' + (c.curse ? ' ov-card-curse' : ''), [
        div('ov-char', [`${c.char}${n > 1 ? ` ×${n}` : ''}`]),
        div('ov-type', [c.curse ? '诅咒' : c.type]),
      ]);
      drawList.appendChild(cardEl);
    }
    panel.appendChild(drawList);

    // 弃牌堆
    if (p.discardPile.length) {
      panel.appendChild(div('ov-section-title', [`弃牌堆（${p.discardPile.length}）`]));
      const discardList = el('div.ov-card-grid');
      const discardGrouped: Record<string, number> = {};
      for (const c of p.discardPile) discardGrouped[c.id] = (discardGrouped[c.id] ?? 0) + 1;
      for (const [id, n] of Object.entries(discardGrouped)) {
        const c = getCard(id);
        discardList.appendChild(div('ov-card' + (c.curse ? ' ov-card-curse' : ''), [
          div('ov-char', [`${c.char}${n > 1 ? ` ×${n}` : ''}`]),
          div('ov-type', [c.curse ? '诅咒' : c.type]),
        ]));
      }
      panel.appendChild(discardList);
    }

    // 消耗堆
    if (p.exhaustPile.length) {
      panel.appendChild(div('ov-section-title', [`消耗堆（${p.exhaustPile.length}）`]));
      const exhaustList = el('div.ov-card-grid');
      const exhaustGrouped: Record<string, number> = {};
      for (const c of p.exhaustPile) exhaustGrouped[c.id] = (exhaustGrouped[c.id] ?? 0) + 1;
      for (const [id, n] of Object.entries(exhaustGrouped)) {
        const c = getCard(id);
        exhaustList.appendChild(div('ov-card' + (c.curse ? ' ov-card-curse' : ''), [
          div('ov-char', [`${c.char}${n > 1 ? ` ×${n}` : ''}`]),
          div('ov-type', [c.curse ? '诅咒' : c.type]),
        ]));
      }
      panel.appendChild(exhaustList);
    }
  }

  const closeBtn = el('button.btn', { text: '关闭' });
  on(closeBtn, 'click', close);
  panel.appendChild(closeBtn);

  overlay.appendChild(panel);
  on(overlay, 'click', (e) => { if (e.target === overlay) close(); });
  document.body.appendChild(overlay);
}

export function close(): void {
  document.getElementById('overlay-deck')?.remove();
}
