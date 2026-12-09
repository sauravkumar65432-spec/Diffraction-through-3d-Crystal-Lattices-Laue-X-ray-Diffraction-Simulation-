(function (global) {
  "use strict";

  const VLabs = (global.VLabs = global.VLabs || {});

  const PRETEST_QUESTIONS = [
    {
      id: "pre1",
      question: "What type of X-ray radiation is used in the Laue diffraction method?",
      options: [
        "Monochromatic characteristic Kα X-rays",
        "Polychromatic (white) X-rays",
        "Monoenergetic synchrotron radiation only",
        "Filtered monochromatic Kβ X-rays"
      ],
      correctIndex: 1,
      explanation:
        "The Laue method illuminates a stationary single crystal with a continuous (polychromatic / white) X-ray spectrum so multiple (hkl) planes can simultaneously select wavelengths that satisfy Bragg's law."
    },
    {
      id: "pre2",
      question: "In the Laue method, how is the crystal sample positioned during exposure?",
      options: [
        "Rotated continuously about a vertical axis",
        "Ground into a fine polycrystalline powder",
        "Kept as a stationary single crystal",
        "Oscillated rapidly through ±45°"
      ],
      correctIndex: 2,
      explanation:
        "Because the incident beam contains a continuous range of wavelengths, a stationary single crystal allows each lattice plane orientation (fixed θ) to diffract whichever wavelength λ satisfies 2d sinθ = nλ."
    },
    {
      id: "pre3",
      question: "Which condition determines the minimum cutoff wavelength (λ_min) of the continuous X-ray spectrum?",
      options: [
        "The crystal lattice constant a",
        "The detector-to-crystal distance D",
        "The X-ray tube filament current",
        "The accelerating tube voltage V"
      ],
      correctIndex: 3,
      explanation:
        "By the Duane–Hunt law, an electron accelerated through voltage V transfers at most energy eV to a single X-ray photon, giving λ_min = hc / (eV) ≈ 12.40 / V(kV) Å."
    },
    {
      id: "pre4",
      question: "For a Body-Centered Cubic (BCC) crystal, which reflection is forbidden due to the structure factor?",
      options: [
        "(110)",
        "(100)",
        "(200)",
        "(211)"
      ],
      correctIndex: 1,
      explanation:
        "For BCC, F_hkl = f[1 + e^(-iπ(h+k+l))], which vanishes whenever h + k + l is odd. For (100), h + k + l = 1 (odd), so the reflection is systematically absent."
    },
    {
      id: "pre5",
      question: "In reciprocal space, the Laue condition is satisfied when a reciprocal lattice point lies:",
      options: [
        "Strictly at the origin (0, 0, 0)",
        "Outside the Ewald sphere of radius 1/λ_min",
        "Between the Ewald spheres corresponding to λ_min and λ_max",
        "Inside the innermost Ewald sphere of radius 1/λ_max"
      ],
      correctIndex: 2,
      explanation:
        "A continuous spectrum from λ_min to λ_max generates a family of Ewald spheres whose radii span 1/λ_max to 1/λ_min. Any reciprocal lattice point in the shaded region between these limiting spheres satisfies diffraction."
    }
  ];

  const POSTTEST_QUESTIONS = [
    {
      id: "post1",
      question: "Increasing the X-ray tube accelerating voltage V in a Laue experiment results in:",
      options: [
        "An increase in λ_min, reducing the total number of diffraction spots",
        "A decrease in λ_min, allowing higher-order reflections and more diffraction spots to appear",
        "No change in the diffraction pattern, only brighter spots",
        "A change in the Bragg angles θ of all existing spots"
      ],
      correctIndex: 1,
      explanation:
        "Increasing V lowers λ_min = hc/(eV), which expands the outer limiting Ewald sphere (radius 1/λ_min) and brings additional reciprocal lattice points into the active diffraction volume."
    },
    {
      id: "post2",
      question: "Diffraction spots lying on the same ellipse or hyperbola on a flat Laue film belong to planes that:",
      options: [
        "Have identical interplanar spacing d_hkl",
        "Diffract the exact same wavelength λ",
        "Share a common zone axis",
        "Are forbidden by structure factor selection rules"
      ],
      correctIndex: 2,
      explanation:
        "All crystal planes parallel to a given zone axis [uvw] reflect the incident beam onto a circular cone centered on that zone axis; intersecting this cone with a flat detector plane produces a conic section (ellipse in transmission, hyperbola in back-reflection)."
    },
    {
      id: "post3",
      question: "If the detector-to-crystal distance D is doubled while keeping all crystal and beam parameters constant, what happens to the radial distance r of a spot from the center?",
      options: [
        "It stays unchanged",
        "It increases by a factor of √2",
        "It doubles, since r = D tan(2θ)",
        "It quadruples, following an inverse-square law"
      ],
      correctIndex: 2,
      explanation:
        "A diffracted ray exits at angle 2θ relative to the beam axis. On a flat detector perpendicular to the beam at distance D, the radial offset is r = D tan(2θ) in transmission (or D |tan(2θ)| in back-reflection), so doubling D doubles r."
    },
    {
      id: "post4",
      question: "Why is the Laue method generally unsuitable for determining unknown crystal lattice constants accurately?",
      options: [
        "Because each spot is produced by a different unknown wavelength λ from the continuous spectrum",
        "Because single crystals cannot produce sharp diffraction spots",
        "Because Bragg's law does not apply to polychromatic beams",
        "Because back-reflection spots overlap at the central beam stop"
      ],
      correctIndex: 0,
      explanation:
        "From Bragg's law 2d sinθ = nλ, measuring a spot position yields θ, but without knowing the specific λ selected by that plane, the absolute d-spacing (and hence lattice constant a) cannot be uniquely determined."
    },
    {
      id: "post5",
      question: "Comparing FCC and SC lattices of the same lattice parameter a under identical beam conditions, which produces fewer total diffraction spots?",
      options: [
        "SC, because its atoms are only at unit cell corners",
        "FCC, due to structure factor extinction rules requiring h, k, l to be unmixed",
        "Both produce the exact same number of spots",
        "SC, because it has a smaller unit cell volume"
      ],
      correctIndex: 1,
      explanation:
        "All (hkl) planes are allowed in SC, whereas FCC allows only unmixed indices (all even or all odd), eliminating roughly 75% of reciprocal lattice points."
    }
  ];

  function renderAim() {
    return `
      <div class="vl-aim-box">
        <span class="vl-aim-label">Objective</span>
        <p class="vl-aim-quote">
          “To study X-ray diffraction through three-dimensional crystal lattices and simulate the resulting Laue diffraction spot patterns for different crystal structures, lattice parameters, and orientations.”
        </p>
      </div>

      <div class="vl-section-card" style="margin-top: 22px;">
        <h2 class="vl-section-heading">Key Learning Outcomes</h2>
        <ul style="margin: 0; padding-left: 20px; line-height: 1.8;">
          <li>Understand how a polychromatic (white) X-ray beam interacts with a stationary 3D single crystal.</li>
          <li>Relate real-space crystal orientation and lattice constant <span class="math">a</span> to reciprocal lattice vectors and the Ewald sphere construction.</li>
          <li>Observe systematic absences arising from the structure factor <span class="math">F<sub>hkl</sub></span> in Simple Cubic (SC), Body-Centered Cubic (BCC), and Face-Centered Cubic (FCC) crystals.</li>
          <li>Compare Transmission and Back-Reflection Laue geometries and inspect individual diffraction spots <span class="math">(hkl)</span>.</li>
        </ul>
        <div class="vl-cta-row">
          <button type="button" class="vl-btn vl-btn-primary" data-jump-tab="theory">Read Theory</button>
          <button type="button" class="vl-btn vl-btn-orange" data-jump-tab="simulation">Launch Simulation</button>
        </div>
      </div>
    `;
  }

  function renderTheory() {
    return `
      <div class="vl-section-card">
        <h2 class="vl-section-heading">1. Introduction to Laue Diffraction</h2>
        <p>
          Developed by Max von Laue in 1912, the <strong>Laue method</strong> was the first technique used to demonstrate X-ray diffraction by crystals. A collimated beam of <strong>polychromatic (white) X-rays</strong> containing a continuous range of wavelengths from <span class="math">&lambda;<sub>min</sub></span> to <span class="math">&lambda;<sub>max</sub></span> is directed onto a <strong>stationary single crystal</strong>.
        </p>
        <p>
          Because the crystal orientation is fixed, each set of lattice planes <span class="math">(hkl)</span> makes a fixed Bragg angle <span class="math">&theta;</span> with the incident beam. Rather than rotating the crystal to satisfy Bragg’s law, each family of planes automatically selects the specific wavelength <span class="math">&lambda;</span> from the continuous spectrum that satisfies the diffraction condition, producing a distinct array of spots on a flat photographic film or area detector.
        </p>
      </div>

      <div class="vl-section-card">
        <h2 class="vl-section-heading">2. Bragg’s Law &amp; Laue Equations</h2>
        <p>
          In real space, constructive interference from parallel crystal planes of interplanar spacing <span class="math">d<sub>hkl</sub></span> occurs when <strong>Bragg’s Law</strong> is satisfied:
        </p>
        <div class="math-block">
          <span>2<i>d</i><sub><i>hkl</i></sub> sin&thinsp;<i>&theta;</i> = <i>n&lambda;</i></span>
        </div>
        <p>
          Equivalently, treating the 3D crystal as a periodic array of scatterers with primitive lattice vectors <span class="math-vec">a</span>, <span class="math-vec">b</span>, <span class="math-vec">c</span>, incident unit wavevector <span class="math-vec">s</span><sub>0</sub>, and diffracted unit wavevector <span class="math-vec">s</span>, the three-dimensional phase matching conditions yield the <strong>Laue Equations</strong>:
        </p>
        <div class="math-block">
          <span><span class="math-vec">a</span> &middot; (<span class="math-vec">s</span> &minus; <span class="math-vec">s</span><sub>0</sub>) = <i>h&lambda;</i></span>
          <span><span class="math-vec">b</span> &middot; (<span class="math-vec">s</span> &minus; <span class="math-vec">s</span><sub>0</sub>) = <i>k&lambda;</i></span>
          <span><span class="math-vec">c</span> &middot; (<span class="math-vec">s</span> &minus; <span class="math-vec">s</span><sub>0</sub>) = <i>l&lambda;</i></span>
        </div>
        <p>
          where <span class="math">(h, k, l)</span> are integers proportional to the Miller indices of the diffracting planes.
        </p>
      </div>

      <div class="vl-section-card">
        <h2 class="vl-section-heading">3. Reciprocal Lattice &amp; Ewald Sphere Construction</h2>
        <p>
          In reciprocal space, the three Laue equations combine into a single vector condition using the reciprocal lattice vector <span class="math-vec">G</span><sub><i>hkl</i></sub> = <i>h</i><span class="math-vec">b</span><sub>1</sub> + <i>k</i><span class="math-vec">b</span><sub>2</sub> + <i>l</i><span class="math-vec">b</span><sub>3</sub> (with |<span class="math-vec">G</span><sub><i>hkl</i></sub>| = 1/<i>d<sub>hkl</sub></i>):
        </p>
        <div class="math-block">
          <span><span class="math-vec">s</span> &minus; <span class="math-vec">s</span><sub>0</sub> = <i>&lambda;</i><span class="math-vec">G</span><sub><i>hkl</i></sub></span>
          <span>&rArr;</span>
          <span>
            <i>&lambda;</i> =
            <span class="math-frac">
              <span>&minus;2(<span class="math-vec">G</span><sub><i>hkl</i></sub> &middot; <span class="math-vec">s</span><sub>0</sub>)</span>
              <span>|<span class="math-vec">G</span><sub><i>hkl</i></sub>|<sup>2</sup></span>
            </span>
          </span>
        </div>
        <p>
          Geometrically, the polychromatic beam defines a continuous family of <strong>Ewald spheres</strong> passing through the reciprocal space origin <span class="math">O</span>, bounded by an inner sphere of radius <span class="math">1/&lambda;<sub>max</sub></span> and an outer sphere of radius <span class="math">1/&lambda;<sub>min</sub></span>. By the Duane–Hunt law, the short-wavelength cutoff <span class="math">&lambda;<sub>min</sub></span> is set by the X-ray tube accelerating voltage <span class="math">V</span>:
        </p>
        <div class="math-block">
          <span>
            <i>&lambda;</i><sub>min</sub> =
            <span class="math-frac">
              <span><i>hc</i></span>
              <span><i>eV</i></span>
            </span>
            &approx;
            <span class="math-frac">
              <span>12.398</span>
              <span><i>V</i> (kV)</span>
            </span>
            &nbsp;&Aring;
          </span>
        </div>
        <p>
          Every allowed reciprocal lattice point <span class="math-vec">G</span><sub><i>hkl</i></sub> lying inside the crescent volume between the <span class="math">&lambda;<sub>min</sub></span> and <span class="math">&lambda;<sub>max</sub></span> Ewald spheres produces a Laue spot on the detector.
        </p>

        <div class="vl-diagram-box">
          <svg viewBox="0 0 640 280" width="100%" style="max-width: 600px; height: auto;" role="img" aria-label="Ewald Sphere Construction for Polychromatic Laue Diffraction">
            <defs>
              <marker id="arrowBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#1F4E78" />
              </marker>
              <marker id="arrowOrange" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#FF6600" />
              </marker>
            </defs>
            <!-- Outer Ewald Sphere (lambda_min -> larger radius 1/lambda_min) -->
            <circle cx="250" cy="140" r="120" fill="#e8f3fc" stroke="#2B7BBA" stroke-width="2" />
            <!-- Inner Ewald Sphere (lambda_max -> smaller radius 1/lambda_max) -->
            <circle cx="322" cy="140" r="48" fill="#ffffff" stroke="#64748b" stroke-width="1.8" stroke-dasharray="5 3" />
            <!-- Incident beam axis -->
            <line x1="70" y1="140" x2="430" y2="140" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="4 3" />
            <!-- Reciprocal lattice grid dots -->
            <g fill="#94a3b8">
              <circle cx="250" cy="60" r="2.5" /><circle cx="290" cy="60" r="2.5" /><circle cx="330" cy="60" r="2.5" />
              <circle cx="210" cy="100" r="2.5" /><circle cx="250" cy="100" r="2.5" /><circle cx="290" cy="100" r="2.5" />
              <circle cx="330" cy="100" r="2.5" /><circle cx="210" cy="180" r="2.5" /><circle cx="250" cy="180" r="2.5" />
              <circle cx="290" cy="180" r="2.5" /><circle cx="330" cy="180" r="2.5" /><circle cx="290" cy="220" r="2.5" />
            </g>
            <!-- Origin O at (370, 140) -->
            <circle cx="370" cy="140" r="4.5" fill="#1F4E78" />
            <text x="380" y="156" font-size="13" font-weight="700" fill="#1F4E78">O (0,0,0)</text>
            <!-- Active Reciprocal Lattice Point G inside shaded crescent -->
            <circle cx="290" cy="60" r="5" fill="#FF6600" />
            <text x="297" y="54" font-size="12" font-weight="700" fill="#FF6600">G_hkl</text>
            <!-- Vector G from O to G_hkl -->
            <line x1="370" y1="140" x2="294" y2="64" stroke="#FF6600" stroke-width="2" marker-end="url(#arrowOrange)" />
            <!-- Sphere center & wavevector s0 -->
            <circle cx="250" cy="140" r="3.5" fill="#1F4E78" />
            <line x1="250" y1="140" x2="364" y2="140" stroke="#1F4E78" stroke-width="2" marker-end="url(#arrowBlue)" />
            <text x="295" y="133" font-size="12" font-weight="600" fill="#1F4E78">s₀ / λ</text>
            <!-- Labels -->
            <text x="150" y="34" font-size="12" font-weight="600" fill="#2B7BBA">Outer Sphere (R = 1/λ_min)</text>
            <text x="315" y="102" font-size="11" fill="#475569">Inner (1/λ_max)</text>
            <text x="460" y="88" font-size="12" fill="#1F4E78" font-weight="600">Active Laue Zone</text>
            <text x="460" y="106" font-size="11.5" fill="#475569">All G_hkl in the shaded region</text>
            <text x="460" y="122" font-size="11.5" fill="#475569">between the two spheres satisfy</text>
            <text x="460" y="138" font-size="11.5" fill="#475569">λ_min ≤ λ ≤ λ_max.</text>
          </svg>
          <p class="vl-diagram-caption">
            <strong>Figure 1:</strong> Ewald sphere construction for polychromatic X-rays. Reciprocal lattice points lying in the shaded region between <span class="math">1/&lambda;<sub>max</sub></span> and <span class="math">1/&lambda;<sub>min</sub></span> diffract simultaneously.
          </p>
        </div>
      </div>

      <div class="vl-section-card">
        <h2 class="vl-section-heading">4. Structure Factor &amp; Selection Rules</h2>
        <p>
          While the Bravais lattice geometry sets the positions of the Laue spots, the atomic basis within the unit cell determines their intensities through the <strong>geometric structure factor</strong> <span class="math">F<sub>hkl</sub></span>:
        </p>
        <div class="math-block">
          <span>
            <i>F</i><sub><i>hkl</i></sub> = &sum;<sub><i>j</i></sub> <i>f</i><sub><i>j</i></sub> <i>e</i><sup>&minus;2&pi;<i>i</i>(<i>hx<sub>j</sub></i> + <i>ky<sub>j</sub></i> + <i>lz<sub>j</sub></i>)</sup>
          </span>
          <span style="font-size: 0.95rem; color: #475569;">(Spot Intensity &prop; |<i>F</i><sub><i>hkl</i></sub>|<sup>2</sup>)</span>
        </div>
        <div class="vl-table-wrap">
          <table class="vl-table">
            <thead>
              <tr>
                <th>Crystal Structure</th>
                <th>Basis Atom Positions</th>
                <th>Allowed Reflections (<span class="math">F<sub>hkl</sub> &ne; 0</span>)</th>
                <th>Systematic Absences (<span class="math">F<sub>hkl</sub> = 0</span>)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Simple Cubic (SC)</strong></td>
                <td><span class="math">(0, 0, 0)</span></td>
                <td>All <span class="math">(h, k, l)</span> allowed (<span class="math">F = f</span>)</td>
                <td>None</td>
              </tr>
              <tr>
                <td><strong>Body-Centered Cubic (BCC)</strong></td>
                <td><span class="math">(0,0,0), (&frac12;,&frac12;,&frac12;)</span></td>
                <td><span class="math">h + k + l = </span> even (<span class="math">F = 2f</span>)</td>
                <td><span class="math">h + k + l = </span> odd (e.g., <span class="math">(100), (111)</span>)</td>
              </tr>
              <tr>
                <td><strong>Face-Centered Cubic (FCC)</strong></td>
                <td><span class="math">(0,0,0), (&frac12;,&frac12;,0), (&frac12;,0,&frac12;), (0,&frac12;,&frac12;)</span></td>
                <td><span class="math">h, k, l</span> all even or all odd (<span class="math">F = 4f</span>)</td>
                <td>Mixed even/odd indices (e.g., <span class="math">(100), (110)</span>)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderProcedure() {
    return `
      <div class="vl-section-card">
        <h2 class="vl-section-heading">Step-by-Step Operating Procedure</h2>
        <ol class="vl-steps-list">
          <li class="vl-step-item">
            <div>
              Select the <strong>Crystal Structure</strong> (Simple Cubic, BCC, or FCC) from the control panel on the right of the Simulation workspace.
            </div>
          </li>
          <li class="vl-step-item">
            <div>
              Adjust the <strong>Lattice Constant (<span class="math">a</span>)</strong> in Angstroms (&Aring;) and the <strong>X-ray Tube Voltage (<span class="math">V</span>)</strong> in kV to set the short-wavelength cutoff <span class="math">&lambda;<sub>min</sub></span>.
            </div>
          </li>
          <li class="vl-step-item">
            <div>
              Set the <strong>Crystal Orientation</strong> (<span class="math">&phi;<sub>x</sub>, &phi;<sub>y</sub>, &phi;<sub>z</sub></span> Euler rotation angles) and <strong>Detector Distance (<span class="math">D</span>)</strong> in mm. You can also drag inside the 3D viewport to orbit the experimental apparatus.
            </div>
          </li>
          <li class="vl-step-item">
            <div>
              Toggle between <strong>Transmission Laue</strong> (detector behind the crystal) and <strong>Back-Reflection Laue</strong> (detector between the source and crystal) modes.
            </div>
          </li>
          <li class="vl-step-item">
            <div>
              Observe the live 2D detector screen and 3D crystal/beam schematic; <strong>hover or click</strong> on any diffraction spot to inspect its Miller indices <span class="math">(hkl)</span>, Bragg angle <span class="math">&theta;</span>, interplanar spacing <span class="math">d<sub>hkl</sub></span>, and diffracted wavelength <span class="math">&lambda;</span>.
            </div>
          </li>
          <li class="vl-step-item">
            <div>
              Click <strong>“Reset”</strong> to restore default parameters or <strong>“Export Data”</strong> to download the complete table of simulated diffraction spot coordinates as a CSV file.
            </div>
          </li>
        </ol>
        <div class="vl-cta-row">
          <button type="button" class="vl-btn vl-btn-orange" data-jump-tab="simulation">Go to Simulation</button>
        </div>
      </div>
    `;
  }

  function renderQuizHTML(quizKey, title, subtitle, questions, state) {
    const submitted = state.submitted;
    let score = 0;
    if (submitted) {
      questions.forEach((q, idx) => {
        if (state.answers[idx] === q.correctIndex) score++;
      });
    }

    const bannerHtml = submitted
      ? `<div class="vl-quiz-score-banner">
           Score: <strong>${score} / ${questions.length}</strong> (${Math.round((score / questions.length) * 100)}%)
           ${score === questions.length ? " — Excellent work!" : " — Review the color-coded explanations below."}
         </div>`
      : "";

    const cardsHtml = questions
      .map((q, qIdx) => {
        const chosen = state.answers[qIdx];
        const isCorrect = submitted && chosen === q.correctIndex;
        const cardClass = submitted ? (isCorrect ? "is-correct" : "is-incorrect") : "";

        const optionsHtml = q.options
          .map((optText, oIdx) => {
            let optClass = "";
            if (submitted) {
              if (oIdx === q.correctIndex) optClass = "opt-correct";
              else if (chosen === oIdx && chosen !== q.correctIndex) optClass = "opt-wrong";
            }
            const checkedAttr = chosen === oIdx ? "checked" : "";
            const disabledAttr = submitted ? "disabled" : "";
            return `
              <label class="vl-quiz-option ${optClass}">
                <input type="radio" name="${quizKey}_q${qIdx}" value="${oIdx}" ${checkedAttr} ${disabledAttr} data-quiz="${quizKey}" data-qidx="${qIdx}" />
                <span>${optText}</span>
              </label>
            `;
          })
          .join("");

        const explanationHtml = submitted
          ? `<div class="vl-quiz-explanation ${isCorrect ? "exp-correct" : "exp-wrong"}">
               <strong>${isCorrect ? "Correct:" : "Incorrect:"}</strong> ${q.explanation}
             </div>`
          : "";

        return `
          <div class="vl-quiz-card ${cardClass}">
            <p class="vl-quiz-question">Q${qIdx + 1}. ${q.question}</p>
            <div class="vl-quiz-options">${optionsHtml}</div>
            ${explanationHtml}
          </div>
        `;
      })
      .join("");

    return `
      <div class="vl-section-card">
        <div class="vl-quiz-header">
          <div>
            <h2 class="vl-section-heading" style="margin-bottom: 4px; border-bottom: none; padding-bottom: 0;">${title}</h2>
            <p style="margin: 0; color: var(--vl-text-muted); font-size: 0.92rem;">${subtitle}</p>
          </div>
          <div style="display: flex; gap: 8px;">
            <button type="button" class="vl-btn vl-btn-orange" data-submit-quiz="${quizKey}" ${submitted ? "disabled" : ""}>Submit Answers</button>
            <button type="button" class="vl-btn vl-btn-outline" data-reset-quiz="${quizKey}">Reset Quiz</button>
          </div>
        </div>
        ${bannerHtml}
        ${cardsHtml}
      </div>
    `;
  }

  function renderSimulationHTML(params) {
    return `
      <div class="sim-layout">
        <!-- Left/Top Visual Viewport -->
        <div class="sim-viewports">
          <div class="sim-telemetry-bar">
            <div class="sim-telemetry-item"><strong>&lambda;<sub>min</sub>:</strong> <span id="telLambdaMin">—</span> &Aring;</div>
            <div class="sim-telemetry-item"><strong>&lambda;<sub>max</sub>:</strong> <span id="telLambdaMax">—</span> &Aring;</div>
            <div class="sim-telemetry-item"><strong>Active Spots:</strong> <span id="telSpotCount">—</span></div>
            <div class="sim-telemetry-item"><strong>Mode:</strong> <span id="telMode">—</span></div>
          </div>

          <div class="sim-split-canvases">
            <!-- 3D Experimental Setup View -->
            <div class="sim-panel">
              <div class="sim-panel-header">
                <h3 class="sim-panel-title">3D Experimental Setup</h3>
                <button type="button" id="btnResetCam" class="sim-preset-btn" style="flex: 0 0 auto;">Reset View</button>
              </div>
              <div class="sim-canvas-wrap sim-canvas-wrap-3d">
                <canvas id="canvas3D" class="sim-canvas sim-canvas-3d"></canvas>
                <div class="sim-canvas-hint sim-canvas-hint-light">Drag to orbit 3D apparatus</div>
              </div>
            </div>

            <!-- 2D Laue Detector Film View -->
            <div class="sim-panel">
              <div class="sim-panel-header">
                <h3 class="sim-panel-title">2D Laue Detector Film</h3>
                <span class="sim-badge" id="badgePlateSize">120 &times; 120 mm</span>
              </div>
              <div class="sim-canvas-wrap">
                <canvas id="canvasDetector" class="sim-canvas"></canvas>
                <div class="sim-canvas-hint">Hover or click any spot to inspect</div>
              </div>
              <div id="spectrumBar" class="sim-spectrum-bar visible">
                <span>Wavelength Spectrum (&Aring;)</span>
                <div class="sim-spectrum-gradient"></div>
                <div class="sim-spectrum-labels">
                  <span id="specMinLabel">&lambda;min</span>
                  <span>Mid</span>
                  <span id="specMaxLabel">&lambda;max</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Interactive Spot Inspector -->
          <div class="sim-inspector" id="spotInspector">
            <div class="sim-inspector-header">
              <h3 class="sim-inspector-title">Spot Inspector</h3>
              <span class="sim-inspector-status" id="inspStatus">Hover or click a spot on the 2D detector film</span>
            </div>
            <div class="sim-inspector-grid">
              <div class="sim-metric">
                <span class="sim-metric-label">Plane (hkl)</span>
                <span class="sim-metric-value" id="inspHKL">—</span>
              </div>
              <div class="sim-metric">
                <span class="sim-metric-label">d-spacing (&Aring;)</span>
                <span class="sim-metric-value" id="inspD">—</span>
              </div>
              <div class="sim-metric">
                <span class="sim-metric-label">Wavelength &lambda; (&Aring;)</span>
                <span class="sim-metric-value" id="inspLambda">—</span>
              </div>
              <div class="sim-metric">
                <span class="sim-metric-label">Bragg Angle &theta; (&deg;)</span>
                <span class="sim-metric-value" id="inspTheta">—</span>
              </div>
              <div class="sim-metric">
                <span class="sim-metric-label">Coords (x, y) mm</span>
                <span class="sim-metric-value" id="inspCoords">—</span>
              </div>
            </div>
          </div>

          <!-- Viewable Diffraction Results Data Table -->
          <div class="sim-results-card" id="resultsCard">
            <div class="sim-results-header">
              <div class="sim-results-title-wrap">
                <h3 class="sim-panel-title">Diffraction Spot Results</h3>
                <span class="sim-badge" id="resultsCountBadge">0 spots</span>
              </div>
              <div class="sim-results-toolbar">
                <input
                  type="text"
                  id="resultsFilter"
                  class="sim-filter-input"
                  placeholder="Filter (hkl), e.g. 110"
                  aria-label="Filter diffraction spots by Miller indices"
                />
                <select id="resultsSort" class="sim-sort-select" aria-label="Sort diffraction spots">
                  <option value="intensity">Sort: Intensity (High &rarr; Low)</option>
                  <option value="theta">Sort: Bragg Angle &theta; (Low &rarr; High)</option>
                  <option value="lambda">Sort: Wavelength &lambda; (Low &rarr; High)</option>
                  <option value="dspacing">Sort: d-spacing (High &rarr; Low)</option>
                  <option value="radius">Sort: Radial Pos r (Low &rarr; High)</option>
                </select>
              </div>
            </div>
            <div class="sim-results-table-wrap">
              <table class="sim-results-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Plane (hkl)</th>
                    <th>d (&Aring;)</th>
                    <th>&lambda; (&Aring;)</th>
                    <th>&theta; (&deg;)</th>
                    <th>x (mm)</th>
                    <th>y (mm)</th>
                    <th>Rel. Intensity</th>
                  </tr>
                </thead>
                <tbody id="resultsTableBody"></tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Right Interactive Controls Panel -->
        <aside class="sim-controls" aria-label="Simulation Parameters">
          <h3 class="sim-controls-title">Experiment Controls</h3>

          <div class="sim-control-group">
            <div class="sim-label-row">
              <label for="ctrlStructure">Crystal Structure</label>
            </div>
            <select id="ctrlStructure" class="sim-select">
              <option value="SC" ${params.structure === "SC" ? "selected" : ""}>Simple Cubic (SC)</option>
              <option value="BCC" ${params.structure === "BCC" ? "selected" : ""}>Body-Centered Cubic (BCC)</option>
              <option value="FCC" ${params.structure === "FCC" ? "selected" : ""}>Face-Centered Cubic (FCC)</option>
            </select>
          </div>

          <div class="sim-control-group">
            <div class="sim-label-row">
              <span>Laue Geometry Mode</span>
            </div>
            <div class="sim-mode-toggle" role="group" aria-label="Laue Mode">
              <button type="button" class="sim-mode-btn ${params.mode === "transmission" ? "active" : ""}" data-mode="transmission">Transmission</button>
              <button type="button" class="sim-mode-btn ${params.mode === "back-reflection" ? "active" : ""}" data-mode="back-reflection">Back-Reflection</button>
            </div>
          </div>

          <div class="sim-control-group">
            <div class="sim-label-row">
              <label for="ctrlA">Lattice Constant a</label>
              <span class="sim-readout" id="valA">${params.a.toFixed(2)} &Aring;</span>
            </div>
            <input id="ctrlA" class="sim-slider" type="range" min="2.5" max="6.5" step="0.05" value="${params.a}" />
          </div>

          <div class="sim-control-group">
            <div class="sim-label-row">
              <label for="ctrlVoltage">Tube Voltage V</label>
              <span class="sim-readout" id="valVoltage">${params.voltage.toFixed(0)} kV</span>
            </div>
            <input id="ctrlVoltage" class="sim-slider" type="range" min="15" max="60" step="1" value="${params.voltage}" />
          </div>

          <div class="sim-control-group">
            <div class="sim-label-row">
              <label for="ctrlDistance">Detector Distance D</label>
              <span class="sim-readout" id="valDistance">${params.distance.toFixed(0)} mm</span>
            </div>
            <input id="ctrlDistance" class="sim-slider" type="range" min="20" max="100" step="1" value="${params.distance}" />
          </div>

          <div class="sim-control-group">
            <div class="sim-label-row">
              <span>Orientation Presets</span>
            </div>
            <div class="sim-preset-row">
              <button type="button" class="sim-preset-btn" data-orient="0,0,0">[001]</button>
              <button type="button" class="sim-preset-btn" data-orient="0,45,0">[101]</button>
              <button type="button" class="sim-preset-btn" data-orient="35.26,45,0">[111]</button>
              <button type="button" class="sim-preset-btn" data-orient="14,-22,8">Off-Axis</button>
            </div>
          </div>

          <div class="sim-control-group">
            <div class="sim-label-row">
              <label for="ctrlRx">Crystal Rotation X (&phi;<sub>x</sub>)</label>
              <span class="sim-readout" id="valRx">${params.rx}&deg;</span>
            </div>
            <input id="ctrlRx" class="sim-slider" type="range" min="-180" max="180" step="1" value="${params.rx}" />
          </div>

          <div class="sim-control-group">
            <div class="sim-label-row">
              <label for="ctrlRy">Crystal Rotation Y (&phi;<sub>y</sub>)</label>
              <span class="sim-readout" id="valRy">${params.ry}&deg;</span>
            </div>
            <input id="ctrlRy" class="sim-slider" type="range" min="-180" max="180" step="1" value="${params.ry}" />
          </div>

          <div class="sim-control-group">
            <div class="sim-label-row">
              <label for="ctrlRz">Crystal Rotation Z (&phi;<sub>z</sub>)</label>
              <span class="sim-readout" id="valRz">${params.rz}&deg;</span>
            </div>
            <input id="ctrlRz" class="sim-slider" type="range" min="-180" max="180" step="1" value="${params.rz}" />
          </div>

          <div class="sim-control-group" style="margin-top: 10px;">
            <label class="sim-checkbox-row">
              <input id="ctrlLabels" type="checkbox" ${params.showLabels ? "checked" : ""} />
              <span>Show Miller Indices (hkl)</span>
            </label>
            <label class="sim-checkbox-row">
              <input id="ctrlColor" type="checkbox" ${params.colorByWavelength ? "checked" : ""} />
              <span>Color Spots by Wavelength</span>
            </label>
          </div>

          <div class="sim-action-stack">
            <div class="sim-action-row">
              <button type="button" id="btnResetSim" class="vl-btn vl-btn-outline">Reset</button>
              <button type="button" id="btnExportCSV" class="vl-btn vl-btn-primary">Export Data</button>
            </div>
            <button type="button" id="btnViewReport" class="vl-btn vl-btn-orange" style="width: 100%;">
              View Full Report
            </button>
          </div>
        </aside>
      </div>
    `;
  }

  function renderReferences() {
    return `
      <div class="vl-section-card">
        <h2 class="vl-section-heading">Academic Textbooks &amp; Literature References</h2>
        <ol class="vl-ref-list">
          <li class="vl-ref-item">
            <span class="vl-ref-num">[1]</span>
            <div>
              <strong>Cullity, B. D., &amp; Stock, S. R.</strong> <em>Elements of X-Ray Diffraction</em> (3rd ed.). Prentice Hall. (Chapter 3: <em>Diffraction II: Intensities of Diffracted Beams</em>; Chapter 4: <em>Laue Photographs</em>).
            </div>
          </li>
          <li class="vl-ref-item">
            <span class="vl-ref-num">[2]</span>
            <div>
              <strong>Kittel, C.</strong> <em>Introduction to Solid State Physics</em> (8th ed.). John Wiley &amp; Sons. (Chapter 2: <em>Wave Diffraction and the Reciprocal Lattice</em>).
            </div>
          </li>
          <li class="vl-ref-item">
            <span class="vl-ref-num">[3]</span>
            <div>
              <strong>Ashcroft, N. W., &amp; Mermin, N. D.</strong> <em>Solid State Physics</em>. Brooks/Cole. (Chapter 6: <em>Determination of Crystal Structures by X-Ray Diffraction</em>).
            </div>
          </li>
          <li class="vl-ref-item">
            <span class="vl-ref-num">[4]</span>
            <div>
              <strong>Amor&oacute;s, J. L., Buerger, M. J., &amp; Canut de Amor&oacute;s, M.</strong> <em>The Laue Method</em>. Academic Press.
            </div>
          </li>
        </ol>
      </div>
    `;
  }

  function renderFeedback(feedbackState) {
    const renderStars = (group, value) => {
      return [1, 2, 3, 4, 5]
        .map(
          (n) => `
          <button
            type="button"
            class="vl-star-btn ${n <= value ? "filled" : ""}"
            data-star-group="${group}"
            data-star-val="${n}"
            aria-label="${n} star${n > 1 ? "s" : ""}"
          >&#9733;</button>`
        )
        .join("");
    };

    const summaryHtml = feedbackState.submittedData
      ? `
        <div class="vl-feedback-summary">
          <strong>Thank you for your feedback!</strong> Your evaluation has been recorded for
          <em>${feedbackState.submittedData.institution || "your institution"}</em>
          (Simulation Accuracy: ${feedbackState.submittedData.accuracyRating}/5, UI: ${feedbackState.submittedData.uiRating}/5).
        </div>
      `
      : "";

    return `
      <div class="vl-section-card">
        <h2 class="vl-section-heading">Virtual Labs User Feedback</h2>
        <p style="margin-top: 0; color: var(--vl-text-muted); font-size: 0.94rem;">
          Help us improve the Virtual Labs Solid State Physics experiments by sharing your experience with this simulation.
        </p>

        <form id="feedbackForm" novalidate>
          <div class="vl-form-grid">
            <div class="vl-form-field">
              <label class="vl-form-label" for="fbName">Full Name *</label>
              <input class="vl-input" id="fbName" type="text" required placeholder="e.g., Ananya Sharma" value="${feedbackState.name}" />
            </div>

            <div class="vl-form-field">
              <label class="vl-form-label" for="fbEmail">Email Address *</label>
              <input class="vl-input" id="fbEmail" type="email" required placeholder="e.g., ananya@university.ac.in" value="${feedbackState.email}" />
            </div>

            <div class="vl-form-field full-width">
              <label class="vl-form-label" for="fbInstitution">Institution / University</label>
              <input class="vl-input" id="fbInstitution" type="text" placeholder="e.g., Department of Physics, IIT / Central University" value="${feedbackState.institution}" />
            </div>

            <div class="vl-form-field">
              <span class="vl-form-label">Simulation Accuracy</span>
              <div class="vl-stars" role="radiogroup" aria-label="Simulation Accuracy Rating">
                ${renderStars("accuracyRating", feedbackState.accuracyRating)}
              </div>
            </div>

            <div class="vl-form-field">
              <span class="vl-form-label">User Interface &amp; Usability</span>
              <div class="vl-stars" role="radiogroup" aria-label="User Interface Rating">
                ${renderStars("uiRating", feedbackState.uiRating)}
              </div>
            </div>

            <div class="vl-form-field full-width">
              <label class="vl-form-label" for="fbComments">Comments &amp; Suggestions</label>
              <textarea class="vl-textarea" id="fbComments" rows="4" placeholder="Share observations about the Laue physics simulation, clarity of theory, or suggested features...">${feedbackState.comments}</textarea>
            </div>
          </div>

          <div style="margin-top: 6px; display: flex; gap: 10px;">
            <button type="submit" class="vl-btn vl-btn-orange">Submit Feedback</button>
            <button type="button" id="btnResetFeedback" class="vl-btn vl-btn-outline">Clear</button>
          </div>
        </form>
        ${summaryHtml}
      </div>
    `;
  }

  function getFilteredSortedSpots(pattern, filterText, sortKey) {
    if (!pattern || !pattern.spots) return [];
    const q = (filterText || "").trim().toLowerCase().replace(/[(),\s]+/g, "");

    const filtered = pattern.spots.filter((s) => {
      if (!q) return true;
      const compactHKL = `${s.h}${s.k}${s.l}`.toLowerCase();
      const spacedHKL = `${s.h} ${s.k} ${s.l}`.toLowerCase();
      return compactHKL.includes(q) || spacedHKL.includes(q);
    });

    const sorted = filtered.slice();
    switch (sortKey) {
      case "theta":
        sorted.sort((a, b) => a.thetaDeg - b.thetaDeg);
        break;
      case "lambda":
        sorted.sort((a, b) => a.lambda - b.lambda);
        break;
      case "dspacing":
        sorted.sort((a, b) => b.dSpacing - a.dSpacing);
        break;
      case "radius":
        sorted.sort((a, b) => a.rMm - b.rMm);
        break;
      case "intensity":
      default:
        sorted.sort((a, b) => b.intensity - a.intensity);
        break;
    }
    return sorted;
  }

  function renderResultsRowsHTML(spots, params, pattern, activeSpot, interactive = true) {
    if (!spots || spots.length === 0) {
      return `
        <tr>
          <td colspan="8" style="text-align: center; padding: 20px; color: var(--vl-text-muted); font-family: var(--vl-font-sans);">
            No diffraction spots match the current parameters or filter.
          </td>
        </tr>
      `;
    }

    return spots
      .map((s, idx) => {
        const swatchColor = params.colorByWavelength
          ? VLabs.physics.wavelengthToColor(s.lambda, pattern.lambdaMin, pattern.lambdaMax)
          : "#38bdf8";
        const isSelected =
          activeSpot && activeSpot.h === s.h && activeSpot.k === s.k && activeSpot.l === s.l;
        const pct = Math.round(s.intensity * 100);
        const harmTitle = s.harmonicCount > 1 ? ` title="Harmonics: ${s.harmonicsText}"` : "";
        const dataAttrs = interactive ? `data-spot-h="${s.h}" data-spot-k="${s.k}" data-spot-l="${s.l}"` : "";

        return `
          <tr class="${isSelected ? "is-selected" : ""}" ${dataAttrs}${harmTitle}>
            <td>${idx + 1}</td>
            <td>
              <span class="sim-spot-swatch" style="background-color: ${swatchColor};"></span>
              (${s.h} ${s.k} ${s.l})${s.harmonicCount > 1 ? ` <small style="color:#64748b;">&times;${s.harmonicCount}</small>` : ""}
            </td>
            <td>${s.dSpacing.toFixed(3)}</td>
            <td>${s.lambda.toFixed(3)}</td>
            <td>${s.thetaDeg.toFixed(2)}</td>
            <td>${s.xMm.toFixed(2)}</td>
            <td>${s.yMm.toFixed(2)}</td>
            <td>
              <span class="sim-int-wrap">
                <span class="sim-int-bar"><span class="sim-int-fill" style="width:${pct}%"></span></span>
                <span>${pct}%</span>
              </span>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function renderReportModalBody(params, pattern, img3D, imgDetector, quizzes) {
    const structNames = {
      SC: "Simple Cubic (SC)",
      BCC: "Body-Centered Cubic (BCC)",
      FCC: "Face-Centered Cubic (FCC)"
    };
    const sortedSpots = getFilteredSortedSpots(pattern, "", "intensity");
    const rowsHtml = renderResultsRowsHTML(sortedSpots, params, pattern, null, false);

    const calcQuizScore = (qKey, list) => {
      const qState = quizzes && quizzes[qKey];
      if (!qState || !qState.submitted) return "Not submitted";
      let score = 0;
      list.forEach((q, idx) => {
        if (qState.answers[idx] === q.correctIndex) score++;
      });
      return `${score} / ${list.length} (${Math.round((score / list.length) * 100)}%)`;
    };

    return `
      <div class="vl-report-meta-grid">
        <div class="vl-report-meta-item">
          <span>Crystal Structure</span>
          <strong>${structNames[params.structure] || params.structure}</strong>
        </div>
        <div class="vl-report-meta-item">
          <span>Geometry Mode</span>
          <strong>${params.mode === "transmission" ? "Transmission" : "Back-Reflection"}</strong>
        </div>
        <div class="vl-report-meta-item">
          <span>Lattice Constant a</span>
          <strong>${params.a.toFixed(2)} &Aring;</strong>
        </div>
        <div class="vl-report-meta-item">
          <span>Tube Voltage V</span>
          <strong>${params.voltage.toFixed(0)} kV (&lambda;<sub>min</sub> = ${pattern.lambdaMin.toFixed(3)} &Aring;)</strong>
        </div>
        <div class="vl-report-meta-item">
          <span>Detector Distance D</span>
          <strong>${params.distance.toFixed(0)} mm</strong>
        </div>
        <div class="vl-report-meta-item">
          <span>Orientation (&phi;<sub>x</sub>, &phi;<sub>y</sub>, &phi;<sub>z</sub>)</span>
          <strong>(${params.rx}&deg;, ${params.ry}&deg;, ${params.rz}&deg;)</strong>
        </div>
        <div class="vl-report-meta-item">
          <span>Active Diffraction Spots</span>
          <strong>${pattern.spots.length}</strong>
        </div>
        <div class="vl-report-meta-item">
          <span>Quiz Scores (Pre / Post)</span>
          <strong>${calcQuizScore("pretest", PRETEST_QUESTIONS)} | ${calcQuizScore("posttest", POSTTEST_QUESTIONS)}</strong>
        </div>
      </div>

      <div class="vl-report-snapshots">
        <figure class="vl-report-fig">
          <img src="${img3D}" alt="3D Experimental Setup Snapshot" />
          <figcaption>3D Experimental Setup Schematic</figcaption>
        </figure>
        <figure class="vl-report-fig">
          <img src="${imgDetector}" alt="2D Laue Detector Film Snapshot" />
          <figcaption>2D Laue Detector Film Pattern (120 &times; 120 mm)</figcaption>
        </figure>
      </div>

      <h3 class="vl-section-heading" style="margin-top: 4px;">Complete Diffraction Spot Data (${sortedSpots.length} Spots)</h3>
      <div class="sim-results-table-wrap" style="max-height: 360px; border: 1px solid var(--vl-border); border-radius: 6px;">
        <table class="sim-results-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Plane (hkl)</th>
              <th>d (&Aring;)</th>
              <th>&lambda; (&Aring;)</th>
              <th>&theta; (&deg;)</th>
              <th>x (mm)</th>
              <th>y (mm)</th>
              <th>Rel. Intensity</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    `;
  }

  VLabs.content = {
    PRETEST_QUESTIONS,
    POSTTEST_QUESTIONS,
    renderAim,
    renderTheory,
    renderProcedure,
    renderQuizHTML,
    renderSimulationHTML,
    getFilteredSortedSpots,
    renderResultsRowsHTML,
    renderReportModalBody,
    renderReferences,
    renderFeedback
  };
})(window);
