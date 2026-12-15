/**
 * FotoSentezLab — Farquhar-von Caemmerer-Berry (1980) C3 & von Caemmerer (2000) C4 Engine
 * Includes Bernacchi et al. (2001) / Medlyn et al. (2002) leaf temperature scaling
 * and Medlyn et al. (2011) optimal stomatal conductance coupling.
 */

const PhotoEngine = (() => {
  const R_GAS = 8.314462618; // J / (mol·K)
  const T_REF_K = 298.15;    // 25 °C in Kelvin
  const O_CONC = 210.0;      // Intercellular O2 (mmol/mol)

  const SPECIES = {
    wheat: {
      name: "Triticum aestivum (Buğday)",
      pathway: "C3",
      desc: "Serin mevsim C3 tahılı. Yüksek Rubisco aktivitesi; fotorespirasyon nedeniyle yüksek sıcaklık ve düşük CO₂'de verim düşüşü gösterir.",
      vcmax25: 110,
      jmax25: 195,
      tpu25: 12.5,
      rd25: 1.1,
      g0: 0.01,
      g1: 4.1,
      vpmax25: 0
    },
    maize: {
      name: "Zea mays (Mısır)",
      pathway: "C4",
      desc: "PEPc karbon yoğunlaştırma mekanizmalı C4 bitkisi. Fotorespirasyonu baskılar, yüksek ışıkta ve düşük stoma iletkenliğinde yüksek iWUE sağlar.",
      vcmax25: 52,
      jmax25: 230,
      tpu25: 16.0,
      rd25: 0.9,
      g0: 0.01,
      g1: 1.8,
      vpmax25: 120
    },
    arabidopsis: {
      name: "Arabidopsis thaliana",
      pathway: "C3",
      desc: "Moleküler bitki biyolojisi model organizması (C3). Orta düzey Vcmax ve Jmax kapasitesine sahiptir.",
      vcmax25: 75,
      jmax25: 140,
      tpu25: 9.5,
      rd25: 0.8,
      g0: 0.01,
      g1: 4.5,
      vpmax25: 0
    },
    olive: {
      name: "Olea europaea (Zeytin)",
      pathway: "C3",
      desc: "Akdeniz iklimine uyumlu sert yapraklı C3 ağacı. Düşük g₁ parametresiyle su stresine karşı sıkı stoma kontrolü sergiler.",
      vcmax25: 85,
      jmax25: 155,
      tpu25: 10.5,
      rd25: 1.0,
      g0: 0.008,
      g1: 2.6,
      vpmax25: 0
    }
  };

  function arrhenius(val25, ha, tempC) {
    const tk = tempC + 273.15;
    return val25 * Math.exp((ha * (tk - T_REF_K)) / (T_REF_K * R_GAS * tk));
  }

  function peakedArrhenius(val25, ha, hd, ds, tempC) {
    const tk = tempC + 273.15;
    const base = arrhenius(val25, ha, tempC);
    const num = 1 + Math.exp((T_REF_K * ds - hd) / (T_REF_K * R_GAS));
    const den = 1 + Math.exp((tk * ds - hd) / (tk * R_GAS));
    return base * (num / den);
  }

  /**
   * Bernacchi et al. (2001) & Medlyn et al. (2002) thermal kinetics
   */
  function getThermalParams(tempC, vcmax25, jmax25, rd25, tpu25) {
    const kc = arrhenius(404.9, 79430, tempC);             // umol/mol
    const ko = arrhenius(278.4, 36380, tempC);             // mmol/mol
    const gammaStar = arrhenius(42.75, 37830, tempC);      // umol/mol
    const rd = arrhenius(rd25, 46390, tempC);              // umol/m2/s
    const vcmax = peakedArrhenius(vcmax25, 65330, 149250, 485, tempC);
    const jmax = peakedArrhenius(jmax25, 43540, 152040, 495, tempC);
    const tpu = arrhenius(tpu25, 53100, tempC);
    const km = kc * (1 + O_CONC / ko);
    return { kc, ko, gammaStar, rd, vcmax, jmax, tpu, km };
  }

  function calcElectronTransport(ppfd, jmax) {
    const alpha = 0.24; // effective quantum yield of electron transport
    const theta = 0.70; // curvature factor
    const i2 = alpha * ppfd;
    const disc = Math.pow(i2 + jmax, 2) - 4 * theta * i2 * jmax;
    return (i2 + jmax - Math.sqrt(Math.max(0, disc))) / (2 * theta);
  }

  /**
   * Instantaneous C3 FvCB assimilation at given Ci and PPFD
   */
  function calcC3AtCi(ci, ppfd, tp) {
    const j = calcElectronTransport(ppfd, tp.jmax);
    const wc = (tp.vcmax * ci) / (ci + tp.km);
    const wj = (j * ci) / (4 * ci + 8 * tp.gammaStar);
    const wp = 3 * tp.tpu;

    const gross = Math.min(wc, wj, wp);
    let regime = "Rubisco (W꜀)";
    if (wj <= wc && wj <= wp) regime = "Işık / RuBP (Wⱼ)";
    else if (wp < wc && wp < wj) regime = "TPU (Wₚ)";

    const an = ((ci - tp.gammaStar) / Math.max(1e-6, ci)) * gross - tp.rd;
    // Exact FvCB formulation avoids ci=0 division:
    const wcNet = (tp.vcmax * (ci - tp.gammaStar)) / (ci + tp.km);
    const wjNet = (j * (ci - tp.gammaStar)) / (4 * ci + 8 * tp.gammaStar);
    const wpNet = 3 * tp.tpu;
    const minGross = Math.min(wcNet, wjNet, wpNet);
    if (wcNet <= wjNet && wcNet <= wpNet) regime = "Rubisco (W꜀)";
    else if (wjNet <= wcNet && wjNet <= wpNet) regime = "Işık / RuBP (Wⱼ)";
    else regime = "TPU (Wₚ)";

    return {
      an: minGross - tp.rd,
      wc: wcNet - tp.rd,
      wj: wjNet - tp.rd,
      wp: wpNet - tp.rd,
      j,
      regime
    };
  }

  /**
   * Simplified von Caemmerer (2000) C4 assimilation at given mesophyll Ci and PPFD
   */
  function calcC4AtCi(ci, ppfd, tp, vpmax25, tempC) {
    const vpmax = peakedArrhenius(vpmax25 || 120, 62000, 180000, 580, tempC);
    const kp = arrhenius(80, 36000, tempC); // PEPc Km for CO2 (umol/mol)
    const j = calcElectronTransport(ppfd, tp.jmax);
    const vp = Math.min(vpmax * ci / (ci + kp), 120);
    // Bundle sheath concentrates CO2 ~ 10x-15x ambient, suppressing photorespiration
    const cbs = ci + vp * 28;
    const wc = (tp.vcmax * cbs) / (cbs + tp.km * 0.45);
    const wj = (0.42 * j); // C4 ATP requirement (4e- + ATP for PEP regen)
    const wp = 3.2 * tp.tpu;

    // PEPc limitation dominates at very low Ci
    const wPep = vp * 1.15;
    const gross = Math.min(wPep, wc, wj, wp);
    let regime = "PEPc / Mesofil";
    if (wc <= wPep && wc <= wj && wc <= wp) regime = "Rubisco Demet Kını";
    else if (wj <= wPep && wj <= wc && wj <= wp) regime = "Işık / ATP (Wⱼ)";
    else if (wp < wPep && wp < wc && wp < wj) regime = "TPU (Wₚ)";

    return {
      an: gross - tp.rd,
      wc: Math.min(wPep, wc) - tp.rd,
      wj: wj - tp.rd,
      wp: wp - tp.rd,
      j,
      regime
    };
  }

  /**
   * Self-consistent iterative coupling of FvCB assimilation with Medlyn (2011) stomatal conductance:
   *   gs = g0 + 1.6 * (1 + g1 / sqrt(VPD)) * max(0, An) / Ca
   *   Ci = Ca - 1.6 * An / gs
   */
  function solveOperatingPoint(params) {
    const sp = SPECIES[params.speciesKey] || SPECIES.wheat;
    const isC4 = sp.pathway === "C4";
    const tp = getThermalParams(params.tempC, params.vcmax25, params.jmax25, sp.rd25, sp.tpu25);
    const ca = params.ca;
    const vpd = Math.max(0.2, params.vpd);
    const ppfd = params.ppfd;

    let ci = isC4 ? ca * 0.42 : ca * 0.70;
    let res = isC4
      ? calcC4AtCi(ci, ppfd, tp, sp.vpmax25, params.tempC)
      : calcC3AtCi(ci, ppfd, tp);
    let gs = sp.g0;

    for (let iter = 0; iter < 35; iter++) {
      res = isC4
        ? calcC4AtCi(ci, ppfd, tp, sp.vpmax25, params.tempC)
        : calcC3AtCi(ci, ppfd, tp);
      gs = sp.g0 + 1.6 * (1 + sp.g1 / Math.sqrt(vpd)) * (Math.max(0, res.an) / Math.max(50, ca));
      const nextCi = Math.max(15, Math.min(ca, ca - (1.6 * res.an) / Math.max(0.008, gs)));
      ci = 0.5 * ci + 0.5 * nextCi;
    }

    const transpiration = (gs * vpd) / 101.325 * 1000; // mmol H2O m-2 s-1
    const iwue = gs > 0 ? res.an / gs : 0;              // umol CO2 / mol H2O

    return {
      species: sp,
      isC4,
      tp,
      ci,
      gs,
      transpiration,
      iwue,
      ...res
    };
  }

  function generateACiCurve(params) {
    const sp = SPECIES[params.speciesKey] || SPECIES.wheat;
    const isC4 = sp.pathway === "C4";
    const tp = getThermalParams(params.tempC, params.vcmax25, params.jmax25, sp.rd25, sp.tpu25);
    const pts = [];
    for (let ci = 15; ci <= 1200; ci += 20) {
      const val = isC4
        ? calcC4AtCi(ci, params.ppfd, tp, sp.vpmax25, params.tempC)
        : calcC3AtCi(ci, params.ppfd, tp);
      pts.push({ ci, ...val });
    }
    return pts;
  }

  function generateC4ComparisonACi(params) {
    const c4 = SPECIES.maize;
    const tp = getThermalParams(params.tempC, c4.vcmax25, c4.jmax25, c4.rd25, c4.tpu25);
    const pts = [];
    for (let ci = 15; ci <= 1200; ci += 20) {
      const val = calcC4AtCi(ci, params.ppfd, tp, c4.vpmax25, params.tempC);
      pts.push({ ci, an: val.an });
    }
    return pts;
  }

  function generateLightCurve(params) {
    const pts = [];
    let lcp = null;
    let prevAn = null;
    let prevI = 0;

    for (let ppfd = 0; ppfd <= 2000; ppfd += 50) {
      const op = solveOperatingPoint({ ...params, ppfd });
      pts.push({ ppfd, an: op.an, gs: op.gs, ci: op.ci });
      if (lcp === null && prevAn !== null && prevAn < 0 && op.an >= 0) {
        lcp = prevI + (-prevAn / Math.max(1e-6, op.an - prevAn)) * (ppfd - prevI);
      }
      prevAn = op.an;
      prevI = ppfd;
    }
    const amax = pts[pts.length - 1].an;
    return { pts, lcp: lcp ?? 0, amax };
  }

  return {
    SPECIES,
    solveOperatingPoint,
    generateACiCurve,
    generateC4ComparisonACi,
    generateLightCurve
  };
})();

if (typeof window !== "undefined") {
  window.PhotoEngine = PhotoEngine;
}
