/**
 * Live 60 FPS Bacterial vs. Human Erythrocyte Lipid Bilayer Interaction Canvas (#0B1320)
 * Dynamically renders phospholipid bilayers (anionic PG/CL vs neutral PC/Cholesterol),
 * amphipathic helical peptides (cyan polar face + gold hydrophobic face),
 * Toroidal Pore / Barrel-Stave / Carpet / Weak Binding kinetics, and cytoplasmic ion/Hb leakage.
 */
export class MembraneSimCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.analysis = null;
    this.membraneType = 'bacteria'; // 'bacteria' | 'erythrocyte'
    this.paused = false;
    this.t = (k) => k;

    this.time = 0;
    this.smoothDisruption = 0;
    this.smoothPoreWidth = 0;
    this.particles = [];
    this.micelles = [];
    this.rafId = null;

    this._initParticles();
    this._startLoop();
  }

  setTranslator(t) {
    this.t = t;
  }

  setData(analysis) {
    this.analysis = analysis;
  }

  setMembraneType(type) {
    this.membraneType = type === 'erythrocyte' ? 'erythrocyte' : 'bacteria';
  }

  togglePause() {
    this.paused = !this.paused;
    return this.paused;
  }

  _initParticles() {
    this.particles = [];
    for (let i = 0; i < 42; i++) {
      this.particles.push({
        x: Math.random(),
        y: 0.72 + Math.random() * 0.25,
        vx: (Math.random() - 0.5) * 0.0022,
        vy: -(0.0018 + Math.random() * 0.0032),
        size: 1.8 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
        leaking: i < 24,
      });
    }
    this.micelles = [];
    for (let i = 0; i < 6; i++) {
      this.micelles.push({
        x: 0.16 + (i / 5) * 0.68,
        offset: i * 1.15,
        r: 10 + (i % 3) * 2.5,
      });
    }
  }

  _startLoop() {
    const step = () => {
      if (!this.paused) {
        this.time += 0.018;
      }
      this.render();
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  _computeEffectiveBehavior() {
    if (!this.analysis) {
      return { mode: 'weak', intensity: 0, stateKey: 'memStateIntact', statusColor: '#34D399' };
    }
    const { mechanism, bacterialAffinity, hemolysisRisk } = this.analysis;

    if (this.membraneType === 'bacteria') {
      const intensity = Math.max(0, Math.min(1, (bacterialAffinity - 25) / 68));
      if (mechanism === 'weak' || intensity < 0.22) {
        return { mode: 'weak', intensity, stateKey: 'memStateWeak', statusColor: '#94A3B8' };
      }
      if (mechanism === 'carpet') {
        return { mode: 'carpet', intensity, stateKey: 'memStateSurface', statusColor: '#38BDF8' };
      }
      return { mode: mechanism, intensity, stateKey: 'memStateDisrupted', statusColor: '#34D399' };
    } else {
      // Human Erythrocyte PC/Cholesterol membrane: governed by Hemolysis Risk!
      const intensity = Math.max(0, Math.min(1, (hemolysisRisk - 24) / 62));
      if (hemolysisRisk < 30) {
        return { mode: 'intact', intensity: 0.06, stateKey: 'memStateIntact', statusColor: '#34D399' };
      }
      if (hemolysisRisk < 55) {
        return { mode: 'carpet', intensity: intensity * 0.72, stateKey: 'memStateSurface', statusColor: '#FBBF24' };
      }
      const lyticMode = mechanism === 'barrel' ? 'barrel' : 'toroidal';
      return { mode: lyticMode, intensity: Math.max(0.65, intensity), stateKey: 'memStateHemolysis', statusColor: '#F87171' };
    }
  }

  /**
   * Draw an amphipathic α-helical peptide cylinder with gold hydrophobic & cyan polar faces.
   */
  _drawPeptideHelix(ctx, x, y, angle, lengthPx, radiusPx, chargePositive = true) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const halfL = lengthPx / 2;
    const r = radiusPx;

    // Subtle glowing aura
    ctx.shadowColor = chargePositive ? 'rgba(56, 189, 248, 0.35)' : 'rgba(248, 113, 113, 0.35)';
    ctx.shadowBlur = 10;

    // Upper half = Polar / Cationic face (Cyan-Blue)
    ctx.beginPath();
    ctx.roundRect(-halfL, -r, lengthPx, r, [r, r, 0, 0]);
    const polarGrad = ctx.createLinearGradient(0, -r, 0, 0);
    polarGrad.addColorStop(0, chargePositive ? '#38BDF8' : '#F87171');
    polarGrad.addColorStop(1, chargePositive ? '#0284C7' : '#DC2626');
    ctx.fillStyle = polarGrad;
    ctx.fill();

    // Lower half = Hydrophobic face (Gold-Amber)
    ctx.beginPath();
    ctx.roundRect(-halfL, 0, lengthPx, r, [0, 0, r, r]);
    const hydroGrad = ctx.createLinearGradient(0, 0, 0, r);
    hydroGrad.addColorStop(0, '#F59E0B');
    hydroGrad.addColorStop(1, '#FDE047');
    ctx.fillStyle = hydroGrad;
    ctx.fill();

    // Helical ribbon turn notches across cylinder
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(11, 19, 32, 0.42)';
    ctx.lineWidth = 1.25;
    const turns = 5;
    for (let t = 1; t < turns; t++) {
      const tx = -halfL + (t / turns) * lengthPx;
      ctx.beginPath();
      ctx.moveTo(tx - 3, -r + 1);
      ctx.quadraticCurveTo(tx + 2, 0, tx - 3, r - 1);
      ctx.stroke();
    }

    // Crisp rim outline
    ctx.beginPath();
    ctx.roundRect(-halfL, -r, lengthPx, r * 2, r);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Positive charge mini-glyphs on cyan side
    if (chargePositive) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+', -halfL * 0.52, -r * 0.48);
      ctx.fillText('+', 0, -r * 0.48);
      ctx.fillText('+', halfL * 0.52, -r * 0.48);
    }

    ctx.restore();
  }

  _drawLipid(ctx, hx, hy, dirY, tailLen, sway, isBacteria, showCholesterol) {
    // Dual acyl hydrophobic tails
    ctx.save();
    ctx.strokeStyle = isBacteria ? 'rgba(217, 174, 96, 0.48)' : 'rgba(226, 178, 126, 0.46)';
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';

    for (const offset of [-2.6, 2.6]) {
      ctx.beginPath();
      ctx.moveTo(hx + offset, hy + dirY * 5);
      ctx.bezierCurveTo(
        hx + offset + sway * 0.7,
        hy + dirY * (tailLen * 0.42),
        hx + offset - sway * 0.8,
        hy + dirY * (tailLen * 0.72),
        hx + offset + sway * 0.35,
        hy + dirY * tailLen
      );
      ctx.stroke();
    }

    // Embedded Cholesterol rigid sterol wedge in Erythrocyte PC/Chol bilayer
    if (!isBacteria && showCholesterol) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.62)';
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.5)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.roundRect(hx + 5.2, hy + (dirY > 0 ? 7 : -26), 4.2, 19, 1.5);
      ctx.fill();
      ctx.stroke();
    }

    // Phospholipid polar headgroup sphere
    ctx.beginPath();
    ctx.arc(hx, hy, 5.4, 0, Math.PI * 2);
    const hg = ctx.createRadialGradient(hx - 1.5, hy - 1.5, 0.8, hx, hy, 5.6);
    if (isBacteria) {
      // Anionic PG/Cardiolipin headgroup (cyan-teal glow)
      hg.addColorStop(0, '#67E8F9');
      hg.addColorStop(1, '#0891B2');
    } else {
      // Zwitterionic neutral PC headgroup (warm pearl/coral)
      hg.addColorStop(0, '#FDA4AF');
      hg.addColorStop(1, '#BE123C');
    }
    ctx.fillStyle = hg;
    ctx.fill();

    // Charge glyph (− for anionic bacterial PG, ± dot for neutral RBC PC)
    ctx.fillStyle = 'rgba(11, 19, 32, 0.82)';
    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isBacteria ? '−' : '·', hx, hy + 0.4);
    ctx.restore();
  }

  render() {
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
    const isBacteria = this.membraneType === 'bacteria';
    const behavior = this._computeEffectiveBehavior();
    const { mode, intensity, stateKey, statusColor } = behavior;

    // Smooth interpolation of disruption & pore aperture
    this.smoothDisruption += (intensity - this.smoothDisruption) * 0.08;
    const targetPore = (mode === 'toroidal' || mode === 'barrel') ? 54 * intensity : 0;
    this.smoothPoreWidth += (targetPore - this.smoothPoreWidth) * 0.08;

    const midY = h * 0.56;
    const bilayerHalf = Math.min(54, h * 0.145);
    const topY = midY - bilayerHalf;
    const botY = midY + bilayerHalf;
    const cx = w * 0.5;

    // 1. Background Layers: Aqueous Top, Hydrophobic Core, Cytoplasmic Bottom
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#091220');
    bg.addColorStop(0.38, '#0D1A2E');
    bg.addColorStop(0.56, isBacteria ? '#11192B' : '#1A1220');
    bg.addColorStop(0.76, isBacteria ? '#0A1C26' : '#1E0E18');
    bg.addColorStop(1, isBacteria ? '#07141D' : '#140910');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle hydrophobic core shading band
    ctx.fillStyle = isBacteria ? 'rgba(217, 119, 6, 0.065)' : 'rgba(244, 63, 94, 0.06)';
    ctx.fillRect(0, topY, w, bilayerHalf * 2);

    // Glowing water channel inside an open pore
    if (this.smoothPoreWidth > 6) {
      const poreGrad = ctx.createRadialGradient(cx, midY, 4, cx, midY, this.smoothPoreWidth * 1.45);
      poreGrad.addColorStop(0, isBacteria ? 'rgba(56, 189, 248, 0.30)' : 'rgba(248, 113, 113, 0.34)');
      poreGrad.addColorStop(0.65, isBacteria ? 'rgba(2, 132, 199, 0.10)' : 'rgba(220, 38, 38, 0.12)');
      poreGrad.addColorStop(1, 'rgba(11, 19, 32, 0)');
      ctx.fillStyle = poreGrad;
      ctx.fillRect(cx - this.smoothPoreWidth * 1.5, topY - 22, this.smoothPoreWidth * 3, bilayerHalf * 2 + 44);
    }

    // 2. Render Upper & Lower Phospholipid Leaflets
    const lipidSpacing = 14.5;
    const numLipids = Math.floor((w - 24) / lipidSpacing);
    const startX = (w - (numLipids - 1) * lipidSpacing) / 2;

    for (let i = 0; i < numLipids; i++) {
      const lx = startX + i * lipidSpacing;
      const distCenter = Math.abs(lx - cx);
      const waveAmp = mode === 'carpet' ? 3.2 + 5.2 * this.smoothDisruption : 2.2;
      const wave = Math.sin(this.time * 2.2 + i * 0.42) * waveAmp;
      const sway = Math.sin(this.time * 2.6 + i * 0.65) * 4.0;
      const showChol = (i % 3 === 1);

      // Skip lipids inside the open pore core
      if (this.smoothPoreWidth > 10 && distCenter < this.smoothPoreWidth * 0.88) {
        continue;
      }

      let upperY = topY + wave;
      let lowerY = botY - wave * 0.7;
      let upperTail = bilayerHalf - 7;
      let lowerTail = bilayerHalf - 7;

      // Toroidal Pore curvature: lipids near pore edge bend inward!
      if (mode === 'toroidal' && this.smoothPoreWidth > 10) {
        const edgeDist = distCenter - this.smoothPoreWidth * 0.88;
        if (edgeDist < 38) {
          const bend = Math.pow(1 - edgeDist / 38, 1.65) * this.smoothDisruption;
          upperY += bend * (bilayerHalf * 0.62);
          lowerY -= bend * (bilayerHalf * 0.62);
          upperTail = Math.max(14, upperTail * (1 - bend * 0.45));
          lowerTail = Math.max(14, lowerTail * (1 - bend * 0.45));
        }
      }

      // Carpet disruption thinning & depression
      if (mode === 'carpet' && this.smoothDisruption > 0.2) {
        const localBump = Math.sin(this.time * 3.1 + i * 0.85) * 4.5 * this.smoothDisruption;
        upperY += localBump + 4 * this.smoothDisruption;
      }

      this._drawLipid(ctx, lx, upperY, 1, upperTail, sway, isBacteria, showChol);
      this._drawLipid(ctx, lx, lowerY, -1, lowerTail, -sway, isBacteria, showChol);
    }

    // Extra curved rim headgroups lining a Toroidal Pore wall
    if (mode === 'toroidal' && this.smoothPoreWidth > 16) {
      for (const side of [-1, 1]) {
        const rimX = cx + side * (this.smoothPoreWidth * 0.82);
        const rimY = midY + Math.sin(this.time * 2.5 + side) * 2;
        ctx.save();
        ctx.beginPath();
        ctx.arc(rimX, rimY, 5.3, 0, Math.PI * 2);
        ctx.fillStyle = isBacteria ? '#22D3EE' : '#FB7185';
        ctx.fill();
        ctx.restore();
      }
    }

    // 3. Cytoplasmic Ions / Hemoglobin Leakage Particles
    const leakageRate = (mode === 'toroidal' || mode === 'barrel')
      ? this.smoothDisruption
      : mode === 'carpet'
        ? this.smoothDisruption * 0.58
        : 0;

    for (const p of this.particles) {
      if (!this.paused) {
        if (p.leaking && leakageRate > 0.25) {
          // Funnel upward through pore (or diffuse through carpet defects)
          if (mode === 'toroidal' || mode === 'barrel') {
            const targetX = 0.5 + Math.sin(this.time * 2 + p.phase) * 0.055;
            if (p.y > 0.34 && p.y < 0.78) {
              p.x += (targetX - p.x) * 0.07;
            } else {
              p.x += p.vx * 1.4;
            }
            p.y += p.vy * (0.9 + leakageRate * 1.6);
          } else {
            // Carpet diffuse leakage across damaged regions
            p.x += p.vx + Math.sin(this.time + p.phase) * 0.0008;
            p.y += p.vy * (0.65 + leakageRate);
          }
          if (p.y < 0.08) {
            p.y = 0.78 + Math.random() * 0.18;
            p.x = 0.18 + Math.random() * 0.64;
          }
        } else {
          // Contained gently inside cytoplasm
          p.x += p.vx;
          p.y += Math.sin(this.time * 1.6 + p.phase) * 0.0008;
          if (p.x < 0.06 || p.x > 0.94) p.vx *= -1;
          if (p.y < 0.74) p.y = 0.76 + Math.random() * 0.18;
          if (p.y > 0.95) p.y = 0.94;
        }
      }

      const px = p.x * w;
      const py = p.y * h;
      const escaped = py < topY - 4;

      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, escaped ? p.size * 1.15 : p.size, 0, Math.PI * 2);
      if (isBacteria) {
        ctx.fillStyle = escaped ? 'rgba(52, 211, 153, 0.92)' : 'rgba(56, 189, 248, 0.55)';
      } else {
        ctx.fillStyle = escaped ? 'rgba(248, 113, 113, 0.95)' : 'rgba(225, 29, 72, 0.62)';
      }
      if (escaped) {
        ctx.shadowColor = isBacteria ? '#34D399' : '#F87171';
        ctx.shadowBlur = 8;
      }
      ctx.fill();
      ctx.restore();
    }

    // 4. Amphipathic Helical Peptides Performing Predicted Mechanism
    const netPos = !this.analysis || this.analysis.netCharge >= 0;
    const pepLen = 46;
    const pepRad = 7;

    if (mode === 'barrel') {
      // Vertical transmembrane stave bundle + 2 approaching peptides
      const staves = [
        { dx: -this.smoothPoreWidth * 0.62, dy: 0, rot: Math.PI / 2 },
        { dx: -this.smoothPoreWidth * 0.26, dy: -4, rot: Math.PI / 2 },
        { dx: this.smoothPoreWidth * 0.26, dy: 4, rot: Math.PI / 2 },
        { dx: this.smoothPoreWidth * 0.62, dy: 0, rot: Math.PI / 2 },
      ];
      staves.forEach((s, idx) => {
        const bob = Math.sin(this.time * 2.4 + idx * 1.3) * 3.5;
        this._drawPeptideHelix(ctx, cx + s.dx, midY + s.dy + bob, s.rot, bilayerHalf * 1.85, pepRad, netPos);
      });
      // 2 surface-approaching helices
      this._drawPeptideHelix(ctx, w * 0.20, topY - 34 + Math.sin(this.time * 1.8) * 6, 0.18, pepLen, pepRad, netPos);
      this._drawPeptideHelix(ctx, w * 0.80, topY - 38 + Math.cos(this.time * 1.7) * 6, -0.22, pepLen, pepRad, netPos);
    } else if (mode === 'toroidal') {
      // Tilted amphipathic helices lining the inward-curving toroidal pore + surface dockers
      const tilt = 0.95 + Math.sin(this.time * 1.9) * 0.08;
      const offset = Math.max(22, this.smoothPoreWidth * 0.52);
      this._drawPeptideHelix(ctx, cx - offset, midY - 2, tilt, bilayerHalf * 1.72, pepRad, netPos);
      this._drawPeptideHelix(ctx, cx + offset, midY - 2, Math.PI - tilt, bilayerHalf * 1.72, pepRad, netPos);
      // Surface-bound helices initiating curvature
      this._drawPeptideHelix(ctx, cx - offset - 68, topY - 10 + Math.sin(this.time * 2.1) * 3, 0.14, pepLen, pepRad, netPos);
      this._drawPeptideHelix(ctx, cx + offset + 68, topY - 10 + Math.cos(this.time * 2.1) * 3, -0.14, pepLen, pepRad, netPos);
      this._drawPeptideHelix(ctx, cx, topY - 62 + Math.sin(this.time * 1.5) * 7, Math.sin(this.time * 0.8) * 0.15, pepLen, pepRad, netPos);
    } else if (mode === 'carpet') {
      // Dense horizontal detergent-like coating + budding mixed lipid-peptide micelles
      const count = 5;
      for (let i = 0; i < count; i++) {
        const px = w * (0.15 + (i / (count - 1)) * 0.70);
        const bob = Math.sin(this.time * 2.8 + i * 1.1) * 3.8;
        const tilt = Math.sin(this.time * 1.9 + i) * 0.14;
        this._drawPeptideHelix(ctx, px, topY - 8 + bob, tilt, pepLen, pepRad, netPos);
      }
      // Budding lipid-peptide micelles drifting upward when disruption is high
      if (this.smoothDisruption > 0.35) {
        for (let i = 0; i < 3; i++) {
          const m = this.micelles[i];
          const cycle = ((this.time * 0.22 + m.offset) % 1);
          const mx = w * (0.26 + i * 0.24) + Math.sin(this.time * 1.5 + i) * 14;
          const my = topY - 26 - cycle * (topY - 56);
          const alpha = Math.sin(cycle * Math.PI) * 0.85 * this.smoothDisruption;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(mx, my, m.r, 0, Math.PI * 2);
          ctx.fillStyle = isBacteria ? 'rgba(8, 145, 178, 0.38)' : 'rgba(225, 29, 72, 0.38)';
          ctx.fill();
          ctx.strokeStyle = '#FBBF24';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }
    } else {
      // Intact / Weak binding: peptides tumble/drift freely above the intact membrane & bounce harmlessly
      for (let i = 0; i < 4; i++) {
        const px = w * (0.20 + i * 0.20) + Math.sin(this.time * 1.1 + i * 1.8) * 18;
        const py = topY - 54 - (i % 2) * 26 + Math.abs(Math.sin(this.time * 1.3 + i * 1.4)) * 22;
        const rot = Math.sin(this.time * 0.9 + i * 2.1) * 0.65;
        this._drawPeptideHelix(ctx, px, py, rot, pepLen, pepRad, netPos);
      }
    }

    // 5. Crisp Scientific Layer Labels & Live Status HUD
    ctx.save();
    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.textAlign = 'left';
    ctx.fillText(this.t('memLabelOuter'), 12, 46);
    ctx.fillText(this.t('memLabelCore'), 12, midY + 3);
    ctx.fillText(isBacteria ? this.t('memLabelInner') : this.t('memLabelRbcInner'), 12, h - 14);

    // Top-left live status badge
    const badgeText = this.t(stateKey);
    ctx.font = '600 10.5px "IBM Plex Sans", sans-serif';
    const textW = ctx.measureText(badgeText).width;
    ctx.fillStyle = 'rgba(11, 19, 32, 0.82)';
    ctx.beginPath();
    ctx.roundRect(12, 12, textW + 26, 22, 11);
    ctx.fill();
    ctx.strokeStyle = statusColor;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(23, 23, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = statusColor;
    ctx.fill();

    ctx.fillStyle = '#F1F5F9';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, 32, 23.5);

    // Top-right target score readout
    if (this.analysis) {
      const scoreLabel = isBacteria
        ? `PG/CL: ${Math.round(this.analysis.bacterialAffinity)}/100`
        : `RBC: ${Math.round(this.analysis.hemolysisRisk)}/100`;
      ctx.textAlign = 'right';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = statusColor;
      ctx.fillText(scoreLabel, w - 14, 23.5);
    }
    ctx.restore();

    ctx.restore();
  }
}
