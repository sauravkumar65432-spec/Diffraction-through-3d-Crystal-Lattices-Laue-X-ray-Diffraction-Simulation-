(function (global) {
  "use strict";

  const VLabs = (global.VLabs = global.VLabs || {});

  const VALID_TABS = [
    "aim",
    "theory",
    "pretest",
    "procedure",
    "simulation",
    "posttest",
    "references",
    "feedback"
  ];

  const state = {
    activeTab: "aim",
    simParams: { ...VLabs.physics.DEFAULT_PARAMS },
    currentPattern: null,
    hoveredSpot: null,
    lockedSpot: null,
    resultsFilter: "",
    resultsSort: "intensity",
    quizzes: {
      pretest: { answers: {}, submitted: false },
      posttest: { answers: {}, submitted: false }
    },
    feedback: {
      name: "",
      email: "",
      institution: "",
      accuracyRating: 5,
      uiRating: 5,
      comments: "",
      submittedData: null
    }
  };

  let renderer3D = null;
  let detectorRenderer = null;
  let rafPending = false;
  let tableRefreshTimer = null;
  let toastTimer = null;

  function showToast(message) {
    const toast = document.getElementById("vlToast");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3400);
  }

  function setSidebarCollapsed(collapsed) {
    const workspace = document.querySelector(".vl-workspace");
    const toggleBtn = document.getElementById("sidebarToggle");
    if (!workspace || !toggleBtn) return;
    workspace.classList.toggle("sidebar-collapsed", collapsed);
    toggleBtn.setAttribute("aria-expanded", String(!collapsed));
  }

  function switchTab(tabId) {
    if (!VALID_TABS.includes(tabId)) tabId = "aim";
    state.activeTab = tabId;

    // Update sidebar active state
    document.querySelectorAll(".vl-nav-item").forEach((btn) => {
      const isMatch = btn.dataset.tab === tabId;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
    });

    if (global.location.hash !== `#${tabId}`) {
      history.replaceState(null, "", `#${tabId}`);
    }

    // Auto-close drawer on mobile viewports
    if (global.innerWidth <= 820) {
      setSidebarCollapsed(true);
    }

    renderActiveTab();
  }

  function renderActiveTab() {
    const container = document.getElementById("tabContent");
    if (!container) return;

    renderer3D = null;
    detectorRenderer = null;

    switch (state.activeTab) {
      case "aim":
        container.innerHTML = VLabs.content.renderAim();
        bindJumpButtons(container);
        break;
      case "theory":
        container.innerHTML = VLabs.content.renderTheory();
        break;
      case "pretest":
        container.innerHTML = VLabs.content.renderQuizHTML(
          "pretest",
          "Pretest Assessment",
          "Evaluate your foundational understanding of X-ray diffraction and the Laue technique before running the simulation.",
          VLabs.content.PRETEST_QUESTIONS,
          state.quizzes.pretest
        );
        bindQuizEvents("pretest", VLabs.content.PRETEST_QUESTIONS);
        break;
      case "procedure":
        container.innerHTML = VLabs.content.renderProcedure();
        bindJumpButtons(container);
        break;
      case "simulation":
        container.innerHTML = VLabs.content.renderSimulationHTML(state.simParams);
        initSimulationTab();
        break;
      case "posttest":
        container.innerHTML = VLabs.content.renderQuizHTML(
          "posttest",
          "Posttest Assessment",
          "Test your conceptual and quantitative understanding after completing the Laue diffraction simulation.",
          VLabs.content.POSTTEST_QUESTIONS,
          state.quizzes.posttest
        );
        bindQuizEvents("posttest", VLabs.content.POSTTEST_QUESTIONS);
        break;
      case "references":
        container.innerHTML = VLabs.content.renderReferences();
        break;
      case "feedback":
        container.innerHTML = VLabs.content.renderFeedback(state.feedback);
        bindFeedbackEvents();
        break;
    }
  }

  function bindJumpButtons(scope) {
    scope.querySelectorAll("[data-jump-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.jumpTab);
        global.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }

  function bindQuizEvents(quizKey, questions) {
    const container = document.getElementById("tabContent");
    container.querySelectorAll(`input[data-quiz="${quizKey}"]`).forEach((radio) => {
      radio.addEventListener("change", (e) => {
        const qIdx = Number(e.target.dataset.qidx);
        state.quizzes[quizKey].answers[qIdx] = Number(e.target.value);
      });
    });

    const submitBtn = container.querySelector(`[data-submit-quiz="${quizKey}"]`);
    if (submitBtn) {
      submitBtn.addEventListener("click", () => {
        const answeredCount = Object.keys(state.quizzes[quizKey].answers).length;
        if (answeredCount < questions.length) {
          showToast(`Please answer all ${questions.length} questions before submitting (${answeredCount}/${questions.length} answered).`);
          return;
        }
        state.quizzes[quizKey].submitted = true;
        renderActiveTab();
      });
    }

    const resetBtn = container.querySelector(`[data-reset-quiz="${quizKey}"]`);
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        state.quizzes[quizKey] = { answers: {}, submitted: false };
        renderActiveTab();
      });
    }
  }

  function updateSpotInspector() {
    const spot = state.hoveredSpot || state.lockedSpot;
    const statusEl = document.getElementById("inspStatus");
    const hklEl = document.getElementById("inspHKL");
    const dEl = document.getElementById("inspD");
    const lEl = document.getElementById("inspLambda");
    const tEl = document.getElementById("inspTheta");
    const cEl = document.getElementById("inspCoords");
    if (!hklEl) return;

    if (!spot) {
      statusEl.textContent = "Hover or click a spot on the 2D detector film";
      hklEl.textContent = "—";
      dEl.textContent = "—";
      lEl.textContent = "—";
      tEl.textContent = "—";
      cEl.textContent = "—";
      return;
    }

    const harmonicNote = spot.harmonicCount > 1 ? ` [${spot.harmonicsText}]` : "";
    statusEl.textContent = state.lockedSpot && !state.hoveredSpot ? "Pinned spot (click empty film to clear)" : "Live spot readout";
    hklEl.textContent = `(${spot.h} ${spot.k} ${spot.l})${harmonicNote}`;
    dEl.textContent = spot.dSpacing.toFixed(3);
    lEl.textContent = spot.lambda.toFixed(3);
    tEl.textContent = spot.thetaDeg.toFixed(2);
    cEl.textContent = `(${spot.xMm.toFixed(1)}, ${spot.yMm.toFixed(1)})`;
  }

  function renderSimulationFrame() {
    rafPending = false;
    if (state.activeTab !== "simulation" || !renderer3D || !detectorRenderer) return;

    const pattern = VLabs.physics.calculateLauePattern(state.simParams);
    state.currentPattern = pattern;

    // Keep lockedSpot synced with current pattern if the same (hkl) still exists
    if (state.lockedSpot) {
      const match = pattern.spots.find(
        (s) => s.h === state.lockedSpot.h && s.k === state.lockedSpot.k && s.l === state.lockedSpot.l
      );
      state.lockedSpot = match || null;
    }

    // Telemetry bar updates
    const telMin = document.getElementById("telLambdaMin");
    const telMax = document.getElementById("telLambdaMax");
    const telCount = document.getElementById("telSpotCount");
    const telMode = document.getElementById("telMode");
    const specBar = document.getElementById("spectrumBar");
    const specMin = document.getElementById("specMinLabel");
    const specMax = document.getElementById("specMaxLabel");

    if (telMin) telMin.textContent = pattern.lambdaMin.toFixed(3);
    if (telMax) telMax.textContent = pattern.lambdaMax.toFixed(2);
    if (telCount) telCount.textContent = String(pattern.spots.length);
    if (telMode) telMode.textContent = state.simParams.mode === "transmission" ? "Transmission" : "Back-Reflection";

    if (specBar) {
      specBar.classList.toggle("visible", state.simParams.colorByWavelength);
      if (specMin) specMin.textContent = `${pattern.lambdaMin.toFixed(2)} Å`;
      if (specMax) specMax.textContent = `${pattern.lambdaMax.toFixed(2)} Å`;
    }

    const activeSpot = state.hoveredSpot || state.lockedSpot;
    renderer3D.render(state.simParams, pattern, activeSpot);
    detectorRenderer.render(state.simParams, pattern, state.hoveredSpot, state.lockedSpot);
    updateSpotInspector();
    scheduleResultsTableUpdate();
  }

  function renderResultsTableNow() {
    const tbody = document.getElementById("resultsTableBody");
    const badge = document.getElementById("resultsCountBadge");
    if (!tbody || !state.currentPattern) return;

    const filteredSpots = VLabs.content.getFilteredSortedSpots(
      state.currentPattern,
      state.resultsFilter,
      state.resultsSort
    );
    const total = state.currentPattern.spots.length;
    if (badge) {
      badge.textContent =
        filteredSpots.length === total
          ? `${total} spots`
          : `${filteredSpots.length} / ${total} spots`;
    }

    const activeSpot = state.hoveredSpot || state.lockedSpot;
    tbody.innerHTML = VLabs.content.renderResultsRowsHTML(
      filteredSpots,
      state.simParams,
      state.currentPattern,
      activeSpot,
      true
    );
  }

  function scheduleResultsTableUpdate(immediate = false) {
    if (immediate) {
      if (tableRefreshTimer) {
        clearTimeout(tableRefreshTimer);
        tableRefreshTimer = null;
      }
      renderResultsTableNow();
      return;
    }
    if (tableRefreshTimer) clearTimeout(tableRefreshTimer);
    tableRefreshTimer = setTimeout(() => {
      tableRefreshTimer = null;
      renderResultsTableNow();
    }, 90);
  }

  function exportCurrentCSV() {
    if (!state.currentPattern || state.currentPattern.spots.length === 0) {
      showToast("No active diffraction spots to export.");
      return;
    }
    const csv = VLabs.physics.exportSpotsToCSV(state.currentPattern, state.simParams);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laue_spots_${state.simParams.structure}_${state.simParams.mode}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported ${state.currentPattern.spots.length} diffraction spots to CSV.`);
  }

  function openReportModal() {
    const modal = document.getElementById("reportModal");
    const body = document.getElementById("reportModalBody");
    const canvas3D = document.getElementById("canvas3D");
    const canvasDetector = document.getElementById("canvasDetector");
    if (!modal || !body || !state.currentPattern || !canvas3D || !canvasDetector) return;

    const img3D = canvas3D.toDataURL("image/png");
    const imgDetector = canvasDetector.toDataURL("image/png");
    body.innerHTML = VLabs.content.renderReportModalBody(
      state.simParams,
      state.currentPattern,
      img3D,
      imgDetector,
      state.quizzes
    );
    modal.hidden = false;
    document.body.classList.add("has-report-modal");
  }

  function closeReportModal() {
    const modal = document.getElementById("reportModal");
    if (!modal) return;
    modal.hidden = true;
    document.body.classList.remove("has-report-modal");
  }

  function scheduleSimRender() {
    if (rafPending) return;
    rafPending = true;
    global.requestAnimationFrame(renderSimulationFrame);
  }

  function syncControlsFromParams() {
    const p = state.simParams;
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val;
    };
    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    setVal("ctrlStructure", p.structure);
    setVal("ctrlA", p.a);
    setVal("ctrlVoltage", p.voltage);
    setVal("ctrlDistance", p.distance);
    setVal("ctrlRx", p.rx);
    setVal("ctrlRy", p.ry);
    setVal("ctrlRz", p.rz);

    const lblCheck = document.getElementById("ctrlLabels");
    const colCheck = document.getElementById("ctrlColor");
    if (lblCheck) lblCheck.checked = p.showLabels;
    if (colCheck) colCheck.checked = p.colorByWavelength;

    setText("valA", `${p.a.toFixed(2)} Å`);
    setText("valVoltage", `${p.voltage.toFixed(0)} kV`);
    setText("valDistance", `${p.distance.toFixed(0)} mm`);
    setText("valRx", `${p.rx}°`);
    setText("valRy", `${p.ry}°`);
    setText("valRz", `${p.rz}°`);

    document.querySelectorAll(".sim-mode-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === p.mode);
    });
  }

  function initSimulationTab() {
    const canvas3D = document.getElementById("canvas3D");
    const canvasDetector = document.getElementById("canvasDetector");
    if (!canvas3D || !canvasDetector) return;

    renderer3D = new VLabs.Setup3DRenderer(canvas3D);
    detectorRenderer = new VLabs.DetectorRenderer(canvasDetector);

    renderer3D.onCameraChange = scheduleSimRender;

    // Bind controls
    const ctrlStructure = document.getElementById("ctrlStructure");
    ctrlStructure.addEventListener("change", (e) => {
      state.simParams.structure = e.target.value;
      state.hoveredSpot = null;
      state.lockedSpot = null;
      scheduleSimRender();
    });

    document.querySelectorAll(".sim-mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.simParams.mode = btn.dataset.mode;
        state.hoveredSpot = null;
        state.lockedSpot = null;
        syncControlsFromParams();
        scheduleSimRender();
      });
    });

    const bindSlider = (id, key, labelId, formatFn) => {
      const el = document.getElementById(id);
      el.addEventListener("input", (e) => {
        const val = parseFloat(e.target.value);
        state.simParams[key] = val;
        document.getElementById(labelId).textContent = formatFn(val);
        scheduleSimRender();
      });
    };

    bindSlider("ctrlA", "a", "valA", (v) => `${v.toFixed(2)} Å`);
    bindSlider("ctrlVoltage", "voltage", "valVoltage", (v) => `${v.toFixed(0)} kV`);
    bindSlider("ctrlDistance", "distance", "valDistance", (v) => `${v.toFixed(0)} mm`);
    bindSlider("ctrlRx", "rx", "valRx", (v) => `${v.toFixed(0)}°`);
    bindSlider("ctrlRy", "ry", "valRy", (v) => `${v.toFixed(0)}°`);
    bindSlider("ctrlRz", "rz", "valRz", (v) => `${v.toFixed(0)}°`);

    document.querySelectorAll("[data-orient]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [rx, ry, rz] = btn.dataset.orient.split(",").map(Number);
        state.simParams.rx = Math.round(rx);
        state.simParams.ry = Math.round(ry);
        state.simParams.rz = Math.round(rz);
        syncControlsFromParams();
        scheduleSimRender();
      });
    });

    document.getElementById("ctrlLabels").addEventListener("change", (e) => {
      state.simParams.showLabels = e.target.checked;
      scheduleSimRender();
    });

    document.getElementById("ctrlColor").addEventListener("change", (e) => {
      state.simParams.colorByWavelength = e.target.checked;
      scheduleSimRender();
    });

    document.getElementById("btnResetCam").addEventListener("click", () => {
      renderer3D.resetCamera();
      scheduleSimRender();
    });

    document.getElementById("btnResetSim").addEventListener("click", () => {
      state.simParams = { ...VLabs.physics.DEFAULT_PARAMS };
      state.hoveredSpot = null;
      state.lockedSpot = null;
      state.resultsFilter = "";
      state.resultsSort = "intensity";
      const filterInput = document.getElementById("resultsFilter");
      const sortSelect = document.getElementById("resultsSort");
      if (filterInput) filterInput.value = "";
      if (sortSelect) sortSelect.value = "intensity";
      renderer3D.resetCamera();
      syncControlsFromParams();
      scheduleSimRender();
      showToast("Simulation parameters restored to defaults.");
    });

    document.getElementById("btnExportCSV").addEventListener("click", exportCurrentCSV);
    document.getElementById("btnViewReport").addEventListener("click", openReportModal);

    // Diffraction Results Table filter, sort & row click selection
    const filterInput = document.getElementById("resultsFilter");
    const sortSelect = document.getElementById("resultsSort");
    const resultsBody = document.getElementById("resultsTableBody");

    if (filterInput) {
      filterInput.value = state.resultsFilter;
      filterInput.addEventListener("input", (e) => {
        state.resultsFilter = e.target.value;
        scheduleResultsTableUpdate(true);
      });
    }

    if (sortSelect) {
      sortSelect.value = state.resultsSort;
      sortSelect.addEventListener("change", (e) => {
        state.resultsSort = e.target.value;
        scheduleResultsTableUpdate(true);
      });
    }

    if (resultsBody) {
      resultsBody.addEventListener("click", (e) => {
        const row = e.target.closest("tr[data-spot-h]");
        if (!row || !state.currentPattern) return;
        const h = Number(row.dataset.spotH);
        const k = Number(row.dataset.spotK);
        const l = Number(row.dataset.spotL);
        const match = state.currentPattern.spots.find(
          (s) => s.h === h && s.k === k && s.l === l
        );
        if (match) {
          state.lockedSpot = match;
          scheduleSimRender();
        }
      });
    }

    // Interactive Spot Inspector events on 2D detector canvas
    canvasDetector.addEventListener("mousemove", (e) => {
      const hit = detectorRenderer.findSpotAtClientPos(e.clientX, e.clientY);
      const changed =
        (hit === null && state.hoveredSpot !== null) ||
        (hit !== null &&
          (!state.hoveredSpot ||
            hit.h !== state.hoveredSpot.h ||
            hit.k !== state.hoveredSpot.k ||
            hit.l !== state.hoveredSpot.l));

      canvasDetector.style.cursor = hit ? "pointer" : "crosshair";
      if (changed) {
        state.hoveredSpot = hit;
        scheduleSimRender();
      }
    });

    canvasDetector.addEventListener("mouseleave", () => {
      if (state.hoveredSpot) {
        state.hoveredSpot = null;
        scheduleSimRender();
      }
    });

    canvasDetector.addEventListener("click", (e) => {
      const hit = detectorRenderer.findSpotAtClientPos(e.clientX, e.clientY);
      state.lockedSpot = hit;
      scheduleSimRender();
    });

    // Initial render
    scheduleSimRender();
  }

  function bindFeedbackEvents() {
    const form = document.getElementById("feedbackForm");
    if (!form) return;

    const fb = state.feedback;
    const syncField = (id, key) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", (e) => {
          fb[key] = e.target.value;
        });
      }
    };
    syncField("fbName", "name");
    syncField("fbEmail", "email");
    syncField("fbInstitution", "institution");
    syncField("fbComments", "comments");

    document.querySelectorAll("[data-star-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const grp = btn.dataset.starGroup;
        const val = Number(btn.dataset.starVal);
        fb[grp] = val;
        document.querySelectorAll(`[data-star-group="${grp}"]`).forEach((b) => {
          b.classList.toggle("filled", Number(b.dataset.starVal) <= val);
        });
      });
    });

    document.getElementById("btnResetFeedback").addEventListener("click", () => {
      state.feedback = {
        name: "",
        email: "",
        institution: "",
        accuracyRating: 5,
        uiRating: 5,
        comments: "",
        submittedData: null
      };
      renderActiveTab();
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = fb.name.trim();
      const email = fb.email.trim();
      if (!name || !email || !email.includes("@")) {
        showToast("Please enter a valid name and email address.");
        return;
      }

      fb.submittedData = {
        name,
        email,
        institution: fb.institution.trim(),
        accuracyRating: fb.accuracyRating,
        uiRating: fb.uiRating,
        comments: fb.comments.trim()
      };
      renderActiveTab();
      showToast("Feedback submitted successfully. Thank you!");
    });
  }

  function initApp() {
    // Sidebar nav buttons
    document.querySelectorAll(".vl-nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab);
      });
    });

    // Breadcrumb / Brand links
    document.querySelectorAll("[data-nav]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        switchTab(link.dataset.nav);
      });
    });
    const homeLink = document.getElementById("brandHomeLink");
    if (homeLink) {
      homeLink.addEventListener("click", (e) => {
        e.preventDefault();
        switchTab("aim");
      });
    }

    // Hamburger sidebar toggle
    const toggleBtn = document.getElementById("sidebarToggle");
    const backdrop = document.getElementById("sidebarBackdrop");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        const workspace = document.querySelector(".vl-workspace");
        setSidebarCollapsed(!workspace.classList.contains("sidebar-collapsed"));
      });
    }
    if (backdrop) {
      backdrop.addEventListener("click", () => setSidebarCollapsed(true));
    }

    // Start collapsed on narrow mobile screens, expanded on desktop
    if (global.innerWidth <= 820) {
      setSidebarCollapsed(true);
    }

    // Redraw simulation canvases smoothly on resize
    global.addEventListener("resize", () => {
      if (state.activeTab === "simulation") {
        scheduleSimRender();
      }
    });

    // Report Modal bindings
    const reportModal = document.getElementById("reportModal");
    const btnReportClose = document.getElementById("btnReportClose");
    const btnReportPrint = document.getElementById("btnReportPrint");
    const btnReportExportCSV = document.getElementById("btnReportExportCSV");

    if (btnReportClose) btnReportClose.addEventListener("click", closeReportModal);
    if (btnReportExportCSV) btnReportExportCSV.addEventListener("click", exportCurrentCSV);
    if (btnReportPrint) btnReportPrint.addEventListener("click", () => global.print());
    if (reportModal) {
      reportModal.addEventListener("click", (e) => {
        if (e.target === reportModal) closeReportModal();
      });
    }
    global.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && reportModal && !reportModal.hidden) {
        closeReportModal();
      }
    });

    // Respect URL hash on initial load (e.g. #simulation)
    const initialHash = global.location.hash.replace("#", "").toLowerCase();
    switchTab(VALID_TABS.includes(initialHash) ? initialHash : "aim");
  }

  document.addEventListener("DOMContentLoaded", initApp);
})(window);
