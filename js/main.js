import { createTranslator } from './i18n.js';
import { PRESETS, CUSTOM_EXAMPLES, getPresetById } from './presets.js';
import {
  AA_GROUPS,
  CLASS_COLORS,
  analyzePeptide,
  optimizePeptideSelectivity,
  parseAndValidateSequence,
} from './peptide_physics.js';
import { HelicalWheelCanvas } from './canvas_wheel.js';
import { MembraneSimCanvas } from './canvas_membrane.js';
import { BiophysicalProfileCanvas } from './canvas_profile.js';

const state = {
  lang: 'tr',
  presetId: 'melittin',
  isCustom: false,
  customName: '',
  customDefaultAmidated: true,
  originalSequence: '',
  sequence: '',
  angleDeg: 100,
  amidated: true,
  ph: 7.4,
  selectedIndex: 0,
  membraneType: 'bacteria',
  analyticsTab: 'phase',
  showSectors: true,
  showIndices: true,
  toastTimer: null,
};

const els = {
  appTitle: document.getElementById('appTitle'),
  appSubtitle: document.getElementById('appSubtitle'),
  headerPresetLabel: document.getElementById('headerPresetLabel'),
  presetSelect: document.getElementById('presetSelect'),
  btnCustomModal: document.getElementById('btnCustomModal'),
  lblBtnCustom: document.getElementById('lblBtnCustom'),
  exportDropdown: document.getElementById('exportDropdown'),
  btnExportMenu: document.getElementById('btnExportMenu'),
  lblBtnExport: document.getElementById('lblBtnExport'),
  exportMenu: document.getElementById('exportMenu'),
  lblExportFasta: document.getElementById('lblExportFasta'),
  lblExportCsv: document.getElementById('lblExportCsv'),
  lblExportJson: document.getElementById('lblExportJson'),
  langTr: document.getElementById('langTr'),
  langEn: document.getElementById('langEn'),

  lblCtrlConformation: document.getElementById('lblCtrlConformation'),
  angleControls: document.getElementById('angleControls'),
  lblConfAlpha: document.getElementById('lblConfAlpha'),
  lblConf310: document.getElementById('lblConf310'),
  lblConfBeta: document.getElementById('lblConfBeta'),
  toggleAmidation: document.getElementById('toggleAmidation'),
  lblCtrlAmidation: document.getElementById('lblCtrlAmidation'),
  lblCtrlAmidationHint: document.getElementById('lblCtrlAmidationHint'),
  lblCtrlPh: document.getElementById('lblCtrlPh'),
  phSlider: document.getElementById('phSlider'),
  phValueDisplay: document.getElementById('phValueDisplay'),
  phTagDisplay: document.getElementById('phTagDisplay'),
  btnOptimize: document.getElementById('btnOptimize'),
  lblBtnOptimize: document.getElementById('lblBtnOptimize'),
  btnReset: document.getElementById('btnReset'),
  lblBtnReset: document.getElementById('lblBtnReset'),

  lblMutationsApplied: document.getElementById('lblMutationsApplied'),
  mutationChips: document.getElementById('mutationChips'),
  toastBanner: document.getElementById('toastBanner'),

  lblKpiMuH: document.getElementById('lblKpiMuH'),
  badgeMuH: document.getElementById('badgeMuH'),
  valMuH: document.getElementById('valMuH'),
  valPhi: document.getElementById('valPhi'),
  lblFaceSep: document.getElementById('lblFaceSep'),
  valFaceSep: document.getElementById('valFaceSep'),
  valMaxWMuH: document.getElementById('valMaxWMuH'),

  lblKpiChargeBoman: document.getElementById('lblKpiChargeBoman'),
  badgeCharge: document.getElementById('badgeCharge'),
  valCharge: document.getElementById('valCharge'),
  valBoman: document.getElementById('valBoman'),
  lblMeanH: document.getElementById('lblMeanH'),
  valMeanH: document.getElementById('valMeanH'),
  lblGravy: document.getElementById('lblGravy'),
  valGravy: document.getElementById('valGravy'),

  lblKpiBacteria: document.getElementById('lblKpiBacteria'),
  badgeMechanism: document.getElementById('badgeMechanism'),
  valBactScore: document.getElementById('valBactScore'),
  meterBact: document.getElementById('meterBact'),
  valMechSub: document.getElementById('valMechSub'),

  lblKpiHemolysis: document.getElementById('lblKpiHemolysis'),
  badgeHemolysis: document.getElementById('badgeHemolysis'),
  valHemoScore: document.getElementById('valHemoScore'),
  meterHemo: document.getElementById('meterHemo'),
  lblSelectivity: document.getElementById('lblSelectivity'),
  valSelectivity: document.getElementById('valSelectivity'),

  lblWheelTitle: document.getElementById('lblWheelTitle'),
  lblWheelHint: document.getElementById('lblWheelHint'),
  chkSectors: document.getElementById('chkSectors'),
  chkIndices: document.getElementById('chkIndices'),
  lblWheelSectorToggle: document.getElementById('lblWheelSectorToggle'),
  lblWheelIndexToggle: document.getElementById('lblWheelIndexToggle'),
  lblLegCationic: document.getElementById('lblLegCationic'),
  lblLegHydro: document.getElementById('lblLegHydro'),
  lblLegPolar: document.getElementById('lblLegPolar'),
  lblLegAnionic: document.getElementById('lblLegAnionic'),
  lblLegSpecial: document.getElementById('lblLegSpecial'),

  lblMembraneTitle: document.getElementById('lblMembraneTitle'),
  valMechDesc: document.getElementById('valMechDesc'),
  btnTogglePause: document.getElementById('btnTogglePause'),
  lblPlayPause: document.getElementById('lblPlayPause'),
  membraneControls: document.getElementById('membraneControls'),
  lblMemBacteria: document.getElementById('lblMemBacteria'),
  lblMemErythrocyte: document.getElementById('lblMemErythrocyte'),

  lblMutatorTitle: document.getElementById('lblMutatorTitle'),
  lblMutatorHint: document.getElementById('lblMutatorHint'),
  sequenceStrip: document.getElementById('sequenceStrip'),
  inspBadge: document.getElementById('inspBadge'),
  inspName: document.getElementById('inspName'),
  inspClass: document.getElementById('inspClass'),
  inspMetrics: document.getElementById('inspMetrics'),
  aaPalette: document.getElementById('aaPalette'),

  lblAnalyticsTitle: document.getElementById('lblAnalyticsTitle'),
  analyticsTabs: document.getElementById('analyticsTabs'),
  lblTabPhase: document.getElementById('lblTabPhase'),
  lblTabProfile: document.getElementById('lblTabProfile'),

  lblBioCardTitle: document.getElementById('lblBioCardTitle'),
  bioTag: document.getElementById('bioTag'),
  bioPeptideName: document.getElementById('bioPeptideName'),
  bioDescription: document.getElementById('bioDescription'),
  lblBioOrigin: document.getElementById('lblBioOrigin'),
  valBioOrigin: document.getElementById('valBioOrigin'),
  lblBioLength: document.getElementById('lblBioLength'),
  valBioLength: document.getElementById('valBioLength'),
  lblBioNaturalTerm: document.getElementById('lblBioNaturalTerm'),
  valBioNaturalTerm: document.getElementById('valBioNaturalTerm'),
  lblBioHydroRatio: document.getElementById('lblBioHydroRatio'),
  valBioHydroRatio: document.getElementById('valBioHydroRatio'),
  lblBioWliRatio: document.getElementById('lblBioWliRatio'),
  valBioWliRatio: document.getElementById('valBioWliRatio'),
  bioAssessmentBox: document.getElementById('bioAssessmentBox'),
  lblBioAssessment: document.getElementById('lblBioAssessment'),
  valBioAssessment: document.getElementById('valBioAssessment'),

  lblMethodTitle: document.getElementById('lblMethodTitle'),
  lblMethod1Title: document.getElementById('lblMethod1Title'),
  lblMethod1Body: document.getElementById('lblMethod1Body'),
  lblMethod2Title: document.getElementById('lblMethod2Title'),
  lblMethod2Body: document.getElementById('lblMethod2Body'),
  lblMethod3Title: document.getElementById('lblMethod3Title'),
  lblMethod3Body: document.getElementById('lblMethod3Body'),
  lblRefsTitle: document.getElementById('lblRefsTitle'),
  lblFooterNote: document.getElementById('lblFooterNote'),

  customModal: document.getElementById('customModal'),
  lblModalTitle: document.getElementById('lblModalTitle'),
  lblModalDesc: document.getElementById('lblModalDesc'),
  lblModalName: document.getElementById('lblModalName'),
  customNameInput: document.getElementById('customNameInput'),
  lblModalSeq: document.getElementById('lblModalSeq'),
  customSeqInput: document.getElementById('customSeqInput'),
  lblModalExamples: document.getElementById('lblModalExamples'),
  exampleChips: document.getElementById('exampleChips'),
  customAmidatedInput: document.getElementById('customAmidatedInput'),
  lblModalAmidated: document.getElementById('lblModalAmidated'),
  customModalError: document.getElementById('customModalError'),
  btnCloseModal: document.getElementById('btnCloseModal'),
  btnModalCancel: document.getElementById('btnModalCancel'),
  btnModalApply: document.getElementById('btnModalApply'),
};

let t = createTranslator(state.lang);

const wheelCanvas = new HelicalWheelCanvas(
  document.getElementById('wheelCanvas'),
  document.getElementById('wheelTooltip'),
  {
    onSelectResidue: (idx) => {
      state.selectedIndex = idx;
      updateAll();
    },
  }
);

const membraneCanvas = new MembraneSimCanvas(document.getElementById('membraneCanvas'));

const profileCanvas = new BiophysicalProfileCanvas(
  document.getElementById('profileCanvas'),
  document.getElementById('profileTooltip'),
  {
    onSelectResidue: (idx) => {
      state.selectedIndex = idx;
      updateAll();
    },
  }
);

function getActiveOptions() {
  return {
    angleDeg: state.angleDeg,
    amidated: state.amidated,
    ph: state.ph,
  };
}

function showToast(msg) {
  els.toastBanner.textContent = msg;
  els.toastBanner.classList.add('visible');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    els.toastBanner.classList.remove('visible');
  }, 4200);
}

function loadPreset(presetId) {
  const preset = getPresetById(presetId);
  state.presetId = preset.id;
  state.isCustom = false;
  state.originalSequence = preset.sequence;
  state.sequence = preset.sequence;
  state.amidated = preset.defaultAmidated;
  state.angleDeg = preset.defaultAngle;
  state.selectedIndex = 0;

  syncControlsToState();
  updateAll();
}

function syncControlsToState() {
  els.toggleAmidation.checked = state.amidated;
  els.phSlider.value = state.ph.toFixed(1);
  els.angleControls.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.angle) === state.angleDeg);
  });
  els.membraneControls.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.membrane === state.membraneType);
  });
  els.analyticsTabs.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === state.analyticsTab);
  });
}

function populatePresetDropdown() {
  const prev = els.presetSelect.value;
  els.presetSelect.innerHTML = '';
  const presetsDict = t('presets');
  for (const p of PRESETS) {
    const opt = document.createElement('option');
    opt.value = p.id;
    const meta = presetsDict[p.id];
    opt.textContent = `${meta.name} (${p.sequence.length} aa)`;
    els.presetSelect.appendChild(opt);
  }
  if (state.isCustom) {
    const opt = document.createElement('option');
    opt.value = '__custom__';
    opt.textContent = `★ ${state.customName} (${state.sequence.length} aa)`;
    els.presetSelect.appendChild(opt);
    els.presetSelect.value = '__custom__';
  } else {
    els.presetSelect.value = state.presetId || prev || PRESETS[0].id;
  }
}

function applyStaticTranslations() {
  document.documentElement.lang = state.lang;
  els.appTitle.textContent = t('appTitle');
  els.appSubtitle.textContent = t('appSubtitle');
  els.headerPresetLabel.textContent = t('headerPresetLabel');
  els.lblBtnCustom.textContent = t('btnCustom');
  els.lblBtnExport.textContent = t('btnExport');
  els.lblExportFasta.textContent = t('exportFasta');
  els.lblExportCsv.textContent = t('exportCsv');
  els.lblExportJson.textContent = t('exportJson');

  els.lblCtrlConformation.textContent = t('ctrlConformation');
  els.lblConfAlpha.textContent = t('confAlpha');
  els.lblConf310.textContent = t('conf310');
  els.lblConfBeta.textContent = t('confBeta');
  els.lblCtrlAmidation.textContent = t('ctrlAmidation');
  els.lblCtrlAmidationHint.textContent = t('ctrlAmidationHint');
  els.lblCtrlPh.textContent = t('ctrlPh');
  els.lblBtnOptimize.textContent = t('btnOptimize');
  els.lblBtnReset.textContent = t('btnReset');
  els.lblMutationsApplied.textContent = t('mutationsApplied');

  els.lblKpiMuH.textContent = t('kpiMuH');
  els.lblFaceSep.textContent = t('faceSeparation');
  els.lblKpiChargeBoman.textContent = t('kpiChargeBoman');
  els.lblMeanH.textContent = t('meanHLabel');
  els.lblGravy.textContent = t('gravyLabel');
  els.lblKpiBacteria.textContent = t('kpiBacteria');
  els.lblKpiHemolysis.textContent = t('kpiHemolysis');
  els.lblSelectivity.textContent = t('selectivityIndex');

  els.lblWheelTitle.textContent = t('wheelTitle');
  els.lblWheelHint.textContent = t('wheelHint');
  els.lblWheelSectorToggle.textContent = t('wheelSectorToggle');
  els.lblWheelIndexToggle.textContent = t('wheelIndexToggle');
  els.lblLegCationic.textContent = t('wheelLegendCationic');
  els.lblLegHydro.textContent = t('wheelLegendHydro');
  els.lblLegPolar.textContent = t('wheelLegendPolar');
  els.lblLegAnionic.textContent = t('wheelLegendAnionic');
  els.lblLegSpecial.textContent = t('wheelLegendSpecial');

  els.lblMembraneTitle.textContent = t('membraneTitle');
  els.lblPlayPause.textContent = membraneCanvas.paused ? t('membranePlay') : t('membranePause');
  els.lblMemBacteria.querySelector('span:last-child').textContent = t('membraneBacteria');
  els.lblMemErythrocyte.querySelector('span:last-child').textContent = t('membraneErythrocyte');

  els.lblMutatorTitle.textContent = t('mutatorTitle');
  els.lblMutatorHint.textContent = t('mutatorHint');
  els.lblAnalyticsTitle.textContent = t('analyticsTitle');
  els.lblTabPhase.textContent = t('tabPhasePlot');
  els.lblTabProfile.textContent = t('tabWindowProfile');

  els.lblBioCardTitle.textContent = t('bioCardTitle');
  els.lblBioOrigin.textContent = t('bioOrigin');
  els.lblBioLength.textContent = t('bioLength');
  els.lblBioNaturalTerm.textContent = t('bioNaturalTerm');
  els.lblBioHydroRatio.textContent = t('bioHydroRatio');
  els.lblBioWliRatio.textContent = t('bioWliRatio');
  els.lblBioAssessment.textContent = t('bioAssessment');

  els.lblMethodTitle.textContent = t('methodTitle');
  els.lblMethod1Title.textContent = t('method1Title');
  els.lblMethod1Body.textContent = t('method1Body');
  els.lblMethod2Title.textContent = t('method2Title');
  els.lblMethod2Body.textContent = t('method2Body');
  els.lblMethod3Title.textContent = t('method3Title');
  els.lblMethod3Body.textContent = t('method3Body');
  els.lblRefsTitle.textContent = t('refsTitle');
  els.lblFooterNote.textContent = t('footerNote');

  els.lblModalTitle.textContent = t('modalTitle');
  els.lblModalDesc.textContent = t('modalDesc');
  els.lblModalName.textContent = t('modalNameLabel');
  els.customNameInput.placeholder = t('modalNamePlaceholder');
  els.lblModalSeq.textContent = t('modalSeqLabel');
  els.customSeqInput.placeholder = t('modalSeqPlaceholder');
  els.lblModalExamples.textContent = t('modalExamples');
  els.lblModalAmidated.textContent = t('modalAmidatedLabel');
  els.btnModalCancel.textContent = t('modalCancel');
  els.btnModalApply.textContent = t('modalApply');

  wheelCanvas.setTranslator(t);
  membraneCanvas.setTranslator(t);
  profileCanvas.setTranslator(t);
  populatePresetDropdown();
}

function getMutationsList() {
  const muts = [];
  for (let i = 0; i < state.sequence.length; i++) {
    if (state.originalSequence[i] && state.originalSequence[i] !== state.sequence[i]) {
      muts.push({
        index: i,
        pos: i + 1,
        from: state.originalSequence[i],
        to: state.sequence[i],
        label: `${state.originalSequence[i]}${i + 1}${state.sequence[i]}`,
      });
    }
  }
  return muts;
}

function renderSequenceStrip(analysis) {
  els.sequenceStrip.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (const res of analysis.residues) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isMut = state.originalSequence[res.index] !== res.aa;
    btn.className = `seq-pill cls-${res.aaClass}${res.index === state.selectedIndex ? ' selected' : ''}${isMut ? ' mutated' : ''}`;
    btn.setAttribute('aria-selected', String(res.index === state.selectedIndex));
    btn.innerHTML = `<span class="aa-code">${res.aa}</span><span class="aa-pos">${res.position}</span>`;
    btn.addEventListener('click', () => {
      state.selectedIndex = res.index;
      updateAll();
    });
    frag.appendChild(btn);
  }
  els.sequenceStrip.appendChild(frag);
}

function renderMutatorDock(analysis) {
  const res = analysis.residues[state.selectedIndex] || analysis.residues[0];
  const palette = CLASS_COLORS[res.aaClass];
  const aaNames = t('aaNames');

  els.inspBadge.textContent = `${res.aa}${res.position}`;
  els.inspBadge.style.background = palette.fill;
  els.inspBadge.style.color = palette.text;
  els.inspName.textContent = `${aaNames[res.aa] || res.aa}`;

  const classMap = {
    cationic: 'resClassCationic',
    hydrophobic: 'resClassHydro',
    polar: 'resClassPolar',
    anionic: 'resClassAnionic',
    special: 'resClassSpecial',
  };
  els.inspClass.textContent = t(classMap[res.aaClass]);
  els.inspClass.className = `micro-badge ${
    res.aaClass === 'cationic' ? 'badge-cyan' :
    res.aaClass === 'hydrophobic' ? 'badge-gold' :
    res.aaClass === 'polar' ? 'badge-emerald' :
    res.aaClass === 'anionic' ? 'badge-crimson' : ''
  }`;

  const faceTxt = res.face === 'hydrophobic' ? t('faceHydro') : t('facePolar');
  els.inspMetrics.innerHTML = `
    <span>H: <strong>${res.eisenberg >= 0 ? '+' : ''}${res.eisenberg.toFixed(2)}</strong></span>
    <span>KD: <strong>${res.kyteDoolittle >= 0 ? '+' : ''}${res.kyteDoolittle.toFixed(1)}</strong></span>
    <span>z: <strong>${res.charge >= 0 ? '+' : ''}${res.charge.toFixed(2)}</strong></span>
    <span>θ: <strong>${Math.round(res.angleDeg)}°</strong></span>
    <span>${faceTxt}</span>
  `;

  // Render 20 amino-acid substitution palette grouped by chemistry
  els.aaPalette.innerHTML = '';
  const groupLabelKey = {
    cationic: 'groupCationic',
    hydrophobic: 'groupHydro',
    polar: 'groupPolar',
    anionic: 'groupAnionic',
    special: 'groupSpecial',
  };

  for (const grp of AA_GROUPS) {
    const grpEl = document.createElement('div');
    grpEl.className = 'aa-group';
    const lbl = document.createElement('span');
    lbl.className = 'aa-group-label';
    lbl.textContent = t(groupLabelKey[grp.key]);
    grpEl.appendChild(lbl);

    for (const aa of grp.residues) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `aa-btn cls-${grp.key}${aa === res.aa ? ' current' : ''}`;
      b.textContent = aa;
      b.title = `${aa} — ${aaNames[aa] || aa}`;
      b.addEventListener('click', () => {
        if (aa === state.sequence[state.selectedIndex]) return;
        state.sequence =
          state.sequence.slice(0, state.selectedIndex) +
          aa +
          state.sequence.slice(state.selectedIndex + 1);
        updateAll();
      });
      grpEl.appendChild(b);
    }
    els.aaPalette.appendChild(grpEl);
  }
}

function updateKPIsAndBioCard(analysis) {
  // pH Display
  els.phValueDisplay.textContent = state.ph.toFixed(1);
  els.phTagDisplay.textContent = state.ph <= 6.4 ? t('phAcidic') : state.ph >= 7.7 ? t('phAlkaline') : t('phPhysio');

  // KPI 1: Hydrophobic Moment
  els.valMuH.textContent = analysis.muH.toFixed(3);
  els.valPhi.textContent = `φ ${Math.round(analysis.vectorAngleDeg)}°`;
  els.valFaceSep.textContent = `${Math.round(analysis.faceSeparation)}%`;
  els.valMaxWMuH.textContent = analysis.maxWindowMuH.toFixed(3);
  if (analysis.effMuH >= 0.42) {
    els.badgeMuH.textContent = t('badgeStrongAmphi');
    els.badgeMuH.className = 'status-badge badge-emerald';
  } else if (analysis.effMuH >= 0.28) {
    els.badgeMuH.textContent = t('badgeModAmphi');
    els.badgeMuH.className = 'status-badge badge-gold';
  } else {
    els.badgeMuH.textContent = t('badgeWeakAmphi');
    els.badgeMuH.className = 'status-badge';
  }

  // KPI 2: Net Charge & Boman
  const zSign = analysis.netCharge >= 0 ? '+' : '';
  els.valCharge.textContent = `${zSign}${analysis.netCharge.toFixed(1)}`;
  const bSign = analysis.bomanIndex >= 0 ? '+' : '';
  els.valBoman.textContent = `Boman ${bSign}${analysis.bomanIndex.toFixed(2)} kcal/mol`;
  els.valMeanH.textContent = `${analysis.meanH >= 0 ? '+' : ''}${analysis.meanH.toFixed(2)}`;
  els.valGravy.textContent = `${analysis.gravy >= 0 ? '+' : ''}${analysis.gravy.toFixed(2)}`;
  if (analysis.netCharge >= 2 && analysis.netCharge <= 8.5) {
    els.badgeCharge.textContent = t('badgeCationicOpt');
    els.badgeCharge.className = 'status-badge badge-cyan';
  } else if (analysis.netCharge > 8.5) {
    els.badgeCharge.textContent = t('badgeCationicHigh');
    els.badgeCharge.className = 'status-badge badge-gold';
  } else {
    els.badgeCharge.textContent = t('badgeLowCharge');
    els.badgeCharge.className = 'status-badge badge-crimson';
  }

  // KPI 3: Bacterial Affinity & Mechanism
  const bactInt = Math.round(analysis.bacterialAffinity);
  els.valBactScore.textContent = String(bactInt);
  els.meterBact.style.width = `${bactInt}%`;
  els.meterBact.className = `meter-fill ${bactInt >= 70 ? 'meter-cyan' : bactInt >= 45 ? 'meter-gold' : 'meter-crimson'}`;
  els.badgeMechanism.textContent = t(`mech_${analysis.mechanism}`);
  els.valMechSub.textContent = t('kpiBacteriaSub');
  els.valMechDesc.textContent = t(`mechDesc_${analysis.mechanism}`);

  // KPI 4: Hemolysis Risk
  const hemoInt = Math.round(analysis.hemolysisRisk);
  els.valHemoScore.textContent = String(hemoInt);
  els.meterHemo.style.width = `${hemoInt}%`;
  els.valSelectivity.textContent = `${analysis.selectivityRatio.toFixed(2)}×`;

  if (hemoInt >= 58) {
    els.badgeHemolysis.textContent = t('badgeHighRisk');
    els.badgeHemolysis.className = 'status-badge badge-crimson';
    els.meterHemo.className = 'meter-fill meter-crimson';
  } else if (hemoInt >= 32) {
    els.badgeHemolysis.textContent = t('badgeModRisk');
    els.badgeHemolysis.className = 'status-badge badge-gold';
    els.meterHemo.className = 'meter-fill meter-gold';
  } else {
    els.badgeHemolysis.textContent = t('badgeSafeSelective');
    els.badgeHemolysis.className = 'status-badge badge-emerald';
    els.meterHemo.className = 'meter-fill meter-emerald';
  }

  // Mutation Chips & Reset Button
  const muts = getMutationsList();
  const preset = getPresetById(state.presetId);
  const isModified =
    muts.length > 0 ||
    (!state.isCustom && (state.amidated !== preset.defaultAmidated || state.angleDeg !== preset.defaultAngle));
  els.btnReset.disabled = !isModified;

  els.mutationChips.innerHTML = '';
  if (muts.length === 0) {
    const span = document.createElement('span');
    span.className = 'mut-chip mut-chip-wild';
    span.textContent = t('noMutations');
    els.mutationChips.appendChild(span);
  } else {
    for (const m of muts) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'mut-chip';
      chip.textContent = m.label;
      chip.addEventListener('click', () => {
        state.selectedIndex = m.index;
        updateAll();
      });
      els.mutationChips.appendChild(chip);
    }
  }

  // Bio Pharmacology Brief Card
  if (state.isCustom) {
    els.bioPeptideName.textContent = state.customName;
    els.bioTag.textContent = `${state.sequence.length} aa · Custom`;
    els.bioDescription.textContent = t('modalDesc');
    els.valBioOrigin.textContent = 'De novo / User Input';
    els.valBioNaturalTerm.textContent = state.customDefaultAmidated ? t('termAmidated') : t('termFree');
  } else {
    const meta = t('presets')[preset.id];
    els.bioPeptideName.textContent = meta.name;
    els.bioTag.textContent = meta.tag;
    els.bioDescription.textContent = meta.description;
    els.valBioOrigin.textContent = `${meta.species} (${preset.uniprot})`;
    els.valBioNaturalTerm.textContent = preset.defaultAmidated ? t('termAmidated') : t('termFree');
  }

  els.valBioLength.textContent = `${analysis.length} aa · ${analysis.molecularWeight.toFixed(1)} Da`;
  els.valBioHydroRatio.textContent = `${Math.round(analysis.hydroFraction * 100)}% (${analysis.hydroCount}/${analysis.length})`;
  els.valBioWliRatio.textContent = `${Math.round(analysis.wliFraction * 100)}%`;

  els.valBioAssessment.textContent = t(analysis.assessmentKey);
  els.bioAssessmentBox.className = `bio-assessment-box ${
    analysis.assessmentKey === 'assessHemolytic' ? 'risk-high' :
    analysis.assessmentKey === 'assessSelective' ? 'risk-safe' :
    analysis.assessmentKey === 'assessModerate' ? 'risk-mod' : ''
  }`;
}

function buildPresetPhasePoints() {
  const dict = t('presets');
  const shortNames = {
    melittin: 'Melittin',
    magainin2: 'Mag-2',
    ll37: 'LL-37',
    cecropin_a: 'Cec-A',
    indolicidin: 'Indol',
  };
  return PRESETS.map((p) => {
    const res = analyzePeptide(p.sequence, {
      angleDeg: state.angleDeg,
      amidated: p.defaultAmidated,
      ph: state.ph,
    });
    return {
      id: p.id,
      label: dict[p.id].name,
      shortLabel: shortNames[p.id] || p.id,
      meanH: res.meanH,
      muH: res.muH,
      charge: res.netCharge,
      hemo: res.hemolysisRisk,
    };
  });
}

function updateAll() {
  const opts = getActiveOptions();
  const analysis = analyzePeptide(state.sequence, opts);
  const originalAnalysis = analyzePeptide(state.originalSequence, opts);

  if (state.selectedIndex >= analysis.length) {
    state.selectedIndex = analysis.length - 1;
  }

  updateKPIsAndBioCard(analysis);
  renderSequenceStrip(analysis);
  renderMutatorDock(analysis);

  wheelCanvas.setData(analysis, state.originalSequence, state.selectedIndex);
  membraneCanvas.setData(analysis);
  membraneCanvas.setMembraneType(state.membraneType);

  profileCanvas.setData({
    analysis,
    originalAnalysis,
    presetPoints: buildPresetPhasePoints(),
    selectedIndex: state.selectedIndex,
  });
}

// Export Downloads
function triggerDownload(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function handleExport(format) {
  const analysis = analyzePeptide(state.sequence, getActiveOptions());
  const muts = getMutationsList().map((m) => m.label);
  const baseId = (state.isCustom ? state.customName : state.presetId)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_|_$/g, '') || 'peptide';

  if (format === 'fasta') {
    const header = `>${baseId} | len=${analysis.length} | theta=${analysis.angleDeg}deg | muH=${analysis.muH.toFixed(3)} | meanH=${analysis.meanH.toFixed(3)} | charge=${analysis.netCharge.toFixed(1)} | amidated=${analysis.amidated} | muts=${muts.length ? muts.join(',') : 'WT'}`;
    triggerDownload(`amptekerlek_${baseId}.fasta`, `${header}\n${analysis.sequence}\n`, 'text/plain;charset=utf-8');
  } else if (format === 'csv') {
    const cols = ['Position', 'Residue', 'Class', 'Eisenberg_H', 'Kyte_Doolittle', 'Boman_kcal_mol', 'Charge_pH', 'Wheel_Angle_Deg', 'Helical_Face', 'Original_Residue'];
    const rows = analysis.residues.map((r) => [
      r.position,
      r.aa,
      r.aaClass,
      r.eisenberg.toFixed(2),
      r.kyteDoolittle.toFixed(1),
      r.boman.toFixed(2),
      r.charge.toFixed(3),
      r.angleDeg.toFixed(1),
      r.face,
      state.originalSequence[r.index] || r.aa,
    ].join(','));
    triggerDownload(`amptekerlek_${baseId}_residues.csv`, `${cols.join(',')}\n${rows.join('\n')}\n`, 'text/csv;charset=utf-8');
  } else if (format === 'json') {
    const payload = {
      tool: 'AMP-Tekerlek',
      exportedAt: new Date().toISOString(),
      peptideId: state.isCustom ? state.customName : state.presetId,
      originalSequence: state.originalSequence,
      sequence: analysis.sequence,
      mutations: muts,
      parameters: getActiveOptions(),
      summary: {
        length: analysis.length,
        molecularWeightDa: Number(analysis.molecularWeight.toFixed(2)),
        hydrophobicMomentMuH: Number(analysis.muH.toFixed(4)),
        vectorAngleDeg: Number(analysis.vectorAngleDeg.toFixed(2)),
        meanEisenbergH: Number(analysis.meanH.toFixed(4)),
        gravyKyteDoolittle: Number(analysis.gravy.toFixed(4)),
        bomanIndexKcalMol: Number(analysis.bomanIndex.toFixed(3)),
        netCharge: Number(analysis.netCharge.toFixed(2)),
        faceSeparationPct: Number(analysis.faceSeparation.toFixed(1)),
        bacterialAffinity: Number(analysis.bacterialAffinity.toFixed(1)),
        hemolysisRisk: Number(analysis.hemolysisRisk.toFixed(1)),
        selectivityRatio: analysis.selectivityRatio,
        predictedMechanism: analysis.mechanism,
      },
      windowProfile: analysis.windowProfile,
      residues: analysis.residues,
    };
    triggerDownload(`amptekerlek_${baseId}_report.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
  }
}

// Custom Modal Helpers
function openCustomModal() {
  els.customModalError.classList.remove('visible');
  els.customModalError.textContent = '';
  els.customNameInput.value = state.isCustom ? state.customName : '';
  els.customSeqInput.value = state.sequence;
  els.customAmidatedInput.checked = state.amidated;
  els.customModal.classList.add('open');
  els.customModal.setAttribute('aria-hidden', 'false');
  els.customSeqInput.focus();
}

function closeCustomModal() {
  els.customModal.classList.remove('open');
  els.customModal.setAttribute('aria-hidden', 'true');
}

function populateCustomExamples() {
  els.exampleChips.innerHTML = '';
  for (const ex of CUSTOM_EXAMPLES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'example-chip';
    btn.textContent = `${ex.name} (${ex.sequence.length} aa)`;
    btn.addEventListener('click', () => {
      els.customNameInput.value = ex.name;
      els.customSeqInput.value = `>${ex.name.replace(/\s+/g, '_')}\n${ex.sequence}`;
      els.customAmidatedInput.checked = ex.amidated;
      els.customModalError.classList.remove('visible');
    });
    els.exampleChips.appendChild(btn);
  }
}

// Bind All Event Listeners
function bindEvents() {
  els.presetSelect.addEventListener('change', (e) => {
    if (e.target.value === '__custom__') return;
    loadPreset(e.target.value);
  });

  els.langTr.addEventListener('click', () => setLanguage('tr'));
  els.langEn.addEventListener('click', () => setLanguage('en'));

  els.angleControls.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    state.angleDeg = Number(btn.dataset.angle);
    syncControlsToState();
    updateAll();
  });

  els.toggleAmidation.addEventListener('change', (e) => {
    state.amidated = e.target.checked;
    updateAll();
  });

  els.phSlider.addEventListener('input', (e) => {
    state.ph = Number(e.target.value);
    updateAll();
  });

  els.btnOptimize.addEventListener('click', () => {
    const res = optimizePeptideSelectivity(state.sequence, getActiveOptions(), 3);
    if (!res.improved) {
      showToast(t('optAlreadyOptimal'));
      return;
    }
    state.sequence = res.sequence;
    if (res.mutations.length > 0) {
      state.selectedIndex = res.mutations[0].position - 1;
    }
    updateAll();
    const mutStr = res.mutations.map((m) => m.label).join(', ');
    const hemoBefore = Math.round(res.before.hemolysisRisk);
    const hemoAfter = Math.round(res.after.hemolysisRisk);
    const bactAfter = Math.round(res.after.bacterialAffinity);
    showToast(`${t('optSuccess')}: ${mutStr} · Hemo ${hemoBefore}→${hemoAfter}, PG/CL ${bactAfter}`);
  });

  els.btnReset.addEventListener('click', () => {
    state.sequence = state.originalSequence;
    if (!state.isCustom) {
      const preset = getPresetById(state.presetId);
      state.amidated = preset.defaultAmidated;
      state.angleDeg = preset.defaultAngle;
    } else {
      state.amidated = state.customDefaultAmidated;
    }
    syncControlsToState();
    updateAll();
  });

  els.chkSectors.addEventListener('change', (e) => {
    state.showSectors = e.target.checked;
    wheelCanvas.setOptions({ showSectors: state.showSectors });
  });

  els.chkIndices.addEventListener('change', (e) => {
    state.showIndices = e.target.checked;
    wheelCanvas.setOptions({ showIndices: state.showIndices });
  });

  els.membraneControls.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    state.membraneType = btn.dataset.membrane;
    syncControlsToState();
    membraneCanvas.setMembraneType(state.membraneType);
  });

  els.btnTogglePause.addEventListener('click', () => {
    const paused = membraneCanvas.togglePause();
    els.lblPlayPause.textContent = paused ? t('membranePlay') : t('membranePause');
  });

  els.analyticsTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    state.analyticsTab = btn.dataset.tab;
    syncControlsToState();
    profileCanvas.setMode(state.analyticsTab);
  });

  // Export Dropdown
  els.btnExportMenu.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = els.exportDropdown.classList.toggle('open');
    els.btnExportMenu.setAttribute('aria-expanded', String(isOpen));
  });

  els.exportMenu.addEventListener('click', (e) => {
    const item = e.target.closest('.dropdown-item');
    if (!item) return;
    handleExport(item.dataset.export);
    els.exportDropdown.classList.remove('open');
    els.btnExportMenu.setAttribute('aria-expanded', 'false');
  });

  document.addEventListener('click', (e) => {
    if (!els.exportDropdown.contains(e.target)) {
      els.exportDropdown.classList.remove('open');
      els.btnExportMenu.setAttribute('aria-expanded', 'false');
    }
  });

  // Custom Modal
  els.btnCustomModal.addEventListener('click', openCustomModal);
  els.btnCloseModal.addEventListener('click', closeCustomModal);
  els.btnModalCancel.addEventListener('click', closeCustomModal);
  els.customModal.addEventListener('click', (e) => {
    if (e.target === els.customModal) closeCustomModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && els.customModal.classList.contains('open')) {
      closeCustomModal();
    }
  });

  els.btnModalApply.addEventListener('click', () => {
    const check = parseAndValidateSequence(els.customSeqInput.value);
    if (!check.valid) {
      els.customModalError.textContent = `${t(check.errorKey)} ${check.detail}`.trim();
      els.customModalError.classList.add('visible');
      return;
    }
    state.isCustom = true;
    state.customName = els.customNameInput.value.trim() || check.parsedName || 'Custom AMP';
    state.customDefaultAmidated = els.customAmidatedInput.checked;
    state.originalSequence = check.sequence;
    state.sequence = check.sequence;
    state.amidated = els.customAmidatedInput.checked;
    state.selectedIndex = 0;

    populatePresetDropdown();
    syncControlsToState();
    updateAll();
    closeCustomModal();
  });
}

function setLanguage(lang) {
  state.lang = lang === 'en' ? 'en' : 'tr';
  t = createTranslator(state.lang);
  els.langTr.classList.toggle('active', state.lang === 'tr');
  els.langEn.classList.toggle('active', state.lang === 'en');
  applyStaticTranslations();
  updateAll();
}

// Initialize Studio
populateCustomExamples();
applyStaticTranslations();
bindEvents();
loadPreset('melittin');
