/**
 * Synchronized Biophysical Analytics Canvas (Eisenberg Phase Diagram & Sliding-Window Profile)
 * Dual-view HiDPI Canvas supporting hover tooltips, preset landmarks, optimization trajectory,
 * and click-to-select residue sync in profile mode.
 */
export class BiophysicalProfileCanvas {
  constructor(canvas, tooltipEl, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tooltipEl = tooltipEl;
    this.onSelectResidue = callbacks.onSelectResidue || (() => {});

    this.mode = 'phase'; // 'phase' | 'profile'
    this.analysis = null;
    this.originalAnalysis = null;
    this.presetPoints = [];
    this.selectedIndex = 0;
    this.hoveredPoint = null;
    this.t = (k) => k;

    this._profileHitTargets = [];
    this._phaseHitTargets = [];

    this._bindEvents();
    window.addEventListener('resize', () => this.render());
  }

  setTranslator(t) {
    this.t = t;
  }

  setMode(mode) {
    this.mode = mode === 'profile' ? 'profile' : 'phase';
    this._hideTooltip();
    this.render();
  }

  setData({ analysis, originalAnalysis, presetPoints, selectedIndex }) {
    this.analysis = analysis;
    this.originalAnalysis = originalAnalysis;
    if (presetPoints) this.presetPoints = presetPoints;
    this.selectedIndex = selectedIndex ?? 0;
    this.render();
  }

  _bindEvents() {
    this.canvas.addEventListener('mousemove', (e) => this._onMove(e));
    this.canvas.addEventListener('mouseleave', () => {
      this.hoveredPoint = null;
      this.canvas.style.cursor = 'default';
      this._hideTooltip();
      this.render();
    });
    this.canvas.addEventListener('click', (e) => this._onClick(e));
  }

  _hideTooltip() {
    if (this.tooltipEl) this.tooltipEl.classList.remove('visible');
  }

  _onMove(e) {
    if (!this.analysis) return;
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (this.mode === 'phase') {
      let best = null;
      let minD = 16;
      for (const pt of this._phaseHitTargets) {
        const d = Math.hypot(x - pt.x, y - pt.y);
        if (d < minD) {
          minD = d;
          best = pt;
        }
      }
      this.hoveredPoint = best;
      this.canvas.style.cursor = best ? 'pointer' : 'default';
      if (best) {
        this.tooltipEl.innerHTML = `
          <div class="tt-head"><strong>${best.label}</strong></div>
          <div class="tt-grid">
            <span>⟨H⟩:</span><b>${best.meanH >= 0 ? '+' : ''}${best.meanH.toFixed(3)}</b>
            <span>μH:</span><b>${best.muH.toFixed(3)}</b>
            <span>z:</span><b>${best.charge >= 0 ? '+' : ''}${best.charge.toFixed(1)}</b>
            <span>Hemo:</span><b>${Math.round(best.hemo)}/100</b>
          </div>
        `;
        this._positionTooltip(x, y, rect);
      } else {
        this._hideTooltip();
      }
      this.render();
    } else {
      let best = null;
      let minDx = 24;
      for (const pt of this._profileHitTargets) {
        const dx = Math.abs(x - pt.x);
        if (dx < minDx) {
          minDx = dx;
          best = pt;
        }
      }
      this.hoveredPoint = best;
      this.canvas.style.cursor = best ? 'pointer' : 'default';
      if (best) {
        this.tooltipEl.innerHTML = `
          <div class="tt-head"><strong>${best.subseq}</strong></div>
          <div class="tt-grid">
            <span>${this.t('resPosition')}:</span><b>${best.startPos}–${best.endPos}</b>
            <span>${this.t('profileMuH')}:</span><b>${best.muH.toFixed(3)}</b>
            <span>${this.t('profileH')}:</span><b>${best.meanH >= 0 ? '+' : ''}${best.meanH.toFixed(3)}</b>
            <span>z:</span><b>${best.netCharge >= 0 ? '+' : ''}${best.netCharge.toFixed(1)}</b>
          </div>
        `;
        this._positionTooltip(x, y, rect);
      } else {
        this._hideTooltip();
      }
      this.render();
    }
  }

  _positionTooltip(x, y, rect) {
    this.tooltipEl.classList.add('visible');
    const tw = this.tooltipEl.offsetWidth || 195;
    const th = this.tooltipEl.offsetHeight || 100;
    let left = x + 14;
    let top = y - th / 2;
    if (left + tw > rect.width - 8) left = x - tw - 14;
    if (top < 8) top = 8;
    if (top + th > rect.height - 8) top = rect.height - th - 8;
    this.tooltipEl.style.left = `${left}px`;
    this.tooltipEl.style.top = `${top}px`;
  }

  _onClick(e) {
    if (this.mode !== 'profile' || !this.hoveredPoint) return;
    const idx = Math.round(this.hoveredPoint.centerPos) - 1;
    if (idx >= 0 && idx < this.analysis.length) {
      this.selectedIndex = idx;
      this.onSelectResidue(idx);
    }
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

    if (this.mode === 'phase') {
      this._renderPhasePlot(ctx, rect.width, rect.height);
    } else {
      this._renderWindowProfile(ctx, rect.width, rect.height);
    }

    ctx.restore();
  }

  _renderPhasePlot(ctx, w, h) {
    const pad = { top: 24, right: 24, bottom: 42, left: 52 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;

    // Clean light editorial lab surface for data chart (high legibility)
    ctx.fillStyle = '#0B1320';
    ctx.fillRect(0, 0, w, h);

    const minX = -0.8;
    const maxX = 1.2;
    const minY = 0.0;
    const maxY = 0.90;

    const mapX = (v) => pad.left + ((Math.max(minX, Math.min(maxX, v)) - minX) / (maxX - minX)) * pw;
    const mapY = (v) => pad.top + ph - ((Math.max(minY, Math.min(maxY, v)) - minY) / (maxY - minY)) * ph;

    // 1. Eisenberg Phase-Space Zones
    // Surface-Active Amphipathic Zone (above Eisenberg line μH = 0.600 - 0.382<H>, capped left of transmembrane)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(mapX(-0.8), mapY(0.90));
    ctx.lineTo(mapX(0.45), mapY(0.90));
    ctx.lineTo(mapX(0.45), mapY(0.600 - 0.382 * 0.45));
    ctx.lineTo(mapX(-0.8), mapY(Math.min(0.90, 0.600 - 0.382 * -0.8)));
    ctx.closePath();
    ctx.fillStyle = 'rgba(2, 132, 199, 0.14)';
    ctx.fill();

    // Transmembrane / High Hemolysis Zone (<H> > 0.45)
    ctx.fillStyle = 'rgba(220, 38, 38, 0.13)';
    ctx.fillRect(mapX(0.45), pad.top, mapX(1.2) - mapX(0.45), ph);

    // Globular / Soluble Zone (lower left)
    ctx.beginPath();
    ctx.moveTo(mapX(-0.8), mapY(0));
    ctx.lineTo(mapX(0.45), mapY(0));
    ctx.lineTo(mapX(0.45), mapY(0.600 - 0.382 * 0.45));
    ctx.lineTo(mapX(-0.8), mapY(Math.min(0.90, 0.600 - 0.382 * -0.8)));
    ctx.closePath();
    ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.fill();

    // Eisenberg Surface Boundary Diagonal Line (μH = 0.600 - 0.382<H>)
    ctx.beginPath();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.moveTo(mapX(-0.75), mapY(Math.min(0.90, 0.600 - 0.382 * -0.75)));
    ctx.lineTo(mapX(0.45), mapY(0.600 - 0.382 * 0.45));
    ctx.stroke();

    // Transmembrane / Hemolysis threshold vertical line (<H> = 0.45 & 0.25 warning)
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.55)';
    ctx.moveTo(mapX(0.45), pad.top);
    ctx.lineTo(mapX(0.45), pad.top + ph);
    ctx.stroke();

    ctx.beginPath();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.moveTo(mapX(0.25), pad.top);
    ctx.lineTo(mapX(0.25), pad.top + ph);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 2. Grid & Axes
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';

    for (let xVal = -0.8; xVal <= 1.21; xVal += 0.4) {
      const gx = mapX(xVal);
      ctx.beginPath();
      ctx.moveTo(gx, pad.top);
      ctx.lineTo(gx, pad.top + ph);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillText(xVal.toFixed(1), gx, pad.top + ph + 16);
    }
    for (let yVal = 0; yVal <= 0.85; yVal += 0.2) {
      const gy = mapY(yVal);
      ctx.beginPath();
      ctx.moveTo(pad.left, gy);
      ctx.lineTo(pad.left + pw, gy);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(yVal.toFixed(1), pad.left - 8, gy + 3);
    }

    // Axis titles
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 10.5px "IBM Plex Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⟨H⟩ (Eisenberg)', pad.left + pw / 2, h - 8);
    ctx.save();
    ctx.translate(15, pad.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('μH', 0, 0);
    ctx.restore();

    // Region annotations
    ctx.font = '600 9.5px "IBM Plex Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.82)';
    ctx.fillText(this.t('phaseSurface'), pad.left + 8, pad.top + 14);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
    ctx.fillText(this.t('phaseGlobular'), pad.left + 8, pad.top + ph - 10);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(248, 113, 113, 0.85)';
    ctx.fillText(this.t('phaseTransmembrane'), pad.left + pw - 8, pad.top + 14);
    ctx.restore();

    // 3. Plot Reference AMP Landmarks + Original + Current Peptide
    this._phaseHitTargets = [];

    for (const ref of this.presetPoints) {
      const rx = mapX(ref.meanH);
      const ry = mapY(ref.muH);
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.52)';
      ctx.fillRect(-3.8, -3.8, 7.6, 7.6);
      ctx.restore();

      ctx.font = '500 9px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
      ctx.textAlign = 'left';
      ctx.fillText(ref.shortLabel, rx + 7, ry + 3);

      this._phaseHitTargets.push({
        x: rx, y: ry,
        label: ref.label,
        meanH: ref.meanH,
        muH: ref.muH,
        charge: ref.charge,
        hemo: ref.hemo,
      });
    }

    const curX = mapX(this.analysis.meanH);
    const curY = mapY(this.analysis.muH);

    // If modified, show Original -> Current trajectory vector
    if (this.originalAnalysis && this.originalAnalysis.sequence !== this.analysis.sequence) {
      const origX = mapX(this.originalAnalysis.meanH);
      const origY = mapY(this.originalAnalysis.muH);

      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2;
      ctx.moveTo(origX, origY);
      ctx.lineTo(curX, curY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(origX, origY, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#94A3B8';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();

      this._phaseHitTargets.push({
        x: origX, y: origY,
        label: this.t('phaseOriginal'),
        meanH: this.originalAnalysis.meanH,
        muH: this.originalAnalysis.muH,
        charge: this.originalAnalysis.netCharge,
        hemo: this.originalAnalysis.hemolysisRisk,
      });
    }

    // Current design beacon
    ctx.save();
    ctx.shadowColor = '#FBBF24';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(curX, curY, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FBBF24';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.restore();

    this._phaseHitTargets.push({
      x: curX, y: curY,
      label: this.t('phaseCurrent'),
      meanH: this.analysis.meanH,
      muH: this.analysis.muH,
      charge: this.analysis.netCharge,
      hemo: this.analysis.hemolysisRisk,
    });
  }

  _renderWindowProfile(ctx, w, h) {
    const pad = { top: 26, right: 44, bottom: 42, left: 48 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;

    ctx.fillStyle = '#0B1320';
    ctx.fillRect(0, 0, w, h);

    const profile = this.analysis.windowProfile;
    const n = this.analysis.length;
    if (!profile || profile.length === 0) return;

    const mapX = (pos) => pad.left + ((pos - 1) / Math.max(1, n - 1)) * pw;
    const mapMuY = (v) => pad.top + ph - (Math.max(0, Math.min(1.0, v)) / 1.0) * ph;
    const mapHY = (v) => pad.top + ph - ((Math.max(-1.2, Math.min(1.2, v)) + 1.2) / 2.4) * ph;

    // Grid & Y axes
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    for (let v = 0; v <= 1.01; v += 0.25) {
      const gy = mapMuY(v);
      ctx.beginPath();
      ctx.moveTo(pad.left, gy);
      ctx.lineTo(pad.left + pw, gy);
      ctx.stroke();
      ctx.fillStyle = '#FBBF24';
      ctx.textAlign = 'right';
      ctx.fillText(v.toFixed(2), pad.left - 7, gy + 3);
    }

    // Right axis ticks for <H>
    for (const hv of [-1.0, 0.0, 1.0]) {
      const gy = mapHY(hv);
      ctx.fillStyle = '#38BDF8';
      ctx.textAlign = 'left';
      ctx.fillText((hv > 0 ? '+' : '') + hv.toFixed(1), pad.left + pw + 7, gy + 3);
    }

    // Amphipathic μH = 0.35 reference line
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
    ctx.moveTo(pad.left, mapMuY(0.35));
    ctx.lineTo(pad.left + pw, mapMuY(0.35));
    ctx.stroke();
    ctx.setLineDash([]);

    // X ticks
    const step = n > 30 ? 5 : n > 18 ? 3 : 2;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.textAlign = 'center';
    for (let pos = 1; pos <= n; pos += step) {
      ctx.fillText(String(pos), mapX(pos), pad.top + ph + 16);
    }
    ctx.fillText(this.t('profilePosAxis'), pad.left + pw / 2, h - 8);
    ctx.restore();

    // Selected residue vertical highlight bar
    const selX = mapX(this.selectedIndex + 1);
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(selX, pad.top);
    ctx.lineTo(selX, pad.top + ph);
    ctx.stroke();
    ctx.restore();

    this._profileHitTargets = profile.map((p) => ({
      ...p,
      x: mapX(p.centerPos),
      yMu: mapMuY(p.muH),
      yH: mapHY(p.meanH),
    }));

    // Gradient area fill under μH curve
    if (this._profileHitTargets.length > 1) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(this._profileHitTargets[0].x, pad.top + ph);
      for (const pt of this._profileHitTargets) {
        ctx.lineTo(pt.x, pt.yMu);
      }
      ctx.lineTo(this._profileHitTargets[this._profileHitTargets.length - 1].x, pad.top + ph);
      ctx.closePath();
      const fillG = ctx.createLinearGradient(0, pad.top, 0, pad.top + ph);
      fillG.addColorStop(0, 'rgba(251, 191, 36, 0.30)');
      fillG.addColorStop(1, 'rgba(251, 191, 36, 0.02)');
      ctx.fillStyle = fillG;
      ctx.fill();

      // Local <H> cyan dashed line
      ctx.beginPath();
      ctx.setLineDash([5, 3]);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.8;
      this._profileHitTargets.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.yH);
        else ctx.lineTo(pt.x, pt.yH);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      // Local μH gold solid line
      ctx.beginPath();
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2.4;
      this._profileHitTargets.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.yMu);
        else ctx.lineTo(pt.x, pt.yMu);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Hover point highlight
    if (this.hoveredPoint && this.hoveredPoint.yMu !== undefined) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.hoveredPoint.x, this.hoveredPoint.yMu, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FDE047';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // Legend top-left
    ctx.save();
    ctx.font = '600 10px "IBM Plex Sans", sans-serif';
    ctx.fillStyle = '#FBBF24';
    ctx.fillText(`● ${this.t('profileMuH')}`, pad.left + 6, 15);
    ctx.fillStyle = '#38BDF8';
    ctx.fillText(`┄ ${this.t('profileH')}`, pad.left + 106, 15);
    ctx.restore();
  }
}
