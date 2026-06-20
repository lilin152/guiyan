// ============================================================
// logView.ts —— 战斗日志浮层（非屏幕）
// 按回合分组显示玩家/敌人/系统的全部动作记录
// ============================================================
import type { BattleState, LogEntry } from '../data/types';
import { el, div, on } from './dom';

/** 打开战斗日志浮层 */
export function openLogView(state: BattleState): void {
  close();
  const overlay = el('div.overlay');
  overlay.id = 'overlay-log';
  const panel = el('div.overlay-panel');

  panel.appendChild(div('overlay-title', ['战斗日志']));

  // 按回合分组
  const byTurn: Map<number, LogEntry[]> = new Map();
  for (const entry of state.log) {
    if (!byTurn.has(entry.turn)) byTurn.set(entry.turn, []);
    byTurn.get(entry.turn)!.push(entry);
  }

  if (byTurn.size === 0) {
    panel.appendChild(div('ov-desc', ['暂无记录']));
  }

  for (const [turn, entries] of byTurn) {
    panel.appendChild(div('ov-section-title', [`第 ${turn} 回合`]));
    const list = el('div.log-list');
    for (const entry of entries) {
      const cls = entry.actor === 'player' ? 'log-player'
        : entry.actor === 'enemy' ? 'log-enemy' : 'log-system';
      const tag = entry.actor === 'player' ? '【你】'
        : entry.actor === 'enemy' ? '【敌】' : '【系统】';
      list.appendChild(div(`log-item ${cls}`, [`${tag} ${entry.text}`]));
    }
    panel.appendChild(list);
  }

  const closeBtn = el('button.btn', { text: '关闭' });
  on(closeBtn, 'click', close);
  panel.appendChild(closeBtn);

  overlay.appendChild(panel);
  on(overlay, 'click', (e) => { if (e.target === overlay) close(); });
  document.body.appendChild(overlay);

  // 自动滚到底部（最新记录）
  panel.scrollTop = panel.scrollHeight;
}

export function close(): void {
  document.getElementById('overlay-log')?.remove();
}
