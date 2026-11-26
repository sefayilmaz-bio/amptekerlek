/**
 * Curated, literature-verified Antimicrobial Peptide (AMP) presets.
 * Sequences verified against APD3 / UniProtKB.
 */
export const PRESETS = [
  {
    id: 'melittin',
    sequence: 'GIGAVLKVLTTGLPALISWIKRKRQQ',
    defaultAmidated: true,
    defaultAngle: 100,
    uniprot: 'P01501',
    apdId: 'AP00146',
    pdb: '2MLT',
  },
  {
    id: 'magainin2',
    sequence: 'GIGKFLHSAKKFGKAFVGEIMNS',
    defaultAmidated: false,
    defaultAngle: 100,
    uniprot: 'P11006',
    apdId: 'AP00144',
    pdb: '2MAG',
  },
  {
    id: 'll37',
    sequence: 'LLGDFFRKSKEKIGKEFKRIVQRIKDFLRNLVPRTES',
    defaultAmidated: false,
    defaultAngle: 100,
    uniprot: 'P49913',
    apdId: 'AP00310',
    pdb: '2K6O',
  },
  {
    id: 'cecropin_a',
    sequence: 'KWKLFKKIEKVGQNIRDGIIKAGPAVAVVGQATQIAK',
    defaultAmidated: true,
    defaultAngle: 100,
    uniprot: 'P01507',
    apdId: 'AP00139',
    pdb: '2LA2',
  },
  {
    id: 'indolicidin',
    sequence: 'ILPWKWPWWPWRR',
    defaultAmidated: true,
    defaultAngle: 100,
    uniprot: 'P33046',
    apdId: 'AP00150',
    pdb: '1G89',
  },
];

export const CUSTOM_EXAMPLES = [
  {
    name: 'Pexiganan (MSI-78)',
    sequence: 'GIGKFLKKAKKFGKAFVKILKK',
    amidated: true,
  },
  {
    name: 'Aurein 1.2',
    sequence: 'GLFDIIKKIAESF',
    amidated: true,
  },
  {
    name: 'Anionic Control',
    sequence: 'DDEEGSSQNTDDESQGGDE',
    amidated: false,
  },
];

export function getPresetById(id) {
  return PRESETS.find((p) => p.id === id) || PRESETS[0];
}
