// ============================================================
// enemyInfo.ts —— 怪物介绍浮层（非屏幕）
// ============================================================
import { el, div, on } from './dom';
import { getEnemy } from '../data/enemies';
import { art } from './art';

/** 打开怪物介绍浮层 */
export function openEnemyInfo(enemyId: string): void {
  close();
  const enemy = getEnemy(enemyId);

  const overlay = el('div.overlay');
  overlay.id = 'overlay-enemy';
  const panel = el('div.overlay-panel');

  panel.appendChild(div('overlay-title', [enemy.name]));

  // 敌人立绘（Boss 用 boss-1；普通敌 enemy-<id>；找不到则不显示），居中
  const artKey = enemy.isBoss ? 'boss-1' : `enemy-${enemy.id}`;
  const spriteUrl = art(artKey);
  if (spriteUrl) {
    const sprite = el('div.art-sprite.art-enemy.enemy-info-sprite');
    sprite.style.backgroundImage = `url(${spriteUrl})`;
    panel.appendChild(sprite);
  }

  panel.appendChild(div('ov-section-title', [`生命 ${enemy.hp}${enemy.isBoss ? ' · Boss' : ''}`]));
  panel.appendChild(div('ov-desc', [`被动：${enemy.passive}`]));

  if (enemy.purify) {
    panel.appendChild(div('ov-section-title', ['正字']));
    panel.appendChild(div('ov-desc', [`「${enemy.purify.to}」— ${enemy.purify.line}`]));
  }

  const closeBtn = el('button.btn', { text: '关闭' });
  on(closeBtn, 'click', close);
  panel.appendChild(closeBtn);

  overlay.appendChild(panel);
  on(overlay, 'click', (e) => { if (e.target === overlay) close(); });
  document.body.appendChild(overlay);
}

export function close(): void {
  document.getElementById('overlay-enemy')?.remove();
}
