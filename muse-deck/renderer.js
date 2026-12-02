'use strict';

// 土台ページの役割は「ペイン間のすき間に見えるドラッグハンドル」の描画と操作だけ。
// 実際のペイン (WebContentsView) の配置は main プロセスが行う。

const DIVIDER_PX = 6;
const PANE_COUNT = 3;
let ratios = [1, 1, 1];

const dividers = [
  document.getElementById('divider-0'),
  document.getElementById('divider-1'),
];

function positionDividers() {
  const width = window.innerWidth;
  const usable = width - DIVIDER_PX * (PANE_COUNT - 1);
  const sum = ratios.reduce((a, b) => a + b, 0);
  let x = 0;
  for (let i = 0; i < PANE_COUNT - 1; i++) {
    x += (usable * ratios[i]) / sum;
    const d = dividers[i];
    d.style.left = x + 'px';
    d.style.width = DIVIDER_PX + 'px';
    x += DIVIDER_PX;
  }
}

window.addEventListener('resize', positionDividers);
positionDividers();

if (window.deck) {
  window.deck.onRatios((next) => {
    if (Array.isArray(next) && next.length === PANE_COUNT) {
      ratios = next.slice();
      positionDividers();
    }
  });
}

// ドラッグで境界を動かす: ポインタの x 位置から左右ペインの比率を再計算する
dividers.forEach((divider, index) => {
  divider.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    divider.setPointerCapture(event.pointerId);
    divider.classList.add('dragging');

    const onMove = (moveEvent) => {
      const width = window.innerWidth;
      const usable = width - DIVIDER_PX * (PANE_COUNT - 1);
      const sum = ratios.reduce((a, b) => a + b, 0);
      // 境界 index の左端までの幅（この境界より左のペイン分）
      let leftPx = 0;
      for (let i = 0; i < index; i++) leftPx += (usable * ratios[i]) / sum + DIVIDER_PX;
      const pairPx = (usable * (ratios[index] + ratios[index + 1])) / sum;
      const within = Math.min(Math.max(moveEvent.clientX - leftPx, 40), pairPx - 40);
      const pairRatio = ratios[index] + ratios[index + 1];
      ratios[index] = (pairRatio * within) / pairPx;
      ratios[index + 1] = pairRatio - ratios[index];
      positionDividers();
      if (window.deck) window.deck.setRatios(ratios.slice());
    };
    const onUp = () => {
      divider.classList.remove('dragging');
      divider.removeEventListener('pointermove', onMove);
      divider.removeEventListener('pointerup', onUp);
      divider.removeEventListener('pointercancel', onUp);
    };
    divider.addEventListener('pointermove', onMove);
    divider.addEventListener('pointerup', onUp);
    divider.addEventListener('pointercancel', onUp);
  });
});
