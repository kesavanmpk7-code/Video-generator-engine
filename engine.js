class AnimEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;
    this.time = 0;
    this.duration = 12; // default total seconds
    this.drawCallback = null;
    this.activeCallouts = [];
  }

  // Clear background with a crisp dark blueprint grid
  clear(bgColor = '#0f172a') {
    const ctx = this.ctx;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle technical grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < this.width; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.height); ctx.stroke();
    }
    for (let y = 0; y < this.height; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.width, y); ctx.stroke();
    }
    this.activeCallouts = []; // Reset callout collision boxes each frame
  }

  drawCircle(x, y, r, fill, stroke = null, lineWidth = 2) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
  }

  drawRect(x, y, w, h, fill, stroke = null, radius = 8) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
  }

  drawLine(x1, y1, x2, y2, color = '#94a3b8', width = 3, dashed = false) {
    const ctx = this.ctx;
    ctx.save();
    ctx.beginPath();
    if (dashed) ctx.setLineDash([8, 6]);
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.restore();
  }

  // Animated flowing particles along a straight line segment
  drawFlow(x1, y1, x2, y2, color = '#38bdf8', count = 6, speed = 1.5) {
    const progressOffset = (this.time * speed) % 1;
    for (let i = 0; i < count; i++) {
      const p = ((i / count) + progressOffset) % 1;
      const px = x1 + (x2 - x1) * p;
      const py = y1 + (y2 - y1) * p;
      this.drawCircle(px, py, 4, color);
    }
  }

  // Sentence-level Callout Pointer with automatic fade-in and collision avoidance
  callout(targetX, targetY, sentence, startTime, endTime, preferredSide = 'right') {
    if (this.time < startTime || this.time > endTime) return;

    const ctx = this.ctx;
    const alpha = Math.min(1, (this.time - startTime) * 3, (endTime - this.time) * 3);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);

    // Wrap sentence into lines
    ctx.font = '600 15px system-ui, -apple-system, sans-serif';
    const maxWidth = 260;
    const words = sentence.split(' ');
    const lines = [];
    let currentLine = '';

    for (const word of words) {
      const test = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = test;
      }
    }
    if (currentLine) lines.push(currentLine);

    const boxW = maxWidth + 24;
    const boxH = lines.length * 22 + 18;
    let boxX = preferredSide === 'left' ? targetX - boxW - 55 : targetX + 55;
    let boxY = targetY - boxH / 2;

    // Keep inside canvas boundaries
    boxX = Math.max(16, Math.min(this.width - boxW - 16, boxX));
    boxY = Math.max(16, Math.min(this.height - boxH - 16, boxY));

    // Simple collision avoidance with other active callouts
    for (const other of this.activeCallouts) {
      if (Math.abs(boxX - other.x) < boxW && Math.abs(boxY - other.y) < boxH + 10) {
        boxY = other.y + other.h + 12;
      }
    }
    this.activeCallouts.push({ x: boxX, y: boxY, w: boxW, h: boxH });

    // Draw target anchor ring + leader line
    this.drawCircle(targetX, targetY, 6, '#facc15', '#0f172a', 2);
    const elbowX = preferredSide === 'left' ? boxX + boxW + 15 : boxX - 15;
    const anchorX = preferredSide === 'left' ? boxX + boxW : boxX;
    const anchorY = boxY + boxH / 2;

    ctx.beginPath();
    ctx.moveTo(targetX, targetY);
    ctx.lineTo(elbowX, anchorY);
    ctx.lineTo(anchorX, anchorY);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw callout card
    this.drawRect(boxX, boxY, boxW, boxH, 'rgba(30, 41, 59, 0.95)', '#facc15', 8);

    // Draw text lines
    ctx.fillStyle = '#f8fafc';
    lines.forEach((line, idx) => {
      ctx.fillText(line, boxX + 12, boxY + 24 + idx * 22);
    });

    ctx.restore();
  }
}
