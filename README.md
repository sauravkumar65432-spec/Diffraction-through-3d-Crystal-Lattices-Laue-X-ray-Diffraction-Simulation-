# Diffraction through 3D Crystal Lattices: Laue X-ray Diffraction Simulation

An interactive, dependency-free Virtual Labs web application styled after the Indian Ministry of Education (MoE) Virtual Labs interface for studying **Laue X-ray diffraction** through three-dimensional single-crystal lattices.

---

## Features

- **Classic MoE Virtual Labs Layout:**
  - Top header with custom SVG Virtual Labs emblem, *"An MoE Govt of India Initiative"* subtitle, `#FF6600` divider bar, and collapsible sidebar toggle.
  - Breadcrumb navigation (`Physical Sciences > Solid State Physics > Experiments`).
  - Eight structured tabs in the left navigation menu: **Aim**, **Theory**, **Pretest**, **Procedure**, **Simulation**, **Posttest**, **References**, and **Feedback**.
- **Comprehensive Theory & Assessments:**
  - Theory covering polychromatic Laue diffraction, Bragg's law, Laue equations, reciprocal lattice & Ewald sphere construction (with inline SVG diagram), and structure factor selection rules for SC, BCC, and FCC lattices.
  - Interactive 5-question **Pretest** and 5-question **Posttest** multiple-choice quizzes with instant scoring and color-coded explanations.
- **Real-Time 3D & 2D Laue Physics Simulation:**
  - **3D Experimental Setup Canvas (`js/renderer3d.js`):** Interactive drag-to-orbit schematic showing the X-ray source, collimator, rotatable SC/BCC/FCC unit cell, incident beam, diffracted rays, and movable detector plate (Transmission vs. Back-Reflection).
  - **2D Laue Detector Film (`js/detector.js`):** Calibrated $120 \times 120\text{ mm}$ dark photographic plate with millimeter reference rings, central beam stop / pinhole, optional wavelength spectrum coloring, optional `(hkl)` labels, and hover/click spot selection.
  - **Interactive Controls:** Crystal structure (`SC`, `BCC`, `FCC`), geometry mode (`Transmission`, `Back-Reflection`), lattice constant $a$ ($2.5\text{--}6.5\text{ \AA}$), tube voltage $V$ ($15\text{--}60\text{ kV}$), detector distance $D$ ($20\text{--}100\text{ mm}$), Euler rotation angles ($\phi_x, \phi_y, \phi_z$ from $-180^\circ$ to $+180^\circ$), and quick orientation presets (`[001]`, `[101]`, `[111]`, `Off-Axis`).
  - **Viewable, Exportable & Printable Results:**
    - Live **Spot Inspector** readout (`(hkl)`, $d$-spacing, wavelength $\lambda$, Bragg angle $\theta$, and detector coordinates $(x, y)$).
    - Filterable and sortable **Diffraction Spot Results** table with clickable rows that pin spots on the detector and 3D setup.
    - **View Full Report** modal combining configuration metadata, live 3D/2D canvas snapshots, quiz scores, and the full spot table, with **Export CSV** and **Print / Save PDF** support.

---

## Physics Model (`js/physics.js`)

1. **Reciprocal Lattice & Rotation:** Generates reciprocal lattice vectors $\vec{G}_{hkl} = \frac{1}{a}(h, k, l)$ for $|h|,|k|,|l| \le 6$ and applies the 3D Euler rotation matrix $R = R_z(\phi_z)R_y(\phi_y)R_x(\phi_x)$.
2. **Selection Rules:**
   - **SC:** All $(h, k, l) \neq (0, 0, 0)$ allowed.
   - **BCC:** Allowed when $h + k + l$ is even.
   - **FCC:** Allowed when $h, k, l$ are all even or all odd.
3. **Laue Wavelength Condition:** Computes the diffracted wavelength for incident unit vector $\hat{s}_0 = (0, 0, 1)$ via:
   $$\lambda = \frac{-2(\vec{G} \cdot \hat{s}_0)}{|\vec{G}|^2}$$
   filtered within $\lambda_{\min} \le \lambda \le \lambda_{\max}$, where $\lambda_{\min} = \frac{12.39842}{V\text{ (kV)}}\text{ \AA}$ and $\lambda_{\max} = 2.5\text{ \AA}$.
4. **Detector Projection & Intensity:** Projects valid forward-scattered (`Transmission`, $s_z > 0.08$) or back-scattered (`Back-Reflection`, $s_z < -0.08$) rays onto the flat detector plate at $z = \pm D$, groups collinear harmonics, and weights spot brightness using Kramers' continuous spectrum, atomic form-factor roll-off, and polarization.

---

## Project Structure

```text
laue-diffraction-vlabs/
├── index.html          # Main Virtual Labs shell and report modal
├── css/
│   └── styles.css      # Design system, responsive layout, modal, and print styles
├── js/
│   ├── physics.js      # 3D Laue diffraction engine and CSV exporter
│   ├── renderer3d.js   # HTML5 Canvas 3D experimental setup renderer
│   ├── detector.js     # HTML5 Canvas 2D Laue detector film renderer & hit-testing
│   ├── content.js      # Tab content, quiz data, results table, and report templates
│   └── app.js          # Application state, tab routing, events, and 60fps render loop
└── README.md
```

---

## Running Locally

This project uses vanilla HTML, CSS, and JavaScript with zero build steps or external dependencies.

- **Direct Browser Open:** Double-click `index.html` (or open it in any modern browser).
- **Local Static Server (optional):**
  ```powershell
  python -m http.server 8080
  ```
  Then open `http://localhost:8080` in your browser.
