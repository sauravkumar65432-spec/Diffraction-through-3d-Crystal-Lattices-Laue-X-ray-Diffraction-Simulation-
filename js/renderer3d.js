(function (global) {
  "use strict";

  const VLabs = (global.VLabs = global.VLabs || {});

  class Setup3DRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.camYaw = -0.62; // Radians around Y
      this.camPitch = 0.34; // Radians elevation
      this.dragging = false;
      this.lastX = 0;
      this.lastY = 0;
      this.onCameraChange = null;

      this._bindEvents();
    }

    _bindEvents() {
      const startDrag = (x, y) => {
        this.dragging = true;
        this.lastX = x;
        this.lastY = y;
      };

      const moveDrag = (x, y) => {
        if (!this.dragging) return;
        const dx = x - this.lastX;
        const dy = y - this.lastY;
        this.lastX = x;
        this.lastY = y;
        this.camYaw += dx * 0.008;
        this.camPitch = Math.max(-1.15, Math.min(1.15, this.camPitch + dy * 0.008));
        if (this.onCameraChange) this.onCameraChange();
      };

      const endDrag = () => {
        this.dragging = false;
      };

      this.canvas.addEventListener("mousedown", (e) => startDrag(e.clientX, e.clientY));
      window.addEventListener("mousemove", (e) => moveDrag(e.clientX, e.clientY));
      window.addEventListener("mouseup", endDrag);

      this.canvas.addEventListener(
        "touchstart",
        (e) => {
          if (e.touches.length === 1) {
            startDrag(e.touches[0].clientX, e.touches[0].clientY);
          }
        },
        { passive: true }
      );
      window.addEventListener(
        "touchmove",
        (e) => {
          if (this.dragging && e.touches.length === 1) {
            moveDrag(e.touches[0].clientX, e.touches[0].clientY);
          }
        },
        { passive: true }
      );
      window.addEventListener("touchend", endDrag);
    }

    resetCamera() {
      this.camYaw = -0.62;
      this.camPitch = 0.34;
    }

    /**
     * Projects a 3D world point (x, y, z) to 2D canvas coordinates + depth.
     * World convention: +Z is incident beam direction, +Y is up.
     */
    _project(p, width, height) {
      // Orbit around origin: yaw around Y, then pitch around X
      const cy = Math.cos(this.camYaw);
      const sy = Math.sin(this.camYaw);
      const cp = Math.cos(this.camPitch);
      const sp = Math.sin(this.camPitch);

      const x1 = p[0] * cy - p[2] * sy;
      const z1 = p[0] * sy + p[2] * cy;
      const y1 = p[1];

      const y2 = y1 * cp - z1 * sp;
      const z2 = y1 * sp + z1 * cp;
      const x2 = x1;

      const camDist = 11.2;
      const depth = camDist + z2;
      const fov = Math.min(width, height) * 1.18;
      const scale = fov / Math.max(0.8, depth);

      return {
        x: width * 0.5 + x2 * scale,
        y: height * 0.5 - y2 * scale,
        z: z2,
        scale
      };
    }

    _getUnitCellGeometry(structure, halfSize, R) {
      const { rotateVec } = VLabs.physics;
      const corners = [];
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          for (const sz of [-1, 1]) {
            corners.push([sx * halfSize, sy * halfSize, sz * halfSize]);
          }
        }
      }

      const atoms = corners.map((c) => ({
        pos: rotateVec(R, c),
        kind: "corner",
        radius: 0.085
      }));

      if (structure === "BCC") {
        atoms.push({
          pos: rotateVec(R, [0, 0, 0]),
          kind: "center",
          radius: 0.105
        });
      } else if (structure === "FCC") {
        const faces = [
          [halfSize, 0, 0],
          [-halfSize, 0, 0],
          [0, halfSize, 0],
          [0, -halfSize, 0],
          [0, 0, halfSize],
          [0, 0, -halfSize]
        ];
        faces.forEach((f) => {
          atoms.push({
            pos: rotateVec(R, f),
            kind: "face",
            radius: 0.09
          });
        });
      }

      const edgePairs = [
        [0, 1], [0, 2], [0, 4],
        [7, 6], [7, 5], [7, 3],
        [1, 3], [1, 5],
        [2, 3], [2, 6],
        [4, 5], [4, 6]
      ];

      const edges = edgePairs.map(([i, j]) => [
        rotateVec(R, corners[i]),
        rotateVec(R, corners[j])
      ]);

      return { atoms, edges };
    }

    render(params, pattern, activeSpot) {
      const canvas = this.canvas;
      const dpr = global.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(260, Math.round(rect.width));
      const height = Math.max(260, Math.round(rect.height));

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      const ctx = this.ctx;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Subtle laboratory optical bench floor grid
      this._drawBenchGrid(ctx, width, height);

      // Scene coordinates along Z axis
      const zSource = -4.55;
      const zCollimator = -3.45;
      const dNorm = (params.distance - 20) / 80; // 0..1
      const zDetMag = 1.25 + dNorm * 1.85;
      const zDetector = params.mode === "transmission" ? zDetMag : -zDetMag;
      const plateHalf = 1.15;

      const R = pattern.rotationMatrix;
      const cellHalf = 0.36 + ((params.a - 2.5) / 4.0) * 0.22;
      const { atoms, edges } = this._getUnitCellGeometry(params.structure, cellHalf, R);

      // Collect depth-sorted drawables (z descending = farthest drawn first)
      const drawables = [];

      // 1. X-ray Source Box (at zSource)
      this._addBoxDrawables(drawables, 0, 0, zSource, 0.56, 0.56, 0.68, "#334155", "#475569", "X-Ray Source", width, height);

      // 2. Collimator Cylinder / Aperture Plate (at zCollimator)
      this._addBoxDrawables(drawables, 0, 0, zCollimator, 0.34, 0.34, 0.32, "#64748b", "#94a3b8", "Collimator", width, height);

      // 3. Detector Plate (translucent dark film plate with frame)
      const detCorners = [
        [-plateHalf, -plateHalf, zDetector],
        [plateHalf, -plateHalf, zDetector],
        [plateHalf, plateHalf, zDetector],
        [-plateHalf, plateHalf, zDetector]
      ];
      const detProj = detCorners.map((c) => this._project(c, width, height));
      const detDepth = detProj.reduce((acc, p) => acc + p.z, 0) / 4;

      drawables.push({
        z: detDepth,
        draw: () => {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(detProj[0].x, detProj[0].y);
          for (let i = 1; i < 4; i++) ctx.lineTo(detProj[i].x, detProj[i].y);
          ctx.closePath();
          ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = "#2b7bba";
          ctx.stroke();

          // Pinhole / beam stop center on 3D plate
          const cProj = this._project([0, 0, zDetector], width, height);
          ctx.beginPath();
          ctx.arc(cProj.x, cProj.y, 4, 0, Math.PI * 2);
          ctx.fillStyle = params.mode === "back-reflection" ? "#e2e8f0" : "#ff6600";
          ctx.fill();

          // Label detector
          ctx.fillStyle = "#1f4e78";
          ctx.font = "600 11px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(
            params.mode === "transmission" ? `Detector (+${params.distance} mm)` : `Detector (-${params.distance} mm)`,
            detProj[2].x * 0.5 + detProj[3].x * 0.5,
            Math.min(detProj[2].y, detProj[3].y) - 8
          );
          ctx.restore();
        }
      });

      // 4. Incident White X-ray Beam (Source -> Crystal, and transmitted portion if Transmission)
      const beamEndZ = params.mode === "transmission" ? zDetector : 0.85;
      const beamSegments = 10;
      for (let i = 0; i < beamSegments; i++) {
        const z0 = zSource + 0.34 + ((beamEndZ - (zSource + 0.34)) * i) / beamSegments;
        const z1 = zSource + 0.34 + ((beamEndZ - (zSource + 0.34)) * (i + 1)) / beamSegments;
        const p0 = this._project([0, 0, z0], width, height);
        const p1 = this._project([0, 0, z1], width, height);
        drawables.push({
          z: (p0.z + p1.z) * 0.5,
          draw: () => {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.lineWidth = z1 <= 0 ? 3.2 : 1.9;
            ctx.strokeStyle = z1 <= 0 ? "#ff6600" : "rgba(255, 102, 0, 0.55)";
            if (z1 > 0) ctx.setLineDash([4, 3]);
            ctx.stroke();
            ctx.restore();
          }
        });
      }

      // 5. Diffracted X-ray beams & spots on 3D Detector
      const maxRays = 42;
      const spotsForRays = pattern.spots.slice(-maxRays);
      const scaleMmToPlate = plateHalf / pattern.detectorHalfMm;

      spotsForRays.forEach((spot) => {
        const hitX = spot.xMm * scaleMmToPlate;
        const hitY = spot.yMm * scaleMmToPlate;
        const pOrigin = this._project([0, 0, 0], width, height);
        const pHit = this._project([hitX, hitY, zDetector], width, height);
        const isSelected =
          activeSpot &&
          activeSpot.h === spot.h &&
          activeSpot.k === spot.k &&
          activeSpot.l === spot.l;

        const rayColor = isSelected
          ? "#ff6600"
          : params.colorByWavelength
          ? VLabs.physics.wavelengthToColor(spot.lambda, pattern.lambdaMin, pattern.lambdaMax)
          : "#38bdf8";

        drawables.push({
          z: (pOrigin.z + pHit.z) * 0.5,
          draw: () => {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(pOrigin.x, pOrigin.y);
            ctx.lineTo(pHit.x, pHit.y);
            ctx.lineWidth = isSelected ? 2.4 : 0.95;
            ctx.globalAlpha = isSelected ? 0.98 : 0.25 + spot.intensity * 0.35;
            ctx.strokeStyle = rayColor;
            ctx.stroke();

            // Spot dot on 3D film
            ctx.globalAlpha = 0.95;
            ctx.beginPath();
            ctx.arc(pHit.x, pHit.y, isSelected ? 4.5 : 1.8 + spot.intensity * 1.6, 0, Math.PI * 2);
            ctx.fillStyle = rayColor;
            ctx.fill();
            ctx.restore();
          }
        });
      });

      // 6. Unit Cell Wireframe Edges
      edges.forEach(([a, b]) => {
        const pa = this._project(a, width, height);
        const pb = this._project(b, width, height);
        drawables.push({
          z: (pa.z + pb.z) * 0.5,
          draw: () => {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pb.x, pb.y);
            ctx.lineWidth = 1.4;
            ctx.strokeStyle = "rgba(31, 78, 120, 0.58)";
            ctx.stroke();
            ctx.restore();
          }
        });
      });

      // 7. Unit Cell Atoms
      atoms.forEach((atom) => {
        const p = this._project(atom.pos, width, height);
        drawables.push({
          z: p.z,
          draw: () => {
            const rPx = Math.max(3, atom.radius * p.scale);
            let fill = "#2b7bba";
            let highlight = "#bae6fd";
            if (atom.kind === "center") {
              fill = "#ff6600";
              highlight = "#fed7aa";
            } else if (atom.kind === "face") {
              fill = "#0d9488";
              highlight = "#99f6e4";
            }
            const grad = ctx.createRadialGradient(
              p.x - rPx * 0.3,
              p.y - rPx * 0.3,
              rPx * 0.12,
              p.x,
              p.y,
              rPx
            );
            grad.addColorStop(0, highlight);
            grad.addColorStop(1, fill);

            ctx.save();
            ctx.beginPath();
            ctx.arc(p.x, p.y, rPx, 0, Math.PI * 2);
            ctx.fillStyle = grad;
            ctx.fill();
            ctx.lineWidth = 0.8;
            ctx.strokeStyle = "rgba(15, 23, 42, 0.35)";
            ctx.stroke();
            ctx.restore();
          }
        });
      });

      // Painter's algorithm: largest z (farthest from camera) first
      drawables.sort((u, v) => v.z - u.z);
      drawables.forEach((d) => d.draw());

      // Crystal label near origin
      const originP = this._project([0, -cellHalf - 0.35, 0], width, height);
      ctx.fillStyle = "#1f4e78";
      ctx.font = "600 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`Crystal (${params.structure}, a = ${params.a.toFixed(1)} Å)`, originP.x, originP.y);

      ctx.restore();
    }

    _drawBenchGrid(ctx, width, height) {
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 1;
      const yFloor = -1.35;
      for (let x = -4; x <= 4; x += 1) {
        const p0 = this._project([x, yFloor, -5], width, height);
        const p1 = this._project([x, yFloor, 4], width, height);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      for (let z = -5; z <= 4; z += 1) {
        const p0 = this._project([-4, yFloor, z], width, height);
        const p1 = this._project([4, yFloor, z], width, height);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    _addBoxDrawables(drawables, cx, cy, cz, sx, sy, sz, faceColor, edgeColor, label, width, height) {
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const pts = [
        [cx - hx, cy - hy, cz - hz],
        [cx + hx, cy - hy, cz - hz],
        [cx + hx, cy + hy, cz - hz],
        [cx - hx, cy + hy, cz - hz],
        [cx - hx, cy - hy, cz + hz],
        [cx + hx, cy - hy, cz + hz],
        [cx + hx, cy + hy, cz + hz],
        [cx - hx, cy + hy, cz + hz]
      ];
      const faces = [
        [0, 1, 2, 3],
        [4, 5, 6, 7],
        [0, 1, 5, 4],
        [2, 3, 7, 6],
        [1, 2, 6, 5],
        [0, 3, 7, 4]
      ];

      const proj = pts.map((p) => this._project(p, width, height));
      faces.forEach((f) => {
        const avgZ = (proj[f[0]].z + proj[f[1]].z + proj[f[2]].z + proj[f[3]].z) * 0.25;
        drawables.push({
          z: avgZ,
          draw: () => {
            this.ctx.save();
            this.ctx.beginPath();
            this.ctx.moveTo(proj[f[0]].x, proj[f[0]].y);
            for (let i = 1; i < 4; i++) this.ctx.lineTo(proj[f[i]].x, proj[f[i]].y);
            this.ctx.closePath();
            this.ctx.fillStyle = faceColor;
            this.ctx.fill();
            this.ctx.strokeStyle = edgeColor;
            this.ctx.lineWidth = 1;
            this.ctx.stroke();
            this.ctx.restore();
          }
        });
      });

      if (label) {
        const topP = this._project([cx, cy + hy + 0.18, cz], width, height);
        drawables.push({
          z: topP.z - 0.1,
          draw: () => {
            this.ctx.save();
            this.ctx.fillStyle = "#334155";
            this.ctx.font = "600 10.5px Segoe UI, sans-serif";
            this.ctx.textAlign = "center";
            this.ctx.fillText(label, topP.x, topP.y);
            this.ctx.restore();
          }
        });
      }
    }
  }

  VLabs.Setup3DRenderer = Setup3DRenderer;
})(window);
