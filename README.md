# AMP-Tekerlek

> **Antimikrobiyal Peptit (AMP) Helikal Tekerlek Projeksiyonu, Eisenberg Hidrofobik Momenti ($\mu H$) & Lipit Membran Bozulma Tasarım Stüdyosu**  
> *Interactive Antimicrobial Peptide Helical Wheel, Amphipathic Hydrophobic Moment ($\mu H$) & Lipid Membrane Disruption Studio*

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-0284C7?style=for-the-badge)](https://sefayilmaz-bio.github.io/amptekerlek/)
[![Repository](https://img.shields.io/badge/GitHub-sefayilmaz--bio%2Famptekerlek-0F172A?style=for-the-badge&logo=github)](https://github.com/sefayilmaz-bio/amptekerlek)
[![Zero Build](https://img.shields.io/badge/Stack-HTML5_%7C_CSS3_%7C_ES6_Modules-059669?style=for-the-badge)](#)

🌐 **Canlı Uygulama / Live App:** [https://sefayilmaz-bio.github.io/amptekerlek/](https://sefayilmaz-bio.github.io/amptekerlek/)  
📦 **Depo / Repository:** [https://github.com/sefayilmaz-bio/amptekerlek](https://github.com/sefayilmaz-bio/amptekerlek)

---

## Türkçe Genel Bakış

**AMP-Tekerlek**, yapısal peptit biyoinformatiği ve hesaplamalı membran farmakolojisi için geliştirilmiş, sıfır derleme adımı gerektiren (pure HTML5/CSS3/ES6) etkileşimli bir web laboratuvarıdır.

### Temel Bilimsel Özellikler
- **Etkileşimli Schiffer–Edmundson Helikal Tekerleği (HiDPI Canvas):** $\alpha$-heliks (`100°`), $3_{10}$-heliks (`120°`) ve $\beta$-yaprak (`180°`) açılarında çakışmasız çok-halkalı kalıntı yerleşimi, kimyasal sınıf renklendirmesi, canlı $\vec{\mu H}$ vektör oku ve doğrudan tekerlek üzerinden tıklayarak nokta mutasyon imkânı.
- **Gerçek Biyofiziksel Hesaplamalar (`js/peptide_physics.js`):**
  - **Eisenberg Konsensüs Hidrofobik Momenti ($\mu H$)** (*Nature*, 1982):
    $$\mu H = \frac{1}{N}\sqrt{\left(\sum_{i=1}^N H_i \sin(i\theta)\right)^2 + \left(\sum_{i=1}^N H_i \cos(i\theta)\right)^2}$$
  - **Ortalama Hidrofobisite ($\langle H \rangle$)**, **Kyte–Doolittle GRAVY**, **Boman İndeksi** (Radzicka–Wolfenden transfer serbest enerjileri, kcal/mol), **Henderson–Hasselbalch pH-bağımlı net yük ($z$)** (`pH 5.5–8.0`) ve **C-uç amidasyon (`-NH₂`, +1 yük)**.
  - **Terapötik Seçicilik & Mekanizma Tahmini:** Aniyonik bakteriyel fosfatidilgliserol/kardiyolipin (PG/CL) membran afinitesi, nötr insan eritrosit (PC/Kolesterol) hemoliz riski ve beklenen por modeli (*Toroidal Por*, *Fıçı-Çıta Poru*, *Halı Mekanizması*, *Zayıf Etkileşim*).
- **Tek Tıkla Seçicilik Optimizasyonu ("Seçiciliği Artır"):** Melittin gibi yüksek hemolitik peptitlerde hidrofobik/polar arayüzdeki nokta ikamelerini sistematik olarak tarayarak hemoliz riskini dramatik biçimde düşürürken $\mu H$ ve bakteriyel afiniteyi korur.
- **Canlı 60 FPS Lipit Çift Katmanı Simülasyonu:** **Bakteriyel Membran (PG/CL)** ile **İnsan Eritrositi (PC/Kolesterol)** arasında anlık geçiş yaparak seçicilik ve hemoliz farkını gerçek zamanlı olarak gözlemleyin.
- **Eisenberg $\langle H \rangle$ – $\mu H$ Faz Diyagramı & Kayan Pencere Profili:** 11 kalıntılık yerel amfipatite profili, referans AMP işaretçileri ve mutasyon yörüngesi.
- **5 Doğrulanmış Klasik AMP Hazır Dizisi:** Melittin (*Apis mellifera*), Magainin-2 (*Xenopus laevis*), LL-37 (*Homo sapiens*), Cecropin A (*Hyalophora cecropia*) ve Indolicidin (*Bos taurus*) + FASTA/düz metin özel peptit girişi ve `.fasta` / `.csv` / `.json` dışa aktarım.

---

## English Overview

**AMP-Tekerlek** is a zero-build, publication-grade interactive structural peptide bioinformatics and computational membrane pharmacology studio built with pure HTML5, CSS3, and ES6 Modules.

### Core Scientific Capabilities
- **Interactive Schiffer–Edmundson Helical Wheel (HiDPI Canvas):** Collision-free multi-ring residue projection supporting $\alpha$-helix (`100°`), $3_{10}$-helix (`120°`), and $\beta$-strand (`180°`) conformations, live animated hydrophobic moment vector ($\vec{\mu H}$), amphipathic face sectors, rich hover tooltips, and click-to-mutate nodes.
- **Exact Biophysical Physics Engine (`js/peptide_physics.js`):**
  - Exact **Eisenberg Consensus Hydrophobic Moment ($\mu H$)** & vector angle ($\phi$), **Mean Eisenberg $\langle H \rangle$**, **Kyte–Doolittle GRAVY**, **Boman Index** (Radzicka–Wolfenden $\Delta G$, kcal/mol), **pH-dependent Henderson–Hasselbalch net charge (`pH 5.5–8.0`)**, and **C-terminal amidation (`-NH₂`)**.
  - **Bacterial Affinity vs. Human Erythrocyte Hemolysis Predictor** and **Membrane Disruption Mechanism Classifier** (*Toroidal Pore*, *Barrel-Stave*, *Carpet Model*, *Weak Binding*).
- **One-Click Rational Selectivity Optimizer:** Screens single-residue interface substitutions to slash erythrocyte hemolysis (e.g., transforming hemolytic bee venom Melittin into a selective toroidal-pore analog) while preserving strong $\mu H$ and antibacterial potency.
- **Live 60 FPS Lipid Bilayer Interaction Simulator:** Toggle directly between **Anionic Bacterial Membrane (PG/Cardiolipin)** and **Neutral Human Erythrocyte Membrane (PC/Cholesterol)** to visualize pore assembly, micellization, and ion/hemoglobin leakage dynamically.
- **Eisenberg Phase Plot & Sliding-Window Profile:** Synchronized phase-space classification (*Globular*, *Surface-Active Amphipathic*, *Transmembrane*) with mutation trajectory arrows and 11-aa local $\mu H(i)$ / $\langle H \rangle(i)$ profiles.
- **Bilingual TR / EN Interface & Export Suite:** Turkish default with instant `TR / EN` toggle, custom FASTA peptide modal, and `.fasta`, `.csv`, and `.json` exports.

---

## Curated Verified AMP Presets

| Peptide | Biological Source | Length | Sequence | Biophysical Highlight |
| :--- | :--- | :---: | :--- | :--- |
| **Melittin** | *Apis mellifera* (Bee Venom) | 26 aa | `GIGAVLKVLTTGLPALISWIKRKRQQ` | Potent cytolytic toxin with high RBC hemolysis — ideal selectivity engineering benchmark |
| **Magainin-2** | *Xenopus laevis* (Frog Skin) | 23 aa | `GIGKFLHSAKKFGKAFVGEIMNS` | Classic selective amphipathic $\alpha$-helix with Toroidal Pore activity |
| **LL-37** | *Homo sapiens* (Cathelicidin) | 37 aa | `LLGDFFRKSKEKIGKEFKRIVQRIKDFLRNLVPRTES` | Human innate immunity HDP with high $\mu H$, `+6` charge & `+3.00 kcal/mol` Boman index |
| **Cecropin A** | *Hyalophora cecropia* (Silk Moth) | 37 aa | `KWKLFKKIEKVGQNIRDGIIKAGPAVAVVGQATQIAK` | Broad-spectrum Gram-negative selective AMP with Gly-Pro hinge |
| **Indolicidin** | *Bos taurus* (Bovine Neutrophil) | 13 aa | `ILPWKWPWWPWRR` | Ultra-short Trp/Pro-rich (`5W`, `3P`) non-helical interfacial AMP |

---

## Project Structure

```text
amptekerlek/
├── index.html             # Editorial scientific instrument shell & custom modal
├── styles.css             # Pharmaceutical cyan/gold/coral theme + responsive grid
├── js/
│   ├── i18n.js            # Complete TR (default) + EN scientific dictionary
│   ├── presets.js         # 5 verified natural AMP sequences + custom examples
│   ├── peptide_physics.js # Eisenberg μH, KD, Boman, pH charge, selectivity & optimizer
│   ├── canvas_wheel.js    # Interactive HiDPI Schiffer–Edmundson helical wheel
│   ├── canvas_membrane.js # 60 FPS bacterial PG/CL vs erythrocyte PC/Chol simulator
│   ├── canvas_profile.js  # Eisenberg <H>-μH phase diagram & sliding-window profile
│   └── main.js            # State controller, sequence mutator, exports & UI wiring
├── .gitignore
└── README.md
```

## Key Literature References
1. Eisenberg, D., Weiss, R. M. & Terwilliger, T. C. (1982). *The helical hydrophobic moment: a measure of the amphiphilicity of a helix.* **Nature**, 299, 371–374.
2. Eisenberg, D., Schwarz, E., Komaromy, M. & Wall, R. (1984). *Analysis of membrane and surface protein sequences with the hydrophobic moment plot.* **J. Mol. Biol.**, 179(1), 125–142.
3. Schiffer, M. & Edmundson, A. B. (1967). *Use of helical wheels to represent the structures of proteins and to identify segments with helical potential.* **Biophys. J.**, 7(2), 121–135.
4. Zasloff, M. (2002). *Antimicrobial peptides of multicellular organisms.* **Nature**, 415, 389–395.
5. Boman, H. G. (2003). *Antibacterial peptides: basic facts and emerging concepts.* **J. Intern. Med.**, 254(3), 197–215.
6. Brogden, K. A. (2005). *Antimicrobial peptides: pore formers or metabolic inhibitors in bacteria?* **Nat. Rev. Microbiol.**, 3(3), 238–250.
