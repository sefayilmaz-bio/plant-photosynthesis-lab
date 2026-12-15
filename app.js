/**
 * FotoSentezLab — UI Controller & A-Ci / Light Response Canvas Renderers
 */
(() => {
  const {
    SPECIES,
    solveOperatingPoint,
    generateACiCurve,
    generateC4ComparisonACi,
    generateLightCurve
  } = window.PhotoEngine;

  const state = {
    aciPts: [],
    c4RefPts: [],
    lightData: null,
    op: null,
    aciBounds: null
  };

  const el = {
    speciesSelect: document.getElementById("speciesSelect"),
    btnLoadSample: document.getElementById("btnLoadSample"),
    pathwayPill: document.getElementById("pathwayPill"),
    speciesDesc: document.getElementById("speciesDesc"),
    ppfdRange: document.getElementById("ppfdRange"),
    ppfdVal: document.getElementById("ppfdVal"),
    caRange: document.getElementById("caRange"),
    caVal: document.getElementById("caVal"),
    tempRange: document.getElementById("tempRange"),
    tempVal: document.getElementById("tempVal"),
    vpdRange: document.getElementById("vpdRange"),
    vpdVal: document.getElementById("vpdVal"),
    vcmaxRange: document.getElementById("vcmaxRange"),
    vcmaxVal: document.getElementById("vcmaxVal"),
    jmaxRange: document.getElementById("jmaxRange"),
    jmaxVal: document.getElementById("jmaxVal"),
    chkCompareC4: document.getElementById("chkCompareC4"),
    btnSimulate: document.getElementById("btnSimulate"),
    kpiAn: document.getElementById("kpiAn"),
    kpiRegime: document.getElementById("kpiRegime"),
    kpiGs: document.getElementById("kpiGs"),
    kpiTransp: document.getElementById("kpiTransp"),
    kpiWUE: document.getElementById("kpiWUE"),
    kpiCiVal: document.getElementById("kpiCiVal"),
    kpiLCP: document.getElementById("kpiLCP"),
    kpiGamma: document.getElementById("kpiGamma"),
    amaxPill: document.getElementById("amaxPill"),
    paramTempLabel: document.getElementById("paramTempLabel"),
    physTableBody: document.getElementById("physTableBody"),
    aciCanvas: document.getElementById("aciCanvas"),
    aciTooltip: document.getElementById("aciTooltip"),
    lightCanvas: document.getElementById("lightCanvas"),
    btnExportPNG: document.getElementById("btnExportPNG"),
    btnExportCSV: document.getElementById("btnExportCSV")
  };

  function loadSpeciesDefaults(key) {
    const sp = SPECIES[key] || SPECIES.wheat;
    el.vcmaxRange.value = String(sp.vcmax25);
    el.jmaxRange.value = String(sp.jmax25);
    el.pathwayPill.textContent = `${sp.pathway} Yolağı`;
    el.speciesDesc.textContent = sp.desc;
    runSimulation();
  }

  function getParams() {
    return {
      speciesKey: el.speciesSelect.value,
      ppfd: parseFloat(el.ppfdRange.value),
      ca: parseFloat(el.caRange.value),
      tempC: parseFloat(el.tempRange.value),
      vpd: parseFloat(el.vpdRange.value),
      vcmax25: parseFloat(el.vcmaxRange.value),
      jmax25: parseFloat(el.jmaxRange.value)
    };
  }

  function syncLabels(p) {
    el.ppfdVal.textContent = `${p.ppfd} µmol m⁻²s⁻¹`;
    el.caVal.textContent = `${p.ca} µmol mol⁻¹`;
    el.tempVal.textContent = `${p.tempC.toFixed(1)} °C`;
    el.vpdVal.textContent = `${p.vpd.toFixed(1)} kPa`;
    el.vcmaxVal.textContent = `${p.vcmax25} µmol m⁻²s⁻¹`;
    el.jmaxVal.textContent = `${p.jmax25} µmol m⁻²s⁻¹`;
    el.paramTempLabel.textContent = `${p.tempC.toFixed(1)} °C`;
  }

  function runSimulation() {
    const p = getParams();
    syncLabels(p);

    const op = solveOperatingPoint(p);
    const aciPts = generateACiCurve(p);
    const c4RefPts = el.chkCompareC4.checked && !op.isC4 ? generateC4ComparisonACi(p) : [];
    const lightData = generateLightCurve(p);

    state.op = op;
    state.aciPts = aciPts;
    state.c4RefPts = c4RefPts;
    state.lightData = lightData;

    el.kpiAn.textContent = `${op.an.toFixed(2)} µmol m⁻²s⁻¹`;
    el.kpiRegime.textContent = `Sınırlayıcı: ${op.regime}`;
    el.kpiGs.textContent = `${op.gs.toFixed(3)} mol m⁻²s⁻¹`;
    el.kpiTransp.textContent = `E: ${op.transpiration.toFixed(2)} mmol m⁻²s⁻¹`;
    el.kpiWUE.textContent = `${op.iwue.toFixed(1)} µmol/mol`;
    el.kpiCiVal.textContent = `Cᵢ: ${op.ci.toFixed(1)} µmol mol⁻¹ (Cᵢ/Cₐ=${(op.ci / p.ca).toFixed(2)})`;
    el.kpiLCP.textContent = `${lightData.lcp.toFixed(1)} µmol m⁻²s⁻¹`;
    el.kpiGamma.textContent = `Γ*(Tₗ): ${op.tp.gammaStar.toFixed(1)} µmol mol⁻¹`;
    el.amaxPill.textContent = `Aₘₐₓ ${lightData.amax.toFixed(1)} µmol m⁻²s⁻¹`;

    renderACiCanvas(aciPts, c4RefPts, op);
    renderLightCanvas(lightData, p.ppfd, op);
    renderPhysTable(op);
  }

  function renderACiCanvas(pts, c4Ref, op) {
    const canvas = el.aciCanvas;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    const pad = { left: 52, right: 20, top: 28, bottom: 42 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const allAn = pts.map(p => p.an).concat(c4Ref.map(p => p.an));
    const minY = Math.min(-5, Math.floor(Math.min(...allAn) / 5) * 5);
    const maxY = Math.max(30, Math.ceil(Math.max(...allAn) / 10) * 10 + 5);

    const xOf = (ci) => pad.left + (ci / 1200) * plotW;
    const yOf = (a) => pad.top + ((maxY - Math.max(minY, Math.min(maxY, a))) / (maxY - minY)) * plotH;
    state.aciBounds = { pad, plotW, plotH };

    // Grid
    ctx.strokeStyle = "#edf2ee";
    ctx.lineWidth = 1;
    for (let ci = 0; ci <= 1200; ci += 200) {
      const x = xOf(ci);
      ctx.beginPath(); ctx.moveTo(x, pad.top); ctx.lineTo(x, pad.top + plotH); ctx.stroke();
      ctx.fillStyle = "#4c6356";
      ctx.font = "10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(String(ci), x, pad.top + plotH + 15);
    }

    const yStep = maxY > 55 ? 15 : 10;
    for (let yv = 0; yv <= maxY; yv += yStep) {
      const y = yOf(yv);
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(W - pad.right, y); ctx.stroke();
      ctx.fillStyle = "#4c6356";
      ctx.font = "10px Consolas, monospace";
      ctx.textAlign = "right";
      ctx.fillText(String(yv), pad.left - 7, y + 3.5);
    }

    // Zero line
    ctx.strokeStyle = "#94a3b8";
    ctx.beginPath(); ctx.moveTo(pad.left, yOf(0)); ctx.lineTo(W - pad.right, yOf(0)); ctx.stroke();

    function drawLine(arr, key, color, width, dashed) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      if (dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      arr.forEach((pt, idx) => {
        const x = xOf(pt.ci);
        const y = yOf(pt[key]);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Limiting envelopes
    drawLine(pts, "wc", "rgba(2, 132, 199, 0.55)", 1.5, true);
    drawLine(pts, "wj", "rgba(217, 119, 6, 0.65)", 1.5, true);
    drawLine(pts, "wp", "rgba(124, 58, 237, 0.55)", 1.5, true);

    if (c4Ref.length) {
      drawLine(c4Ref, "an", "#94a3b8", 2.0, true);
    }

    // Actual A_n curve
    drawLine(pts, "an", "#15803d", 2.8, false);

    // Operating point marker
    const ox = xOf(op.ci);
    const oy = yOf(op.an);
    ctx.fillStyle = "#be123c";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ox, oy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#9ab0a2";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    // Legend
    ctx.font = "600 10px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#15803d"; ctx.fillText("━━ Aₙ", pad.left, 16);
    ctx.fillStyle = "#0284c7"; ctx.fillText("--- W꜀", pad.left + 52, 16);
    ctx.fillStyle = "#d97706"; ctx.fillText("--- Wⱼ", pad.left + 104, 16);
    ctx.fillStyle = "#7c3aed"; ctx.fillText("--- Wₚ", pad.left + 154, 16);
    if (c4Ref.length) {
      ctx.fillStyle = "#64748b"; ctx.fillText("--- C4 (Mısır)", pad.left + 206, 16);
    }

    ctx.fillStyle = "#374151";
    ctx.font = "600 10.5px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Hücrelerarası CO₂ Konsantrasyonu Cᵢ (µmol mol⁻¹)", pad.left + plotW / 2, H - 7);
  }

  function renderLightCanvas(lightData, currentPPFD, op) {
    const canvas = el.lightCanvas;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    const pad = { left: 52, right: 20, top: 28, bottom: 42 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const pts = lightData.pts;
    const maxY = Math.max(25, Math.ceil(Math.max(...pts.map(p => p.an)) / 10) * 10 + 5);
    const minY = -4;

    const xOf = (i) => pad.left + (i / 2000) * plotW;
    const yOf = (a) => pad.top + ((maxY - Math.max(minY, Math.min(maxY, a))) / (maxY - minY)) * plotH;

    // Grid
    ctx.strokeStyle = "#edf2ee";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 2000; i += 400) {
      const x = xOf(i);
      ctx.beginPath(); ctx.moveTo(x, pad.top); ctx.lineTo(x, pad.top + plotH); ctx.stroke();
      ctx.fillStyle = "#4c6356";
      ctx.font = "10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(String(i), x, pad.top + plotH + 15);
    }

    const yStep = maxY > 55 ? 15 : 10;
    for (let yv = 0; yv <= maxY; yv += yStep) {
      const y = yOf(yv);
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(W - pad.right, y); ctx.stroke();
      ctx.fillStyle = "#4c6356";
      ctx.font = "10px Consolas, monospace";
      ctx.textAlign = "right";
      ctx.fillText(String(yv), pad.left - 7, y + 3.5);
    }

    ctx.strokeStyle = "#94a3b8";
    ctx.beginPath(); ctx.moveTo(pad.left, yOf(0)); ctx.lineTo(W - pad.right, yOf(0)); ctx.stroke();

    // Curve
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(xOf(pt.ppfd), yOf(pt.an));
      else ctx.lineTo(xOf(pt.ppfd), yOf(pt.an));
    });
    ctx.stroke();

    // LCP marker
    ctx.fillStyle = "#0284c7";
    ctx.beginPath();
    ctx.arc(xOf(lightData.lcp), yOf(0), 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Current PPFD dot
    ctx.fillStyle = "#be123c";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(xOf(currentPPFD), yOf(op.an), 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#9ab0a2";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    ctx.font = "600 10px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#d97706"; ctx.fillText("━━ Aₙ(PPFD)", pad.left, 16);
    ctx.fillStyle = "#0284c7"; ctx.fillText(`● LCP = ${lightData.lcp.toFixed(1)}`, pad.left + 95, 16);

    ctx.fillStyle = "#374151";
    ctx.font = "600 10.5px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Fotosentetik Foton Akısı Yoğunluğu — PPFD (µmol m⁻²s⁻¹)", pad.left + plotW / 2, H - 7);
  }

  function renderPhysTable(op) {
    const rows = [
      ["V꜀ₘₐₓ(Tₗ)", op.tp.vcmax.toFixed(2), "µmol m⁻²s⁻¹", "Sıcaklığa düzeltilmiş maksimum Rubisco karboksilasyon hızı"],
      ["Jₘₐₓ(Tₗ)", op.tp.jmax.toFixed(2), "µmol m⁻²s⁻¹", "Sıcaklığa düzeltilmiş maksimum elektron taşıma kapasitesi"],
      ["J(PPFD)", op.j.toFixed(2), "µmol e⁻ m⁻²s⁻¹", "Mevcut ışıktaki gerçek elektron taşıma oranı"],
      ["R_d(Tₗ)", op.tp.rd.toFixed(2), "µmol m⁻²s⁻¹", "Işıkta mitokondriyal karanlık solunum hızı"],
      ["K꜀ / Kₒ", `${op.tp.kc.toFixed(1)} / ${op.tp.ko.toFixed(1)}`, "µmol/mol / mmol/mol", "Rubisco CO₂ ve O₂ Michaelis-Menten sabitleri"],
      ["Jₘₐₓ / V꜀ₘₐₓ Oranı", (op.tp.jmax / op.tp.vcmax).toFixed(2), "boyutsuz", "Karboksilasyon–ışık rejimi dengesi"]
    ];
    el.physTableBody.innerHTML = rows.map(r => `
      <tr>
        <td><strong>${r[0]}</strong></td>
        <td>${r[1]}</td>
        <td>${r[2]}</td>
        <td>${r[3]}</td>
      </tr>
    `).join("");
  }

  // Interactive hover on A-Ci canvas
  el.aciCanvas.addEventListener("mousemove", (evt) => {
    const b = state.aciBounds;
    if (!b || !state.aciPts.length) return;
    const rect = el.aciCanvas.getBoundingClientRect();
    const mx = (evt.clientX - rect.left) * (el.aciCanvas.width / rect.width);
    if (mx < b.pad.left || mx > b.pad.left + b.plotW) {
      el.aciTooltip.classList.add("hidden");
      return;
    }
    const estCi = ((mx - b.pad.left) / b.plotW) * 1200;
    let nearest = state.aciPts[0];
    let bestD = Infinity;
    for (const pt of state.aciPts) {
      const d = Math.abs(pt.ci - estCi);
      if (d < bestD) { bestD = d; nearest = pt; }
    }
    el.aciTooltip.innerHTML = `
      <strong>Cᵢ = ${nearest.ci} µmol mol⁻¹</strong><br>
      Aₙ: ${nearest.an.toFixed(2)} µmol m⁻²s⁻¹<br>
      Sınır: ${nearest.regime}
    `;
    el.aciTooltip.style.left = `${Math.min(rect.width - 200, Math.max(8, evt.clientX - rect.left + 12))}px`;
    el.aciTooltip.style.top = `${Math.max(8, evt.clientY - rect.top - 52)}px`;
    el.aciTooltip.classList.remove("hidden");
  });

  el.aciCanvas.addEventListener("mouseleave", () => el.aciTooltip.classList.add("hidden"));

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  el.btnExportCSV.addEventListener("click", () => {
    if (!state.aciPts.length) return;
    let csv = "Curve,X_Value,An_umol_m2_s,Wc,Wj,Wp,Limiting_Regime\n";
    for (const p of state.aciPts) {
      csv += `A-Ci,${p.ci},${p.an.toFixed(3)},${p.wc.toFixed(3)},${p.wj.toFixed(3)},${p.wp.toFixed(3)},"${p.regime}"\n`;
    }
    if (state.lightData) {
      for (const p of state.lightData.pts) {
        csv += `Light,${p.ppfd},${p.an.toFixed(3)},,,,\n`;
      }
    }
    downloadFile(csv, `fotosentezlab_${el.speciesSelect.value}.csv`, "text/csv;charset=utf-8");
  });

  el.btnExportPNG.addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = `fotosentezlab_${el.speciesSelect.value}_aci.png`;
    link.href = el.aciCanvas.toDataURL("image/png");
    document.body.appendChild(link);
    link.click();
    link.remove();
  });

  // Wire events
  el.btnLoadSample.addEventListener("click", () => loadSpeciesDefaults(el.speciesSelect.value));
  el.speciesSelect.addEventListener("change", () => loadSpeciesDefaults(el.speciesSelect.value));
  [el.ppfdRange, el.caRange, el.tempRange, el.vpdRange, el.vcmaxRange, el.jmaxRange].forEach(inp => {
    inp.addEventListener("input", runSimulation);
  });
  el.chkCompareC4.addEventListener("change", runSimulation);
  el.btnSimulate.addEventListener("click", runSimulation);

  // Initial load
  loadSpeciesDefaults("wheat");
})();
