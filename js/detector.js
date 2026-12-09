(function (global) {
  "use strict";

  const VLabs = (global.VLabs = global.VLabs || {});

  class DetectorRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.screenSpots = [];
      this.lastWidth = 400;
      this.lastHeight = 400;
    }

    _mmToPx(xMm, yMm, width, height, halfMm) {
      const pad = 22;
      const usable = Math.min(width, height) - pad * 2;
      const scale = usable / (halfMm * 2);
      const cx = width * 0.5;
      const cy = height * 0.5;
      return {
        x: cx + xMm * scale,
        y: cy - yMm * scale,
        scale
      };
    }

    findSpotAtClientPos(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;

      let best = null;
      let bestDist2 = 16 * 16; // 16px hit radius

      for (let i = 0; i < this.screenSpots.length; i++) {
        const item = this.screenSpots[i];
        const dx = px - item.px;
        const dy = py - item.py;
        const d2 = dx * dx + dy * dy;
        if (d2 <= bestDist2) {
          bestDist2 = d2;
          best = item.spot;
        }
      }
      return best;
    }

    render(params, pattern, activeSpot, lockedSpot) {
      const canvas = this.canvas;
      const dpr = global.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(260, Math.round(rect.width));
      const height = Math.max(260, Math.round(rect.height));

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      this.lastWidth = width;
      this.lastHeight = height;

      const ctx = this.ctx;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const halfMm = pattern.detectorHalfMm;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const pad = 22;
      const usable = Math.min(width, height) - pad * 2;
      const scale = usable / (halfMm * 2);

      // 1. Dark photographic plate background
      const bgGrad = ctx.createRadialGradient(cx, cy, usable * 0.05, cx, cy, usable * 0.72);
      bgGrad.addColorStop(0, "#111926");
      bgGrad.addColorStop(0.75, "#0a0f18");
      bgGrad.addColorStop(1, "#06080d");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Plate border box (-60 mm to +60 mm)
      const plateLeft = cx - halfMm * scale;
      const plateTop = cy - halfMm * scale;
      const plateSize = halfMm * 2 * scale;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 1;
      ctx.strokeRect(plateLeft, plateTop, plateSize, plateSize);

      // 2. Concentric millimeter rings & crosshairs
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.13)";
      ctx.lineWidth = 1;
      [15, 30, 45, 60].forEach((rMm) => {
        ctx.beginPath();
        ctx.arc(cx, cy, rMm * scale, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
        ctx.font = "10px Consolas, monospace";
        ctx.textAlign = "left";
        ctx.fillText(`${rMm}mm`, cx + rMm * scale * 0.707 + 3, cy - rMm * scale * 0.707 - 2);
      });

      // X and Y axes
      ctx.beginPath();
      ctx.moveTo(plateLeft, cy);
      ctx.lineTo(plateLeft + plateSize, cy);
      ctx.moveTo(cx, plateTop);
      ctx.lineTo(cx, plateTop + plateSize);
      ctx.stroke();
      ctx.restore();

      // 3. Render Laue diffraction spots
      this.screenSpots = [];
      const placedLabels = [];

      pattern.spots.forEach((spot) => {
        const pos = this._mmToPx(spot.xMm, spot.yMm, width, height, halfMm);
        this.screenSpots.push({ px: pos.x, py: pos.y, spot });

        const baseColor = params.colorByWavelength
          ? VLabs.physics.wavelengthToColor(spot.lambda, pattern.lambdaMin, pattern.lambdaMax)
          : "#7dd3fc";

        const coreR = 2.0 + spot.intensity * 3.2;
        const glowR = coreR * 3.1;

        // Soft phosphor glow
        const glow = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, glowR);
        glow.addColorStop(0, "#ffffff");
        glow.addColorStop(0.28, baseColor);
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");

        ctx.save();
        ctx.globalAlpha = 0.45 + spot.intensity * 0.55;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, glowR, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();

        // Crisp spot center
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, coreR * 0.68, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.restore();

        // Optional Miller indices (hkl)
        if (params.showLabels) {
          const lx = pos.x + coreR + 5;
          const ly = pos.y + 3;
          // Simple overlap check so dense patterns remain readable
          const collides = placedLabels.some(
            (b) => Math.abs(b.x - lx) < 42 && Math.abs(b.y - ly) < 12
          );
          if (!collides) {
            placedLabels.push({ x: lx, y: ly });
            ctx.save();
            ctx.font = "600 10px Consolas, monospace";
            ctx.fillStyle = "rgba(226, 232, 240, 0.88)";
            ctx.textAlign = "left";
            ctx.fillText(`(${spot.h}${spot.k}${spot.l})`, lx, ly);
            ctx.restore();
          }
        }
      });

      // 4. Central Beam Stop / Collimator Pinhole
      const stopR = Math.max(5, pattern.beamStopRadiusMm * scale);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, stopR, 0, Math.PI * 2);
      if (params.mode === "transmission") {
        ctx.fillStyle = "#030508";
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = "#475569";
        ctx.stroke();
      } else {
        ctx.fillStyle = "#1e293b";
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = "#94a3b8";
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(148, 163, 184, 0.7)";
      ctx.font = "9px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(params.mode === "transmission" ? "Beam Stop" : "Pinhole", cx, cy + stopR + 11);
      ctx.restore();

      // 5. Highlight active/locked spot reticle
      const highlightSpot = activeSpot || lockedSpot;
      if (highlightSpot) {
        const hp = this._mmToPx(highlightSpot.xMm, highlightSpot.yMm, width, height, halfMm);
        ctx.save();
        ctx.strokeStyle = "#ff6600";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, 11, 0, Math.PI * 2);
        ctx.stroke();

        // Crosshair ticks
        ctx.beginPath();
        ctx.moveTo(hp.x - 16, hp.y);
        ctx.lineTo(hp.x - 11, hp.y);
        ctx.moveTo(hp.x + 11, hp.y);
        ctx.lineTo(hp.x + 16, hp.y);
        ctx.moveTo(hp.x, hp.y - 16);
        ctx.lineTo(hp.x, hp.y - 11);
        ctx.moveTo(hp.x, hp.y + 11);
        ctx.lineTo(hp.x, hp.y + 16);
        ctx.stroke();

        // Always show label for inspected spot
        ctx.fillStyle = "#ffedd5";
        ctx.font = "700 11px Consolas, monospace";
        ctx.textAlign = hp.x > width - 85 ? "right" : "left";
        const tx = hp.x > width - 85 ? hp.x - 15 : hp.x + 15;
        ctx.fillText(`(${highlightSpot.h} ${highlightSpot.k} ${highlightSpot.l})`, tx, hp.y - 10);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  VLabs.DetectorRenderer = DetectorRenderer;
})(window);
