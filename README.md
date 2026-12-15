# FotoSentezLab — Plant Photosynthesis ($C_3$/$C_4$ FvCB), Light Response & Stomatal Conductance Simulator

**Live Demo:** [https://sefayilmaz-bio.github.io/plant-photosynthesis-lab/](https://sefayilmaz-bio.github.io/plant-photosynthesis-lab/)

FotoSentezLab is a zero-dependency client-side plant ecophysiology simulator implementing the **Farquhar–von Caemmerer–Berry (1980)** $C_3$ biochemical photosynthesis model, the **von Caemmerer (2000)** $C_4$ $\text{CO}_2$-concentrating pathway, **Bernacchi et al. (2001)** leaf temperature kinetics, and **Medlyn et al. (2011)** optimal stomatal conductance coupling.

---

## Features

- **Real Plant Species Profiles**:
  - *Triticum aestivum* (Wheat, $C_3$)
  - *Zea mays* (Maize, $C_4$ with $\text{CO}_2$-concentrating PEPc pump)
  - *Arabidopsis thaliana* ($C_3$ model)
  - *Olea europaea* (Olive, drought-adapted Mediterranean $C_3$)
- **Interactive Environmental & Biochemical Controls**: Live sliders for PPFD (`0 – 2000 µmol m⁻² s⁻¹`), ambient $\text{CO}_2$ $C_a$ (`100 – 1000 µmol mol⁻¹`), leaf temperature $T_L$ (`5 – 45 °C`), VPD (`0.4 – 4.0 kPa`), $V_{c\max25}$, and $J_{\max25}$.
- **Dual Real-Time Canvases**:
  - **$A$–$C_i$ Carbon Response Curve** plotting net assimilation $A_n$, individual limiting envelopes ($W_c$, $W_j$, $W_p$), optional $C_4$ comparison curve, and operating point marker with hover tooltips.
  - **Light Response Curve ($A_n$ vs. PPFD)** computing the **Light Compensation Point (LCP)** and light-saturated $A_{\max}$.
- **Stomatal Water-Carbon Coupling**: Reports stomatal conductance $g_s$, leaf transpiration $E$, intercellular $C_i / C_a$ ratio, and intrinsic Water Use Efficiency ($\text{iWUE} = A_n / g_s$).
- **One-Click Exports**: Download $A$–$C_i$ & Light Response data as `CSV` and curves as `PNG`.

---

## Scientific Methodology & Equations

### 1. Farquhar–von Caemmerer–Berry (1980) $C_3$ Assimilation

Net $\text{CO}_2$ assimilation $A_n$ is governed by the minimum of Rubisco-limited ($W_c$), RuBP regeneration/light-limited ($W_j$), and triose-phosphate-utilization-limited ($W_p$) rates minus mitochondrial dark respiration $R_d$:

$$A_n = \min\!\left(\frac{V_{c\max}(C_i - \Gamma^*)}{C_i + K_c(1 + O/K_o)},\; \frac{J(C_i - \Gamma^*)}{4C_i + 8\Gamma^*},\; 3\,\text{TPU}\right) - R_d$$

where electron transport $J$ follows the non-rectangular hyperbola with quantum yield $\alpha = 0.24$ and curvature $\theta = 0.70$:

$$\theta J^2 - (\alpha I + J_{\max})J + \alpha I J_{\max} = 0$$

### 2. Bernacchi et al. (2001) & Medlyn et al. (2002) Temperature Scaling

Kinetic constants ($K_c$, $K_o$, $\Gamma^*$, $R_d$) follow Arrhenius scaling while $V_{c\max}$ and $J_{\max}$ follow peaked Arrhenius deactivation kinetics over $T_L$.

### 3. Medlyn et al. (2011) Optimal Stomatal Conductance

Stomatal conductance $g_s$ ($\text{mol m}^{-2}\text{s}^{-1}$) is coupled iteratively with $A_n$ and VPD ($\text{kPa}$):

$$g_s = g_0 + 1.6\left(1 + \frac{g_1}{\sqrt{\text{VPD}}}\right)\frac{\max(0, A_n)}{C_a}, \qquad C_i = C_a - \frac{1.6\,A_n}{g_s}$$

---

## Running Locally

Open `index.html` in any modern browser or serve locally:

```bash
python -m http.server 8000
```

## License & Copyright

**All Rights Reserved — Copyright © 2026 Sefa Yılmaz (`@sefayilmaz-bio`).**

See the [LICENSE](./LICENSE) file for full terms. Source code and live demos are publicly viewable strictly for portfolio review and educational inspection; copying, modifying, redistributing, or commercial/non-commercial reuse without prior written permission from the copyright holder is prohibited.
