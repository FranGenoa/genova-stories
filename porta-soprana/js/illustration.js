'use strict';

(function (S) {
  S.illustrate = function (canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width, h = canvas.height;
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--cp-bg');
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--cp-text-muted');
    ctx.textAlign = 'center';
    ctx.font = '600 18px Segoe UI';
    ctx.fillText('Porta Soprana · present-day architectural guide', w / 2, h / 2 - 8);
  };
})(PortaSoprana);
