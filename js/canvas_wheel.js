import { CLASS_COLORS } from './peptide_physics.js';

/**
 * Interactive Schiffer-Edmundson Helical Wheel Renderer (HiDPI Canvas #0B1320)
 * Supports α-helix (100°), 3₁₀-helix (120°), and β-strand (180°) with collision-free
 * multi-turn concentric layout, live animated μH vector, hover tooltips, and click-to-select.
 */
export class HelicalWheelCanvas {
  constructor(canvas, tooltipEl, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tooltipEl = tooltipEl;
    this.onSelectResidue = callbacks.onSelectResidue || (() => {});

    this.analysis = null;
    this.originalSequence = '';
    this.selectedIndex = 0;
    this.hoveredIndex = -1;
    this.showSectors = true;
    this.showIndices = true;
    this.t = (k) => k;

    // Animated state for smooth vector & pulse transitions
    this.animMuH = 0;
    this.animVecX = 0;
    this.animVecY = -1;
    this.pulsePhase = 0;
    this.nodePositions = [];
    this.rafId = null;

    this._bindEvents();
    this._startLoop();
  }

  setTranslator(t) {
    this.t = t;
  }

  setOptions({ showSectors, showIndices }) {
    if (typeof showSectors === 'boolean') this.showSectors = showSectors;
    if (typeof showIndices === 'boolean') this.showIndices = showIndices;
  }

  setData(analysis, originalSequence, selectedIndex) {
    this.analysis = analysis;
    this.originalSequence = originalSequence || analysis.sequence;
    this.selectedIndex = Math.max(0, Math.min(selectedIndex, analysis.length - 1));
  }

  _bindEvents() {
    this.canvas.addEventListener('mousemove', (e) => this._handlePointerMove(e));
    this.canvas.addEventListener('mouseleave', () => {
      this.hoveredIndex = -1;
      this.canvas.style.cursor = 'default';
      this._hideTooltip();
    });
    this.canvas.addEventListener('click', (e) => this._handleClick(e));
  }

  _getCanvasPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      rect,
    };
  }

  _hitTest(x, y) {
    let closest = -1;
    let minDist = Infinity;
    for (const node of this.nodePositions) {
      const dx = x - node.x;
      const dy = y - node.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= node.r + 5 && dist < minDist) {
        minDist = dist;
        closest = node.index;
      }
    }
    return closest;
  }

  _handlePointerMove(e) {
    if (!this.analysis) return;
    const { x, y, rect } = this._getCanvasPoint(e);
    const hit = this._hitTest(x, y);
    this.hoveredIndex = hit;
    this.canvas.style.cursor = hit >= 0 ? 'pointer' : 'default';

    if (hit >= 0) {
      const res = this.analysis.residues[hit];
      const aaName = (this.t('aaNames') && this.t('aaNames')[res.aa]) || res.aa;
      const faceLabel = res.face === 'hydrophobic' ? this.t('faceHydro') : this.t('facePolar');
      const isMutated = this.originalSequence && this.originalSequence[hit] !== res.aa;
      const mutBadge = isMutated
        ? `<span class="tt-mut">${this.t('mutatedFrom')}: ${this.originalSequence[hit]}${res.position}${res.aa}</span>`
        : '';

      this.tooltipEl.innerHTML = `
        <div class="tt-head">
          <span class="tt-aa" style="background:${CLASS_COLORS[res.aaClass].fill};color:${CLASS_COLORS[res.aaClass].text}">${res.aa}${res.position}</span>
          <strong>${aaName}</strong>
          ${mutBadge}
        </div>
        <div class="tt-grid">
          <span>${this.t('ttEisenberg')}:</span><b>${res.eisenberg >= 0 ? '+' : ''}${res.eisenberg.toFixed(2)}</b>
          <span>${this.t('ttKd')}:</span><b>${res.kyteDoolittle >= 0 ? '+' : ''}${res.kyteDoolittle.toFixed(1)}</b>
          <span>${this.t('ttCharge')}:</span><b>${res.charge >= 0 ? '+' : ''}${res.charge.toFixed(2)}</b>
          <span>${this.t('ttAngle')}:</span><b>${Math.round(res.angleDeg)}°</b>
          <span>${this.t('ttFace')}:</span><b>${faceLabel}</b>
        </div>
        <div class="tt-foot">${this.t('ttClickHint')}</div>
      `;
      this.tooltipEl.classList.add('visible');

      const ttW = this.tooltipEl.offsetWidth || 210;
      const ttH = this.tooltipEl.offsetHeight || 130;
      let left = x + 16;
      let top = y - ttH / 2;
      if (left + ttW > rect.width - 8) left = x - ttW - 16;
      if (top < 8) top = 8;
      if (top + ttH > rect.height - 8) top = rect.height - ttH - 8;
      this.tooltipEl.style.left = `${left}px`;
      this.tooltipEl.style.top = `${top}px`;
    } else {
      this._hideTooltip();
    }
  }

  _hideTooltip() {
    if (this.tooltipEl) this.tooltipEl.classList.remove('visible');
  }

  _handleClick(e) {
    if (!this.analysis) return;
    const { x, y } = this._getCanvasPoint(e);
    const hit = this._hitTest(x, y);
    if (hit >= 0) {
      this.selectedIndex = hit;
      this.onSelectResidue(hit);
    }
  }

  _computeLayout(cx, cy, maxR) {
    const { residues, length, angleDeg } = this.analysis;
    const nodes = [];

    if (angleDeg === 100) {
      // Standard Schiffer-Edmundson α-helix: period = 18 residues per full non-overlapping ring
      const numRings = Math.max(1, Math.ceil(length / 18));
      const baseNodeR = numRings === 1 ? 16.5 : numRings === 2 ? 14.5 : 12.2;
      const ringRadii = numRings === 1
        ? [maxR * 0.68]
        : numRings === 2
          ? [maxR * 0.56, maxR * 0.81]
          : [maxR * 0.44, maxR * 0.66, maxR * 0.86, maxR * 0.96];

      for (let i = 0; i < length; i++) {
        const ringIdx = Math.min(Math.floor(i / 18), ringRadii.length - 1);
        const r = ringRadii[ringIdx];
        const a = residues[i].angleRad;
        // Clockwise from 12 o'clock (top)
        const x = cx + r * Math.sin(a);
        const y = cy - r * Math.cos(a);
        nodes.push({ index: i, x, y, r: baseNodeR, ringIdx, angleRad: a });
      }
    } else if (angleDeg === 120) {
      // 3_10-helix: 3 residues per turn -> radiate smoothly along 3 spokes with subtle angular fan
      const turns = Math.max(1, Math.ceil(length / 3));
      const baseNodeR = clampNum(16 - turns * 0.55, 9.5, 15.5);
      for (let i = 0; i < length; i++) {
        const turn = Math.floor(i / 3);
        const frac = turns > 1 ? turn / (turns - 1) : 0.6;
        const r = maxR * (0.28 + frac * 0.60);
        // Gentle angular fan per turn so nodes never collide even at 37+ aa
        const fanOffset = ((turn - (turns - 1) / 2) * 0.065);
        const a = residues[i].angleRad + fanOffset;
        const x = cx + r * Math.sin(a);
        const y = cy - r * Math.cos(a);
        nodes.push({ index: i, x, y, r: baseNodeR, ringIdx: turn, angleRad: a });
      }
    } else {
      // β-strand (180°): alternating opposite faces (top vs bottom hemisphere) fanned into clean arcs
      const pairs = Math.max(1, Math.ceil(length / 2));
      const baseNodeR = clampNum(15.5 - pairs * 0.3, 9.5, 15);
      for (let i = 0; i < length; i++) {
        const pairIdx = Math.floor(i / 2);
        const side = i % 2; // 0 = top (0°), 1 = bottom (180°)
        const norm = pairs > 1 ? (pairIdx / (pairs - 1)) * 2 - 1 : 0; // -1..+1
        const fanAngle = norm * 1.18; // spread cleanly across ±68° arc on each face
        const baseAngle = side === 0 ? 0 : Math.PI;
        const a = baseAngle + (side === 0 ? fanAngle : -fanAngle);
        const layerOffset = (pairIdx % 2 === 0) ? 0.68 : 0.84;
        const r = maxR * layerOffset;
        const x = cx + r * Math.sin(a);
        const y = cy - r * Math.cos(a);
        nodes.push({ index: i, x, y, r: baseNodeR, ringIdx: pairIdx % 2, angleRad: a });
      }
    }

    return nodes;
  }

  _startLoop() {
    const tick = () => {
      this.pulsePhase += 0.045;
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  render() {
    if (!this.analysis) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const cx = w / 2;
    const cy = h / 2 + 4;
    const maxR = Math.min(w, h) * 0.43;

    // 1. Deep Obsidian Molecular Stage Background
    const bgGrad = ctx.createRadialGradient(cx, cy, maxR * 0.05, cx, cy, maxR * 1.45);
    bgGrad.addColorStop(0, '#121E33');
    bgGrad.addColorStop(0.68, '#0B1320');
    bgGrad.addColorStop(1, '#070D17');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Smoothly interpolate hydrophobic moment vector
    const targetMuH = this.analysis.muH;
    const targetVx = Math.sin(this.analysis.vectorAngleRad);
    const targetVy = -Math.cos(this.analysis.vectorAngleRad);
    this.animMuH += (targetMuH - this.animMuH) * 0.14;
    this.animVecX += (targetVx - this.animVecX) * 0.14;
    this.animVecY += (targetVy - this.animVecY) * 0.14;
    const animAngleCanvas = Math.atan2(this.animVecY, this.animVecX);

    // 2. Amphipathic Face Sector Highlights (Hydrophobic Gold vs Cationic Cyan)
    if (this.showSectors && this.animMuH > 0.03) {
      const sectorR = maxR * 0.96;
      // Hydrophobic hemisphere
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, sectorR, animAngleCanvas - Math.PI / 2, animAngleCanvas + Math.PI / 2);
      ctx.closePath();
      const hGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, sectorR);
      hGrad.addColorStop(0, 'rgba(217, 119, 6, 0.02)');
      hGrad.addColorStop(0.7, 'rgba(217, 119, 6, 0.11)');
      hGrad.addColorStop(1, 'rgba(251, 191, 36, 0.19)');
      ctx.fillStyle = hGrad;
      ctx.fill();

      // Polar / Cationic hemisphere
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, sectorR, animAngleCanvas + Math.PI / 2, animAngleCanvas + (3 * Math.PI) / 2);
      ctx.closePath();
      const pGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, sectorR);
      pGrad.addColorStop(0, 'rgba(2, 132, 199, 0.02)');
      pGrad.addColorStop(0.7, 'rgba(2, 132, 199, 0.09)');
      pGrad.addColorStop(1, 'rgba(56, 189, 248, 0.16)');
      ctx.fillStyle = pGrad;
      ctx.fill();

      // Amphipathic dividing line
      const divAngle = animAngleCanvas + Math.PI / 2;
      ctx.beginPath();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1;
      ctx.moveTo(cx - Math.cos(divAngle) * sectorR, cy - Math.sin(divAngle) * sectorR);
      ctx.lineTo(cx + Math.cos(divAngle) * sectorR, cy + Math.sin(divAngle) * sectorR);
      ctx.stroke();
      ctx.setLineDash([]);

      // Rim arc accent strokes + micro labels
      ctx.beginPath();
      ctx.arc(cx, cy, sectorR + 2, animAngleCanvas - Math.PI / 2 + 0.08, animAngleCanvas + Math.PI / 2 - 0.08);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, sectorR + 2, animAngleCanvas + Math.PI / 2 + 0.08, animAngleCanvas + (3 * Math.PI) / 2 - 0.08);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.50)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Subtle sector captions placed just outside the rim
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const hLabR = sectorR + 14;
      const hx = cx + Math.cos(animAngleCanvas) * hLabR;
      const hy = cy + Math.sin(animAngleCanvas) * hLabR;
      ctx.fillStyle = 'rgba(251, 191, 36, 0.9)';
      ctx.fillText('μH+', clampNum(hx, 34, w - 34), clampNum(hy, 14, h - 14));

      const px = cx - Math.cos(animAngleCanvas) * hLabR;
      const py = cy - Math.sin(animAngleCanvas) * hLabR;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.fillText('POLAR', clampNum(px, 34, w - 34), clampNum(py, 14, h - 14));
      ctx.restore();
    }

    // 3. Concentric Reference Grid Rings & Calibrated μH = 0.50 Scale Ring
    ctx.save();
    const refRings = [0.28, 0.56, 0.84];
    for (const frac of refRings) {
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * frac, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Calibrated μH = 0.50 reference ring
    const muScaleR = maxR * 0.44;
    ctx.beginPath();
    ctx.setLineDash([3, 4]);
    ctx.arc(cx, cy, muScaleR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '500 9px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.textAlign = 'left';
    ctx.fillText('0.50', cx + 4, cy - muScaleR + 10);
    ctx.restore();

    // Compute collision-free residue positions
    const nodes = this._computeLayout(cx, cy, maxR);
    this.nodePositions = nodes;

    // 4. Sequential Peptide Backbone Connectors (N -> C subtle gradient)
    ctx.save();
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const progress = i / Math.max(1, nodes.length - 1);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = `rgba(148, 163, 184, ${0.28 - progress * 0.11})`;
      ctx.lineWidth = i === 0 ? 1.8 : 1.15;
      ctx.stroke();
    }
    ctx.restore();

    // 5. Hydrophobic Moment Vector Arrow (μH)
    if (this.animMuH > 0.01) {
      const vecLen = clampNum((this.animMuH / 0.50) * muScaleR, 18, maxR * 0.78);
      const ex = cx + Math.cos(animAngleCanvas) * vecLen;
      const ey = cy + Math.sin(animAngleCanvas) * vecLen;

      ctx.save();
      // Soft golden glow beneath vector
      ctx.shadowColor = 'rgba(251, 191, 36, 0.65)';
      ctx.shadowBlur = 14;

      const vGrad = ctx.createLinearGradient(cx, cy, ex, ey);
      vGrad.addColorStop(0, '#38BDF8');
      vGrad.addColorStop(0.45, '#F59E0B');
      vGrad.addColorStop(1, '#FDE047');

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = vGrad;
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Arrowhead
      const headLen = 11;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(
        ex - headLen * Math.cos(animAngleCanvas - 0.42),
        ey - headLen * Math.sin(animAngleCanvas - 0.42)
      );
      ctx.lineTo(
        ex - headLen * Math.cos(animAngleCanvas + 0.42),
        ey - headLen * Math.sin(animAngleCanvas + 0.42)
      );
      ctx.closePath();
      ctx.fillStyle = '#FDE047';
      ctx.fill();

      // Center pivot hub
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // 6. Residue Nodes
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const res = this.analysis.residues[i];
      const palette = CLASS_COLORS[res.aaClass];
      const isSelected = i === this.selectedIndex;
      const isHovered = i === this.hoveredIndex;
      const isMutated = this.originalSequence && this.originalSequence[i] !== res.aa;

      ctx.save();

      // Pulsing selection halo
      if (isSelected) {
        const pulseR = node.r + 5.5 + Math.sin(this.pulsePhase) * 2.5;
        ctx.beginPath();
        ctx.arc(node.x, node.y, pulseR, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r + 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.fill();
      } else if (isHovered) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r + 4.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      // Main residue circle
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
      const nodeGrad = ctx.createRadialGradient(
        node.x - node.r * 0.28,
        node.y - node.r * 0.28,
        1,
        node.x,
        node.y,
        node.r
      );
      nodeGrad.addColorStop(0, palette.bright);
      nodeGrad.addColorStop(1, palette.fill);
      ctx.fillStyle = nodeGrad;
      ctx.fill();

      ctx.lineWidth = isSelected ? 2 : isMutated ? 2 : 1.1;
      ctx.strokeStyle = isSelected ? '#FFFFFF' : isMutated ? '#FDE047' : 'rgba(11, 19, 32, 0.75)';
      ctx.stroke();

      // 1-letter amino acid symbol
      ctx.fillStyle = palette.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const fontSize = Math.max(9.5, Math.round(node.r * 0.78));
      ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
      ctx.fillText(res.aa, node.x, this.showIndices ? node.y - 2.6 : node.y + 0.5);

      // Position subscript inside circle
      if (this.showIndices) {
        const subSize = Math.max(7.2, Math.round(node.r * 0.48));
        ctx.font = `600 ${subSize}px "JetBrains Mono", monospace`;
        ctx.fillStyle = palette.text === '#FFFFFF' ? 'rgba(255,255,255,0.85)' : 'rgba(11,19,32,0.82)';
        ctx.fillText(String(res.position), node.x, node.y + node.r * 0.44);
      }

      // N-term / C-term crisp micro-tags
      if (i === 0 || i === nodes.length - 1) {
        const tag = i === 0 ? 'N' : (this.analysis.amidated ? 'C-NH₂' : 'C');
        const tagOffset = node.r + 9;
        const tx = node.x + Math.sin(node.angleRad) * tagOffset;
        const ty = node.y - Math.cos(node.angleRad) * tagOffset;
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.fillStyle = i === 0 ? '#38BDF8' : '#34D399';
        ctx.fillText(tag, clampNum(tx, 18, w - 22), clampNum(ty, 12, h - 12));
      }

      // Mutated indicator gold pip
      if (isMutated) {
        ctx.beginPath();
        ctx.arc(node.x + node.r * 0.72, node.y - node.r * 0.72, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = '#FDE047';
        ctx.fill();
        ctx.strokeStyle = '#0B1320';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      ctx.restore();
    }

    // 7. Compact Bottom HUD Corner Readout
    ctx.save();
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
    ctx.textAlign = 'left';
    ctx.fillText(`θ = ${this.analysis.angleDeg}°   N = ${this.analysis.length} aa`, 14, h - 14);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#FDE047';
    ctx.fillText(`μH = ${this.analysis.muH.toFixed(3)} · φ = ${Math.round(this.analysis.vectorAngleDeg)}°`, w - 14, h - 14);
    ctx.restore();

    ctx.restore();
  }
}

function clampNum(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
