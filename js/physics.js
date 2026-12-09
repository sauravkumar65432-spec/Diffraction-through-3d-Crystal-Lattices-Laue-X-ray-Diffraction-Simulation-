(function (global) {
  "use strict";

  const VLabs = (global.VLabs = global.VLabs || {});

  const HC_KEV_ANGSTROM = 12.39842; // h*c / e in keV·Å
  const LAMBDA_MAX = 2.5; // Upper continuous spectrum cutoff in Å
  const MAX_HKL = 6;
  const DETECTOR_HALF_MM = 60; // 120 mm x 120 mm film plate
  const BEAM_STOP_RADIUS_MM = 3.2;

  const DEFAULT_PARAMS = {
    structure: "SC",
    mode: "transmission",
    a: 4.0,
    voltage: 35,
    distance: 45,
    rx: 0,
    ry: 0,
    rz: 0,
    showLabels: false,
    colorByWavelength: true
  };

  function gcd(a, b) {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x;
  }

  function gcd3(a, b, c) {
    return gcd(gcd(a, b), c);
  }

  /**
   * Builds 3x3 rotation matrix R = Rz(rz) * Ry(ry) * Rx(rx)
   * Angles in degrees.
   */
  function buildRotationMatrix(rxDeg, ryDeg, rzDeg) {
    const toRad = Math.PI / 180;
    const ax = rxDeg * toRad;
    const ay = ryDeg * toRad;
    const az = rzDeg * toRad;

    const cx = Math.cos(ax), sx = Math.sin(ax);
    const cy = Math.cos(ay), sy = Math.sin(ay);
    const cz = Math.cos(az), sz = Math.sin(az);

    // Rz * Ry * Rx
    return [
      [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx],
      [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx],
      [-sy, cy * sx, cy * cx]
    ];
  }

  function rotateVec(R, v) {
    return [
      R[0][0] * v[0] + R[0][1] * v[1] + R[0][2] * v[2],
      R[1][0] * v[0] + R[1][1] * v[1] + R[1][2] * v[2],
      R[2][0] * v[0] + R[2][1] * v[1] + R[2][2] * v[2]
    ];
  }

  /**
   * Checks cubic Bravais lattice structure-factor selection rules.
   */
  function isReflectionAllowed(structure, h, k, l) {
    if (h === 0 && k === 0 && l === 0) return false;

    if (structure === "SC") {
      return true;
    }
    if (structure === "BCC") {
      return Math.abs(h + k + l) % 2 === 0;
    }
    if (structure === "FCC") {
      const ph = Math.abs(h) % 2;
      const pk = Math.abs(k) % 2;
      const pl = Math.abs(l) % 2;
      return ph === pk && pk === pl;
    }
    return true;
  }

  /**
   * Maps wavelength in [lambdaMin, lambdaMax] to a crisp RGB color string.
   */
  function wavelengthToColor(lambda, lambdaMin, lambdaMax) {
    const span = Math.max(0.05, lambdaMax - lambdaMin);
    const t = Math.max(0, Math.min(1, (lambda - lambdaMin) / span));

    // Smooth spectral ramp: violet -> blue -> cyan -> green -> amber -> red
    const stops = [
      { pos: 0.0, r: 139, g: 92, b: 246 },
      { pos: 0.22, r: 59, g: 130, b: 246 },
      { pos: 0.44, r: 6, g: 182, b: 212 },
      { pos: 0.64, r: 34, g: 197, b: 94 },
      { pos: 0.82, r: 245, g: 158, b: 11 },
      { pos: 1.0, r: 239, g: 68, b: 68 }
    ];

    for (let i = 0; i < stops.length - 1; i++) {
      const s0 = stops[i];
      const s1 = stops[i + 1];
      if (t >= s0.pos && t <= s1.pos) {
        const u = (t - s0.pos) / (s1.pos - s0.pos);
        const r = Math.round(s0.r + (s1.r - s0.r) * u);
        const g = Math.round(s0.g + (s1.g - s0.g) * u);
        const b = Math.round(s0.b + (s1.b - s0.b) * u);
        return `rgb(${r}, ${g}, ${b})`;
      }
    }
    return "rgb(239, 68, 68)";
  }

  /**
   * Computes all valid Laue diffraction spots on the flat detector plate.
   * Incident beam is along s0 = (0, 0, +1).
   * G_hkl = (1/a) * R * (h, k, l)  => |G| = 1 / d_hkl
   * Laue condition: s = s0 + lambda * G, |s| = 1 => lambda = -2 * (G . s0) / |G|^2
   */
  function calculateLauePattern(params) {
    const { structure, mode, a, voltage, distance, rx, ry, rz } = params;
    const lambdaMin = HC_KEV_ANGSTROM / voltage;
    const lambdaMax = LAMBDA_MAX;
    const R = buildRotationMatrix(rx, ry, rz);

    const invA = 1 / a;
    const invA2 = invA * invA;

    // Group harmonics along the same primitive direction so coincident spots merge cleanly
    const rayGroups = new Map();
    let totalAllowedTested = 0;

    for (let h = -MAX_HKL; h <= MAX_HKL; h++) {
      for (let k = -MAX_HKL; k <= MAX_HKL; k++) {
        for (let l = -MAX_HKL; l <= MAX_HKL; l++) {
          if (!isReflectionAllowed(structure, h, k, l)) continue;
          totalAllowedTested++;

          const hkl2 = h * h + k * k + l * l;
          // G_z = (R[2][0]*h + R[2][1]*k + R[2][2]*l) / a
          const gzScaled = R[2][0] * h + R[2][1] * k + R[2][2] * l; // = a * (G . s0)

          // Since s0 = (0,0,1), lambda = -2 * (gzScaled / a) / (hkl2 / a^2) = -2 * a * gzScaled / hkl2
          if (gzScaled >= -1e-7) continue; // Needs G . s0 < 0 for positive wavelength

          const lambda = (-2 * a * gzScaled) / hkl2;
          if (lambda < lambdaMin || lambda > lambdaMax) continue;

          // Compute rotated G components
          const gx = (R[0][0] * h + R[0][1] * k + R[0][2] * l) * invA;
          const gy = (R[1][0] * h + R[1][1] * k + R[1][2] * l) * invA;
          const gz = gzScaled * invA;

          // Diffracted unit ray s = s0 + lambda * G
          const sx = lambda * gx;
          const sy = lambda * gy;
          const sz = 1 + lambda * gz;

          // Mode filtering:
          // Transmission: detector at z = +D (forward scattered, sz > 0)
          // Back-Reflection: detector at z = -D (back scattered, sz < 0)
          if (mode === "transmission" && sz <= 0.08) continue;
          if (mode === "back-reflection" && sz >= -0.08) continue;

          const denom = Math.abs(sz);
          const xDet = distance * (sx / denom);
          const yDet = distance * (sy / denom);

          // Check detector plate boundaries & central beam stop
          if (Math.abs(xDet) > DETECTOR_HALF_MM || Math.abs(yDet) > DETECTOR_HALF_MM) {
            continue;
          }
          const rMm = Math.hypot(xDet, yDet);
          if (rMm < BEAM_STOP_RADIUS_MM) continue;

          // Physical quantities
          const gMag = Math.sqrt(hkl2) * invA;
          const dSpacing = 1 / gMag;
          const cos2Theta = Math.max(-1, Math.min(1, sz));
          const twoThetaRad = Math.acos(cos2Theta);
          const thetaDeg = (twoThetaRad * 180) / (2 * Math.PI);

          // Intensity model:
          // 1) Bremsstrahlung Kramers' curve ~ (lambda/lambdaMin - 1) / lambda^2, with smooth window taper near lambdaMax
          const kramers = Math.max(0, lambda / lambdaMin - 1) / (lambda * lambda);
          const taper = Math.max(0.1, 1 - 0.65 * Math.pow((lambda - lambdaMin) / Math.max(0.1, lambdaMax - lambdaMin), 2));
          // 2) Atomic form-factor roll-off with |G|^2 = 1/d^2
          const formFactor2 = Math.exp(-0.11 * (hkl2 * invA2 * 16));
          // 3) Polarization factor: (1 + cos^2(2theta)) / 2
          const polarization = 0.5 * (1 + cos2Theta * cos2Theta);
          // 4) Lorentz-like wavelength weighting (lambda^2)
          const rawIntensity = kramers * taper * formFactor2 * polarization * (lambda * lambda) * 0.45;

          const gDiv = gcd3(h, k, l);
          const key = `${h / gDiv},${k / gDiv},${l / gDiv}`;

          const entry = {
            h,
            k,
            l,
            dSpacing,
            lambda,
            thetaDeg,
            twoThetaDeg: (twoThetaRad * 180) / Math.PI,
            xMm: xDet,
            yMm: yDet,
            rMm,
            sx,
            sy,
            sz,
            intensity: rawIntensity
          };

          if (!rayGroups.has(key)) {
            rayGroups.set(key, {
              primary: entry,
              totalIntensity: rawIntensity,
              harmonics: [entry]
            });
          } else {
            const grp = rayGroups.get(key);
            grp.totalIntensity += rawIntensity;
            grp.harmonics.push(entry);
            // Prefer lowest |h|+|k|+|l| allowed order as primary label
            const curNorm = Math.abs(grp.primary.h) + Math.abs(grp.primary.k) + Math.abs(grp.primary.l);
            const newNorm = Math.abs(h) + Math.abs(k) + Math.abs(l);
            if (newNorm < curNorm) {
              grp.primary = entry;
            }
          }
        }
      }
    }

    // Normalize intensities across visible spots for crisp visual scaling
    const spots = [];
    let maxInt = 0;
    rayGroups.forEach((grp) => {
      if (grp.totalIntensity > maxInt) maxInt = grp.totalIntensity;
    });
    const normDiv = maxInt > 1e-9 ? maxInt : 1;

    rayGroups.forEach((grp) => {
      const p = grp.primary;
      const normIntensity = Math.max(0.12, Math.min(1, grp.totalIntensity / normDiv));
      spots.push({
        h: p.h,
        k: p.k,
        l: p.l,
        label: `(${p.h} ${p.k} ${p.l})`,
        dSpacing: p.dSpacing,
        lambda: p.lambda,
        thetaDeg: p.thetaDeg,
        twoThetaDeg: p.twoThetaDeg,
        xMm: p.xMm,
        yMm: p.yMm,
        rMm: p.rMm,
        sx: p.sx,
        sy: p.sy,
        sz: p.sz,
        intensity: normIntensity,
        harmonicCount: grp.harmonics.length,
        harmonicsText: grp.harmonics
          .slice()
          .sort((u, v) => Math.abs(u.h) + Math.abs(u.k) + Math.abs(u.l) - (Math.abs(v.h) + Math.abs(v.k) + Math.abs(v.l)))
          .map((item) => `(${item.h}${item.k}${item.l})`)
          .join(", ")
      });
    });

    // Sort brighter spots last so they render on top
    spots.sort((u, v) => u.intensity - v.intensity);

    return {
      lambdaMin,
      lambdaMax,
      rotationMatrix: R,
      detectorHalfMm: DETECTOR_HALF_MM,
      beamStopRadiusMm: BEAM_STOP_RADIUS_MM,
      totalAllowedTested,
      spots
    };
  }

  function exportSpotsToCSV(pattern, params) {
    const header = [
      "Structure",
      "Mode",
      "Lattice_a_Angstrom",
      "Voltage_kV",
      "Detector_D_mm",
      "h",
      "k",
      "l",
      "d_spacing_Angstrom",
      "Wavelength_Angstrom",
      "Bragg_Theta_deg",
      "Detector_x_mm",
      "Detector_y_mm",
      "Relative_Intensity"
    ].join(",");

    const rows = pattern.spots.map((s) =>
      [
        params.structure,
        params.mode,
        params.a.toFixed(2),
        params.voltage.toFixed(1),
        params.distance.toFixed(1),
        s.h,
        s.k,
        s.l,
        s.dSpacing.toFixed(4),
        s.lambda.toFixed(4),
        s.thetaDeg.toFixed(2),
        s.xMm.toFixed(3),
        s.yMm.toFixed(3),
        s.intensity.toFixed(3)
      ].join(",")
    );

    return [header, ...rows].join("\n");
  }

  VLabs.physics = {
    DEFAULT_PARAMS,
    LAMBDA_MAX,
    DETECTOR_HALF_MM,
    BEAM_STOP_RADIUS_MM,
    buildRotationMatrix,
    rotateVec,
    wavelengthToColor,
    calculateLauePattern,
    exportSpotsToCSV
  };
})(window);
