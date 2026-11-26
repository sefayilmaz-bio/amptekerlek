/**
 * AMP-Tekerlek Biophysical Engine
 * Exact Eisenberg Consensus Hydrophobicity, Kyte-Doolittle Scale,
 * Boman Protein-Binding Index (Radzicka-Wolfenden), Henderson-Hasselbalch pH Charge,
 * Exact Eisenberg Hydrophobic Moment (μH, Nature 1982),
 * Bacterial Affinity, Erythrocyte Hemolysis Risk, Pore Mechanism & Rational Optimizer.
 */

export const VALID_AA = 'ACDEFGHIKLMNPQRSTVWY';

// Eisenberg Consensus Hydrophobicity Scale (Eisenberg et al., J Mol Biol 1984 / Nature 1982)
export const EISENBERG_SCALE = {
  I: 1.38, F: 1.19, V: 1.08, L: 1.06, W: 0.81,
  M: 0.64, A: 0.62, G: 0.48, C: 0.29, Y: 0.26,
  P: 0.12, T: -0.05, S: -0.18, H: -0.40, E: -0.74,
  N: -0.78, Q: -0.85, D: -0.90, K: -1.50, R: -2.53,
};

// Kyte-Doolittle Hydropathy Scale (Kyte & Doolittle, J Mol Biol 1982)
export const KYTE_DOOLITTLE = {
  I: 4.5, V: 4.2, L: 3.8, F: 2.8, C: 2.5, M: 1.9, A: 1.8,
  G: -0.4, T: -0.7, S: -0.8, W: -0.9, Y: -1.3, P: -1.6,
  H: -3.2, E: -3.5, Q: -3.5, D: -3.5, N: -3.5, K: -3.9, R: -4.5,
};

// Boman Index (Radzicka & Wolfenden cyclohexane-to-water ΔG kcal/mol; Boman, J Intern Med 2003)
export const BOMAN_SCALE = {
  L: -4.92, I: -4.92, V: -4.04, F: -2.98, M: -2.35,
  W: -2.33, A: -1.81, C: -1.28, G: -0.94, Y: 0.14,
  T: 2.57, S: 3.40, H: 4.66, Q: 5.54, K: 5.55,
  N: 6.64, E: 6.81, D: 8.72, R: 14.92, P: 0.00,
};

// Average residue molecular weights (Da, anhydrous residue mass)
export const RESIDUE_MW = {
  A: 71.08, C: 103.14, D: 115.09, E: 129.12, F: 147.18,
  G: 57.05, H: 137.14, I: 113.16, K: 128.17, L: 113.16,
  M: 131.20, N: 114.10, P: 97.12, Q: 128.13, R: 156.19,
  S: 87.08, T: 101.11, V: 99.13, W: 186.21, Y: 163.18,
};

export const AA_CLASS = {
  K: 'cationic', R: 'cationic', H: 'cationic',
  I: 'hydrophobic', L: 'hydrophobic', V: 'hydrophobic',
  F: 'hydrophobic', W: 'hydrophobic', M: 'hydrophobic', A: 'hydrophobic',
  S: 'polar', T: 'polar', N: 'polar', Q: 'polar', Y: 'polar', C: 'polar',
  D: 'anionic', E: 'anionic',
  G: 'special', P: 'special',
};

export const CLASS_COLORS = {
  cationic: { fill: '#0284C7', bright: '#38BDF8', soft: '#E0F2FE', text: '#FFFFFF' },
  hydrophobic: { fill: '#D97706', bright: '#FBBF24', soft: '#FEF3C7', text: '#0B1320' },
  polar: { fill: '#059669', bright: '#34D399', soft: '#D1FAE5', text: '#FFFFFF' },
  anionic: { fill: '#DC2626', bright: '#F87171', soft: '#FEE2E2', text: '#FFFFFF' },
  special: { fill: '#7C3AED', bright: '#A78BFA', soft: '#EDE9FE', text: '#FFFFFF' },
};

export const AA_GROUPS = [
  { key: 'cationic', residues: ['K', 'R', 'H'] },
  { key: 'hydrophobic', residues: ['I', 'L', 'V', 'F', 'W', 'M', 'A'] },
  { key: 'polar', residues: ['S', 'T', 'N', 'Q', 'Y', 'C'] },
  { key: 'anionic', residues: ['D', 'E'] },
  { key: 'special', residues: ['G', 'P'] },
];

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Residue sidechain net charge at a given pH using Henderson-Hasselbalch.
 * Calibrated so at pH 7.4: K ≈ +1.0, R ≈ +1.0, H ≈ +0.10, D ≈ -1.0, E ≈ -1.0.
 */
export function residueChargeAtPh(aa, ph = 7.4) {
  switch (aa) {
    case 'K': return 1 / (1 + Math.pow(10, ph - 10.53));
    case 'R': return 1 / (1 + Math.pow(10, ph - 12.48));
    case 'H': return 1 / (1 + Math.pow(10, ph - 6.45));
    case 'D': return -1 / (1 + Math.pow(10, 3.86 - ph));
    case 'E': return -1 / (1 + Math.pow(10, 4.25 - ph));
    case 'C': return -1 / (1 + Math.pow(10, 8.33 - ph));
    case 'Y': return -1 / (1 + Math.pow(10, 10.07 - ph));
    default: return 0;
  }
}

/**
 * Clean & validate a FASTA or plain sequence string.
 */
export function parseAndValidateSequence(rawInput) {
  const lines = (rawInput || '').split(/\r?\n/);
  let parsedName = '';
  const seqParts = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('>')) {
      if (!parsedName) parsedName = trimmed.slice(1).trim();
      continue;
    }
    seqParts.push(trimmed.replace(/\s+/g, '').toUpperCase());
  }
  const sequence = seqParts.join('');
  if (!sequence) {
    return { valid: false, errorKey: 'errEmpty', detail: '', sequence: '', parsedName };
  }
  const invalid = [...new Set([...sequence].filter((ch) => !VALID_AA.includes(ch)))];
  if (invalid.length > 0) {
    return { valid: false, errorKey: 'errInvalidChars', detail: invalid.join(', '), sequence, parsedName };
  }
  if (sequence.length < 6 || sequence.length > 60) {
    return { valid: false, errorKey: 'errLength', detail: String(sequence.length), sequence, parsedName };
  }
  return { valid: true, errorKey: null, detail: '', sequence, parsedName };
}

/**
 * Compute full biophysical, structural & pharmacological profile of a peptide.
 */
export function analyzePeptide(sequence, options = {}) {
  const seq = (sequence || '').toUpperCase();
  const n = seq.length;
  const angleDeg = options.angleDeg ?? 100;
  const amidated = Boolean(options.amidated);
  const ph = options.ph ?? 7.4;

  const theta = (angleDeg * Math.PI) / 180;

  let sumH = 0;
  let sumKD = 0;
  let sumBoman = 0;
  let mw = 18.015 - (amidated ? 0.984 : 0); // H2O minus amidation mass diff
  let netCharge = amidated ? 1.0 : 0.0; // N-term (+1) + C-term (-1 free / 0 amidated)

  // Vector sums using α_i = (i - 1) * θ (residue 1 at 12 o'clock on wheel)
  // Note: magnitude μH is mathematically identical to Σ H_i sin(iθ), Σ H_i cos(iθ)
  let sumSin = 0;
  let sumCos = 0;
  // Also canonical i*θ sums for exact formula verification
  let canonSin = 0;
  let canonCos = 0;

  let hydroCount = 0;
  let cationicCount = 0;
  let anionicCount = 0;
  let wliCount = 0;
  let trpCount = 0;
  let proCount = 0;

  let maxHydroRun = 0;
  let curHydroRun = 0;

  for (let idx = 0; idx < n; idx++) {
    const aa = seq[idx];
    const h = EISENBERG_SCALE[aa];
    const kd = KYTE_DOOLITTLE[aa];
    const b = BOMAN_SCALE[aa];
    const q = residueChargeAtPh(aa, ph);

    sumH += h;
    sumKD += kd;
    sumBoman += b;
    mw += RESIDUE_MW[aa];
    netCharge += q;

    const wheelAngle = idx * theta;
    sumSin += h * Math.sin(wheelAngle);
    sumCos += h * Math.cos(wheelAngle);

    const canonAngle = (idx + 1) * theta;
    canonSin += h * Math.sin(canonAngle);
    canonCos += h * Math.cos(canonAngle);

    const cls = AA_CLASS[aa];
    if (cls === 'hydrophobic') hydroCount++;
    if (cls === 'cationic') cationicCount++;
    if (cls === 'anionic') anionicCount++;
    if (aa === 'W' || aa === 'L' || aa === 'I') wliCount++;
    if (aa === 'W') trpCount++;
    if (aa === 'P') proCount++;

    if ('ILVFWMA'.includes(aa)) {
      curHydroRun += 1.0;
    } else if ('GPSTCY'.includes(aa)) {
      curHydroRun += 0.45;
    } else {
      curHydroRun = 0;
    }
    if (curHydroRun > maxHydroRun) maxHydroRun = curHydroRun;
  }

  const meanH = sumH / n;
  const gravy = sumKD / n;
  const bomanIndex = sumBoman / n;
  const muH = Math.sqrt(sumSin * sumSin + sumCos * sumCos) / n;
  const vectorAngleRad = Math.atan2(sumSin, sumCos); // 0 = top (12 o'clock), clockwise positive
  const vectorAngleDeg = ((vectorAngleRad * 180) / Math.PI + 360) % 360;
  const canonicalPhiDeg = ((Math.atan2(canonSin, canonCos) * 180) / Math.PI + 360) % 360;

  // Per-residue detailed data & Amphipathic Face Separation Score
  const residues = [];
  let correctFaceWeighted = 0;
  let totalWeight = 0;
  let hydroFaceSumH = 0;
  let hydroFaceN = 0;
  let polarFaceSumH = 0;
  let polarFaceN = 0;

  for (let idx = 0; idx < n; idx++) {
    const aa = seq[idx];
    const h = EISENBERG_SCALE[aa];
    const kd = KYTE_DOOLITTLE[aa];
    const q = residueChargeAtPh(aa, ph);
    const angleRad = idx * theta;
    const angleNormalizedDeg = ((idx * angleDeg) % 360 + 360) % 360;
    const projection = Math.cos(angleRad - vectorAngleRad); // > 0 = hydrophobic hemisphere
    const face = projection >= 0 ? 'hydrophobic' : 'polar';

    if (face === 'hydrophobic') {
      hydroFaceSumH += h;
      hydroFaceN++;
    } else {
      polarFaceSumH += h;
      polarFaceN++;
    }

    const weight = Math.abs(h) + 0.15;
    totalWeight += weight;
    if ((h > 0 && projection >= 0) || (h <= 0 && projection < 0)) {
      correctFaceWeighted += weight;
    }

    residues.push({
      index: idx,
      position: idx + 1,
      aa,
      aaClass: AA_CLASS[aa],
      eisenberg: h,
      kyteDoolittle: kd,
      boman: BOMAN_SCALE[aa],
      charge: q,
      angleRad,
      angleDeg: angleNormalizedDeg,
      ring: Math.floor(idx / 18),
      projection,
      face,
    });
  }

  const faceSeparation = totalWeight > 0 ? clamp((correctFaceWeighted / totalWeight) * 100, 0, 100) : 50;
  const hydroFaceMeanH = hydroFaceN > 0 ? hydroFaceSumH / hydroFaceN : 0;
  const polarFaceMeanH = polarFaceN > 0 ? polarFaceSumH / polarFaceN : 0;

  // Sliding window amphipathicity profile (window = min(11, n))
  const windowSize = Math.min(11, n);
  const windowProfile = [];
  let maxWindowMuH = 0;
  let maxWindowH = -10;

  for (let start = 0; start <= n - windowSize; start++) {
    let ws = 0;
    let wc = 0;
    let wH = 0;
    let wQ = 0;
    for (let k = 0; k < windowSize; k++) {
      const aa = seq[start + k];
      const h = EISENBERG_SCALE[aa];
      ws += h * Math.sin(k * theta);
      wc += h * Math.cos(k * theta);
      wH += h;
      wQ += residueChargeAtPh(aa, ph);
    }
    const localMuH = Math.sqrt(ws * ws + wc * wc) / windowSize;
    const localH = wH / windowSize;
    if (localMuH > maxWindowMuH) maxWindowMuH = localMuH;
    if (localH > maxWindowH) maxWindowH = localH;
    windowProfile.push({
      startPos: start + 1,
      endPos: start + windowSize,
      centerPos: start + 1 + (windowSize - 1) / 2,
      muH: localMuH,
      meanH: localH,
      netCharge: wQ,
      subseq: seq.slice(start, start + windowSize),
    });
  }

  // Biophysical Pharmacology Scores
  const hydroFraction = hydroCount / n;
  const wliFraction = wliCount / n;
  const trpFraction = trpCount / n;
  const proFraction = proCount / n;
  const effMuH = 0.60 * muH + 0.40 * maxWindowMuH;

  // 1. Bacterial Membrane Affinity (0–100)
  let chargeTerm;
  if (netCharge <= 0) {
    chargeTerm = Math.max(0, 12 + netCharge * 4);
  } else if (netCharge <= 7.5) {
    chargeTerm = 12 + 37 * (1 - Math.exp(-netCharge / 2.5));
  } else {
    chargeTerm = 49 - Math.min(12, (netCharge - 7.5) * 2.0);
  }
  const amphiTerm = 37 * clamp((effMuH - 0.10) / 0.48, 0, 1.06);
  const hydroPartTerm = 16 * Math.exp(-Math.pow((meanH - 0.08) / 0.55, 2));
  const trpInterfacialBonus = Math.min(14, trpFraction * 36);
  const bacterialAffinity = clamp(chargeTerm + amphiTerm + hydroPartTerm + trpInterfacialBonus, 0, 100);

  // 2. Human Erythrocyte Hemolysis Risk (0–100)
  // Spikes sharply with high <H> (>0.25), positive GRAVY, bulky W/L/I hydrophobic core,
  // and uninterrupted transmembrane-length hydrophobic patches (e.g., Melittin 1–20).
  const hMeanRisk = 30 * clamp((meanH - 0.05) / 0.40, 0, 1.35) + 38 * clamp((meanH - 0.25) / 0.28, 0, 1.25);
  const gravyRisk = 27 * clamp((gravy + 0.04) / 0.44, 0, 1.25);
  const runRisk = 40 * clamp((maxHydroRun - 4.6) / 5.8, 0, 1.30);
  const wliRisk = 42 * clamp((wliFraction - 0.16) / 0.21, 0, 1.30) + 30 * clamp((trpFraction - 0.08) / 0.24, 0, 1.20);
  const amphiBaseline = 12 * clamp((effMuH - 0.36) / 0.40, 0, 1.05);
  const amphiAmplifier = 0.72 + 0.48 * clamp(effMuH / 0.52, 0, 1.15);
  const chargeShield = 1.0 - 0.22 * clamp((netCharge / n - 0.13) / 0.16, 0, 1.0);

  const rawHemolysis = (
    hMeanRisk * 0.72 +
    gravyRisk * 0.72 +
    runRisk * 0.88 +
    wliRisk * 0.82 +
    amphiBaseline
  ) * amphiAmplifier * chargeShield;

  const hemolysisRisk = clamp(rawHemolysis, 4, 98);

  // Therapeutic Selectivity Ratio (higher is better; normalized proxy ~ 0.1 to 20+)
  const selectivityRatio = Number((bacterialAffinity / Math.max(8, hemolysisRisk)).toFixed(2));

  // 3. Predicted Membrane Disruption Mechanism
  let mechanism = 'weak';
  if (bacterialAffinity < 40 && hemolysisRisk < 35) {
    mechanism = 'weak';
  } else if (proFraction >= 0.15 && muH < 0.34) {
    mechanism = 'carpet';
  } else if ((maxHydroRun >= 8.0 && (meanH > 0.08 || gravy > 0.18)) || (meanH > 0.32 && effMuH > 0.35)) {
    mechanism = 'barrel';
  } else if (effMuH >= 0.38 && netCharge >= 2.5 && n <= 30) {
    mechanism = 'toroidal';
  } else if (netCharge >= 4.5 && (n > 28 || bomanIndex > 1.5 || effMuH >= 0.32)) {
    mechanism = 'carpet';
  } else if (effMuH >= 0.34) {
    mechanism = 'toroidal';
  } else {
    mechanism = bacterialAffinity >= 45 ? 'carpet' : 'weak';
  }

  // Assessment category
  let assessmentKey = 'assessSelective';
  if (bacterialAffinity < 48) {
    assessmentKey = 'assessWeak';
  } else if (hemolysisRisk >= 58) {
    assessmentKey = 'assessHemolytic';
  } else if (hemolysisRisk >= 32) {
    assessmentKey = 'assessModerate';
  }

  return {
    sequence: seq,
    length: n,
    angleDeg,
    amidated,
    ph,
    molecularWeight: mw,
    meanH,
    gravy,
    bomanIndex,
    muH,
    maxWindowMuH,
    maxWindowH,
    effMuH,
    vectorAngleRad,
    vectorAngleDeg,
    canonicalPhiDeg,
    netCharge,
    faceSeparation,
    hydroFaceMeanH,
    polarFaceMeanH,
    hydroCount,
    cationicCount,
    anionicCount,
    hydroFraction,
    wliFraction,
    trpFraction,
    proFraction,
    maxHydroRun,
    bacterialAffinity,
    hemolysisRisk,
    selectivityRatio,
    mechanism,
    assessmentKey,
    residues,
    windowSize,
    windowProfile,
  };
}

/**
 * One-Click Rational Therapeutic Optimizer ("Seçiciliği Artır / Hemolizi Azalt")
 * Iteratively evaluates single-residue substitutions (up to 3 steps) to:
 *  - slash erythrocyte Hemolysis Risk if elevated, OR
 *  - boost bacterial affinity & amphipathic moment if weak,
 * while strictly maintaining strong μH and antimicrobial potency.
 */
export function optimizePeptideSelectivity(sequence, options = {}, maxSteps = 3) {
  let current = sequence.toUpperCase();
  const initialAnalysis = analyzePeptide(current, options);
  const mutations = [];

  const isWeakMode = initialAnalysis.bacterialAffinity < 68 && initialAnalysis.hemolysisRisk < 35;
  const reduceHemoCandidates = ['K', 'R', 'S', 'Q', 'A', 'N'];
  const boostActivityCandidates = ['K', 'R', 'L', 'F', 'I'];

  for (let step = 0; step < maxSteps; step++) {
    const base = analyzePeptide(current, options);
    const baseScore = isWeakMode
      ? base.bacterialAffinity * 1.4 - base.hemolysisRisk * 0.9 + base.muH * 35
      : base.bacterialAffinity - 1.38 * base.hemolysisRisk + 28 * base.muH;

    let bestChoice = null;
    let bestScore = baseScore;

    for (let i = 0; i < current.length; i++) {
      const orig = current[i];
      const resInfo = base.residues[i];

      let pool;
      if (isWeakMode) {
        // Place K/R on polar face, L/F on hydrophobic face
        pool = resInfo.face === 'polar' ? ['K', 'R'] : ['L', 'F', 'I'];
      } else {
        // Target bulky/excessive hydrophobic patches or neutral interface residues
        if (!'ILVFWMA'.includes(orig)) continue;
        pool = reduceHemoCandidates;
      }

      for (const aa of pool) {
        if (aa === orig) continue;
        const candidateSeq = current.slice(0, i) + aa + current.slice(i + 1);
        const res = analyzePeptide(candidateSeq, options);

        if (isWeakMode) {
          if (res.hemolysisRisk > 42) continue;
          if (res.bacterialAffinity <= base.bacterialAffinity + 1.5) continue;
        } else {
          if (res.bacterialAffinity < Math.max(72, base.bacterialAffinity - 7.5)) continue;
          if (res.hemolysisRisk >= base.hemolysisRisk - 2.0) continue;
        }

        const score = isWeakMode
          ? res.bacterialAffinity * 1.4 - res.hemolysisRisk * 0.9 + res.muH * 35
          : res.bacterialAffinity - 1.38 * res.hemolysisRisk + 28 * res.muH;

        if (score > bestScore) {
          bestScore = score;
          bestChoice = {
            sequence: candidateSeq,
            position: i + 1,
            from: orig,
            to: aa,
            label: `${orig}${i + 1}${aa}`,
            analysis: res,
          };
        }
      }
    }

    if (!bestChoice) break;
    current = bestChoice.sequence;
    mutations.push(bestChoice);

    if (!isWeakMode && bestChoice.analysis.hemolysisRisk <= 21 && bestChoice.analysis.bacterialAffinity >= 84) {
      break;
    }
    if (isWeakMode && bestChoice.analysis.bacterialAffinity >= 84 && bestChoice.analysis.hemolysisRisk <= 25) {
      break;
    }
  }

  return {
    improved: mutations.length > 0,
    sequence: current,
    mutations,
    before: initialAnalysis,
    after: analyzePeptide(current, options),
  };
}
