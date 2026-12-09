import { ENTITY_CONFIG } from "./config/entities.js";
import { store } from "./state/store.js";
import { renderSidebar } from "./components/sidebar.js";
import { renderMetrics } from "./components/metrics.js";
import { renderTableView } from "./components/tableView.js";
import { renderOfertaView } from "./components/ofertaView.js";
import { renderEditorPanel } from "./components/editorPanel.js";
import { showToast } from "./components/toast.js";
import { escapeHtml } from "./utils/formatters.js";
import { icons } from "./utils/icons.js";

const elements = {
  mobileTopbar: document.querySelector(".mobile-topbar"),
  appShell: document.getElementById("app-shell"),
  mainWorkspace: document.getElementById("main-workspace"),
  sidebar: document.getElementById("sidebar"),
  sidebarBackdrop: document.getElementById("sidebar-backdrop"),
  editorModalBackdrop: document.getElementById("editor-modal-backdrop"),
  editorPanel: document.getElementById("editor-panel"),
  entityTitle: document.getElementById("entity-title"),
  entityDescription: document.getElementById("entity-description"),
  searchInput: document.getElementById("search-input"),
  clearSearch: document.getElementById("btn-clear-search"),
  filterChips: document.getElementById("filter-chips"),
  mobileSortWrap: document.getElementById("mobile-sort-wrap"),
  mobileSortSelect: document.getElementById("mobile-sort-select"),
  btnRailFab: document.getElementById("btn-rail-fab"),
  btnMobileFab: document.getElementById("btn-mobile-fab"),
  btnRailToggle: document.getElementById("btn-rail-toggle"),
  btnRefreshAll: document.getElementById("btn-refresh-all"),
  btnTest404: document.getElementById("btn-test-404"),
  httpAlertRegion: document.getElementById("http-alert-region"),
  btnMenuOpen: document.getElementById("btn-menu-open"),
  btnMenuClose: document.getElementById("btn-menu-close"),
  btnThemeToggle: document.getElementById("btn-theme-toggle"),
  btnThemeMobile: document.getElementById("btn-theme-mobile"),
  paletteDropdown: document.getElementById("palette-dropdown"),
  btnPaletteMenu: document.getElementById("btn-palette-menu"),
  paletteMenu: document.getElementById("palette-menu"),
  paletteActiveDot: document.getElementById("palette-active-dot"),
  paletteActiveLabel: document.getElementById("palette-active-label"),
  deleteDialogBackdrop: document.getElementById("delete-dialog-backdrop"),
  deleteDialog: document.getElementById("delete-dialog"),
  deleteDialogDesc: document.getElementById("delete-dialog-desc"),
  deleteDialogDeps: document.getElementById("delete-dialog-deps"),
  btnDialogCancel: document.getElementById("btn-dialog-cancel"),
  btnDialogConfirm: document.getElementById("btn-dialog-confirm"),
};

let pendingDeleteTargetId = null;
let lastFocusedBeforeSidebar = null;
let lastFocusedBeforeModal = null;
let lastFocusedBeforeDelete = null;

const FOCUSABLE_SELECTOR = [
  'a[href]:not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

function getFocusableElements(container) {
  if (!container) return [];
  return [...container.querySelectorAll(FOCUSABLE_SELECTOR)].filter((el) => {
    if (el.closest("[hidden]")) return false;
    const style = getComputedStyle(el);
    return style.display !== "none" && style.visibility !== "hidden";
  });
}

function getActiveModalContainer() {
  if (elements.deleteDialogBackdrop && !elements.deleteDialogBackdrop.hidden) {
    return elements.deleteDialog;
  }
  if (elements.editorModalBackdrop && !elements.editorModalBackdrop.hidden) {
    return elements.editorPanel;
  }
  if (isCompactViewport() && elements.sidebar?.classList.contains("is-open")) {
    return elements.sidebar;
  }
  return null;
}

function syncBackgroundInert() {
  const modalOpen =
    (elements.deleteDialogBackdrop && !elements.deleteDialogBackdrop.hidden) ||
    (elements.editorModalBackdrop && !elements.editorModalBackdrop.hidden);
  const mobileDrawerOpen = isCompactViewport() && elements.sidebar?.classList.contains("is-open");

  if (elements.appShell) elements.appShell.inert = Boolean(modalOpen);
  if (elements.mobileTopbar) elements.mobileTopbar.inert = Boolean(modalOpen || mobileDrawerOpen);
  if (elements.btnMobileFab) elements.btnMobileFab.inert = Boolean(modalOpen || mobileDrawerOpen);
  if (elements.mainWorkspace) elements.mainWorkspace.inert = Boolean(mobileDrawerOpen && !modalOpen);
  if (elements.editorModalBackdrop) {
    const deleteOverEditor =
      elements.deleteDialogBackdrop &&
      !elements.deleteDialogBackdrop.hidden &&
      !elements.editorModalBackdrop.hidden;
    elements.editorModalBackdrop.inert = Boolean(deleteOverEditor);
  }
}

function restoreFocusSafely(candidate) {
  if (candidate instanceof HTMLElement && candidate.isConnected) {
    candidate.focus();
    return;
  }
  const activeEditBtn = store.selectedId
    ? document.querySelector(`[data-edit-id="${CSS.escape(String(store.selectedId))}"]`)
    : null;
  if (activeEditBtn instanceof HTMLElement) {
    activeEditBtn.focus();
    return;
  }
  elements.entityTitle?.focus();
}

function isCompactViewport() {
  return window.matchMedia("(max-width: 960px)").matches;
}

function initPreferences() {
  const savedTheme = localStorage.getItem("m3e-theme") || "light";
  const savedPalette = localStorage.getItem("m3e-palette") || "violet";
  const savedRail = localStorage.getItem("m3e-rail-collapsed") === "true";

  applyTheme(savedTheme, false);
  applyPalette(savedPalette, false);
  if (savedRail) {
    elements.appShell?.classList.add("is-rail-collapsed");
    elements.btnRailToggle?.setAttribute("aria-expanded", "false");
  }
}

function pulseBrandEmblem() {
  document.querySelectorAll(".m3e-emblem").forEach((el) => {
    el.classList.remove("is-theme-pulsing");
    void el.getBoundingClientRect();
    el.classList.add("is-theme-pulsing");
  });
}

function spawnWaveRing(x, y, color) {
  const ring = document.createElement("span");
  ring.className = "theme-wave-ring";
  ring.style.setProperty("--wave-x", `${x}px`);
  ring.style.setProperty("--wave-y", `${y}px`);
  if (color) ring.style.setProperty("--wave-color", color);
  document.body.appendChild(ring);
  ring.addEventListener("animationend", () => ring.remove(), { once: true });
}

function runWaveTransition(originEl, updateFn, waveColor) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rect = originEl?.getBoundingClientRect?.();
  const hasRect = rect && rect.width > 0 && rect.height > 0;
  const x = hasRect ? Math.round(rect.left + rect.width / 2) : Math.round(window.innerWidth * 0.85);
  const y = hasRect ? Math.round(rect.top + rect.height / 2) : 64;

  if (reducedMotion) {
    updateFn();
    return;
  }

  const maxRadius = Math.ceil(
    Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    )
  );

  if (typeof document.startViewTransition === "function") {
    const transition = document.startViewTransition(() => {
      updateFn();
    });
    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${maxRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 560,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => {});
    transition.finished.finally(() => {
      pulseBrandEmblem();
    });
    return;
  }

  updateFn();
  spawnWaveRing(x, y, waveColor);
  pulseBrandEmblem();
}

function applyTheme(theme, persist = true) {
  document.documentElement.setAttribute("data-theme", theme);
  if (persist) localStorage.setItem("m3e-theme", theme);
  const icon = theme === "dark" ? icons.sun : icons.moon;
  const label = theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
  if (elements.btnThemeToggle) {
    elements.btnThemeToggle.innerHTML = icon;
    elements.btnThemeToggle.setAttribute("aria-label", label);
  }
  if (elements.btnThemeMobile) {
    elements.btnThemeMobile.innerHTML = icon;
    elements.btnThemeMobile.setAttribute("aria-label", label);
  }
}

function applyPalette(palette, persist = true) {
  document.documentElement.setAttribute("data-palette", palette);
  if (persist) localStorage.setItem("m3e-palette", palette);

  document.querySelectorAll("[data-set-palette]").forEach((item) => {
    const active = item.dataset.setPalette === palette;
    item.classList.toggle("is-active", active);
    item.setAttribute("aria-checked", String(active));
    const checkSlot = item.querySelector(".m3-menu-check");
    if (checkSlot) checkSlot.innerHTML = active ? icons.check : "";
    if (active) {
      if (elements.paletteActiveDot) {
        elements.paletteActiveDot.dataset.swatch = palette;
      }
      if (elements.paletteActiveLabel && item.dataset.paletteName) {
        elements.paletteActiveLabel.textContent = item.dataset.paletteName;
      }
    }
  });
}

function togglePaletteMenu(open, focusItem = false) {
  if (!elements.paletteMenu || !elements.btnPaletteMenu) return;
  const next = open !== undefined ? open : elements.paletteMenu.hidden;
  elements.btnPaletteMenu.setAttribute("aria-expanded", String(next));

  if (next) {
    elements.paletteMenu.classList.remove("is-leaving");
    elements.paletteMenu.classList.add("is-entering");
    elements.paletteMenu.hidden = false;
    requestAnimationFrame(() => {
      elements.paletteMenu?.classList.remove("is-entering");
      if (focusItem) {
        const active =
          elements.paletteMenu?.querySelector('[role="menuitemradio"][aria-checked="true"]') ||
          elements.paletteMenu?.querySelector('[role="menuitemradio"]');
        active?.focus();
      }
    });
  } else if (!elements.paletteMenu.hidden) {
    elements.paletteMenu.hidden = true;
    elements.paletteMenu.classList.remove("is-entering", "is-leaving");
  }
}

function openMobileSidebar(open) {
  const compact = isCompactViewport();
  const shouldOpen = compact && open;
  const wasOpen = elements.sidebar?.classList.contains("is-open");

  elements.sidebar?.classList.toggle("is-open", shouldOpen);
  elements.sidebarBackdrop?.classList.toggle("is-visible", shouldOpen);
  elements.btnMenuOpen?.setAttribute("aria-expanded", String(shouldOpen));

  if (shouldOpen) {
    if (!wasOpen) lastFocusedBeforeSidebar = document.activeElement;
    elements.sidebar?.setAttribute("role", "dialog");
    elements.sidebar?.setAttribute("aria-modal", "true");
    syncBackgroundInert();
    elements.btnMenuClose?.focus();
  } else {
    elements.sidebar?.removeAttribute("role");
    elements.sidebar?.removeAttribute("aria-modal");
    syncBackgroundInert();
    if (wasOpen && !shouldOpen) {
      const target = lastFocusedBeforeSidebar;
      lastFocusedBeforeSidebar = null;
      restoreFocusSafely(target);
    }
  }
}

function openEditorModal(open, { force = false } = {}) {
  if (!elements.editorModalBackdrop) return;

  if (open) {
    if (store.saving) return;
    const wasHidden = elements.editorModalBackdrop.hidden;
    if (wasHidden) {
      lastFocusedBeforeModal = document.activeElement;
    }
    store.setState({ editorOpen: true });
    renderEditor();
    if (wasHidden) {
      elements.editorModalBackdrop.classList.add("is-entering");
      elements.editorModalBackdrop.hidden = false;
    }
    syncBackgroundInert();
    requestAnimationFrame(() => {
      elements.editorModalBackdrop.classList.remove("is-entering");
      if (!elements.editorModalBackdrop.hidden) {
        elements.editorPanel?.querySelector("#editor-modal-title")?.focus();
      }
    });
  } else if (!store.saving && !elements.editorModalBackdrop.hidden) {
    if (!force && typeof elements.editorPanel?._requestClose === "function") {
      elements.editorPanel._requestClose(() => openEditorModal(false, { force: true }));
      return;
    }
    elements.editorModalBackdrop.hidden = true;
    if (elements.editorPanel) elements.editorPanel._requestClose = null;
    store.setState({ editorOpen: false });
    syncBackgroundInert();
    const target = lastFocusedBeforeModal;
    lastFocusedBeforeModal = null;
    restoreFocusSafely(target);
  }
}

function openDeleteModal(id) {
  const cfg = ENTITY_CONFIG[store.activeEntity];
  const record = store.getById(cfg.key, id);
  if (!record || !elements.deleteDialogBackdrop) return;

  pendingDeleteTargetId = String(id);
  const deps = store.getDependenciesFor(cfg.key, id);
  const depEntries = Object.entries(deps).flatMap(([depEntity, records]) =>
    records.map((depRecord) => ({
      entity: depEntity,
      id: depRecord.id,
      label: `${ENTITY_CONFIG[depEntity].singular}: ${ENTITY_CONFIG[depEntity].recordLabel(depRecord, store)}`,
    }))
  );
  const depCount = depEntries.length;
  const label = cfg.recordLabel(record, store);
  elements.btnDialogConfirm.disabled = depCount > 0;
  elements.deleteDialogDesc.textContent =
    depCount > 0
      ? `«${label}» tiene ${depCount} ${depCount === 1 ? "registro relacionado" : "registros relacionados"}. Resuelve esos vínculos antes de eliminarlo:`
      : `¿Eliminar ${cfg.singular.toLowerCase()} «${label}»? Esta acción no se puede deshacer.`;

  if (elements.deleteDialogDeps) {
    if (depCount > 0) {
      elements.deleteDialogDeps.hidden = false;
      elements.deleteDialogDeps.innerHTML = depEntries
        .slice(0, 6)
        .map(
          (dep) => `
            <button type="button" class="relation-chip" data-dep-entity="${escapeHtml(dep.entity)}" data-dep-id="${escapeHtml(dep.id)}">
              <span>${escapeHtml(dep.label)}</span>
              ${icons.arrowRight}
            </button>
          `
        )
        .join("");
      elements.deleteDialogDeps.querySelectorAll("[data-dep-entity]").forEach((btn) => {
        btn.addEventListener("click", () => {
          closeDeleteModal();
          openEditorModal(false, { force: true });
          store.switchEntity(btn.dataset.depEntity, btn.dataset.depId);
          openEditorModal(true);
        });
      });
    } else {
      elements.deleteDialogDeps.hidden = true;
      elements.deleteDialogDeps.innerHTML = "";
    }
  }

  lastFocusedBeforeDelete = document.activeElement;
  elements.deleteDialogBackdrop.classList.add("is-entering");
  elements.deleteDialogBackdrop.hidden = false;
  syncBackgroundInert();
  requestAnimationFrame(() => {
    elements.deleteDialogBackdrop?.classList.remove("is-entering");
    elements.btnDialogCancel?.focus();
  });
}

function closeDeleteModal() {
  if (store.saving || !elements.deleteDialogBackdrop || elements.deleteDialogBackdrop.hidden) return;
  elements.deleteDialogBackdrop.hidden = true;
  if (elements.deleteDialogDeps) {
    elements.deleteDialogDeps.hidden = true;
    elements.deleteDialogDeps.innerHTML = "";
  }
  pendingDeleteTargetId = null;
  syncBackgroundInert();
  const target = lastFocusedBeforeDelete;
  lastFocusedBeforeDelete = null;
  restoreFocusSafely(target);
}

function formatHttpTag(http, fallbackCode, fallbackText) {
  const status = http?.status || fallbackCode;
  const text = http?.statusText || fallbackText;
  const method = http?.method || "";
  return method ? `${method} · ${status} ${text}`.trim() : `${status} ${text}`.trim();
}

function renderHttpAlert() {
  if (!elements.httpAlertRegion) return;
  const alertData = store.httpAlert;
  if (!alertData) {
    elements.httpAlertRegion.hidden = true;
    elements.httpAlertRegion.innerHTML = "";
    return;
  }

  elements.httpAlertRegion.hidden = false;
  const alertStatusText = alertData.statusText || "Error";
  elements.httpAlertRegion.innerHTML = `
    <div class="http-alert-banner" role="alert">
      <div class="http-alert-main">
        <span class="badge badge-warning tabular">HTTP ${escapeHtml(alertData.code)} ${escapeHtml(alertStatusText)}</span>
        <div>
          <p class="http-alert-title">${escapeHtml(alertData.title)}</p>
          <p class="http-alert-desc">${escapeHtml(alertData.detail)}</p>
        </div>
      </div>
      <button type="button" id="btn-dismiss-http-alert" class="m3-btn m3-btn-outlined">Entendido</button>
    </div>
  `;
  elements.httpAlertRegion.querySelector("#btn-dismiss-http-alert")?.addEventListener("click", () => {
    store.clearHttpAlert();
  });
}

function renderFilterChips() {
  if (!elements.filterChips) return;
  const allOptions =
    store.activeView === "oferta"
      ? [
          { value: "all", label: "Todos" },
          { value: "programas", label: "Programas vigentes" },
          { value: "cursos", label: "Cursos disponibles" },
        ]
      : [{ value: "all", label: "Todos" }, ...ENTITY_CONFIG[store.activeEntity].statusOptions];

  elements.filterChips.innerHTML = allOptions
    .map((opt) => {
      const selected = store.statusFilter === opt.value;
      return `
        <button
          type="button"
          class="m3-chip ${selected ? "is-selected" : ""}"
          data-filter-value="${escapeHtml(opt.value)}"
          aria-pressed="${String(selected)}"
        >
          ${selected ? icons.check : ""}
          <span>${escapeHtml(opt.label)}</span>
        </button>
      `;
    })
    .join("");

  elements.filterChips.querySelectorAll("[data-filter-value]").forEach((chip) => {
    chip.addEventListener("click", () => {
      store.setState({ statusFilter: chip.dataset.filterValue });
    });
  });
}

function renderMobileSort() {
  if (!elements.mobileSortWrap || !elements.mobileSortSelect) return;
  if (store.activeView === "oferta") {
    elements.mobileSortWrap.hidden = true;
    return;
  }
  const sortableCols = ENTITY_CONFIG[store.activeEntity].columns.filter((c) => c.sortable);
  elements.mobileSortWrap.hidden = sortableCols.length === 0;
  const currentValue = store.sort.key ? `${store.sort.key}:${store.sort.dir}` : "";
  elements.mobileSortSelect.innerHTML = [
    `<option value="">Ordenar…</option>`,
    ...sortableCols.flatMap((col) => [
      `<option value="${escapeHtml(col.key)}:asc" ${currentValue === `${col.key}:asc` ? "selected" : ""}>${escapeHtml(col.label)} (A → Z)</option>`,
      `<option value="${escapeHtml(col.key)}:desc" ${currentValue === `${col.key}:desc` ? "selected" : ""}>${escapeHtml(col.label)} (Z → A)</option>`,
    ]),
  ].join("");
}

function syncHeaderControls() {
  if (store.activeView === "oferta") {
    elements.entityTitle.textContent = "Oferta Académica Disponible";
    elements.entityDescription.textContent =
      "Programas vigentes con su duración en meses y cursos disponibles con intensidad horaria.";
    elements.searchInput.placeholder = "Buscar programa, curso o instructor...";
  } else {
    const cfg = ENTITY_CONFIG[store.activeEntity];
    elements.entityTitle.textContent = cfg.title;
    elements.entityDescription.textContent = cfg.description;
    elements.searchInput.placeholder = cfg.searchPlaceholder;
  }
  if (document.activeElement !== elements.searchInput) {
    elements.searchInput.value = store.search;
  }
  elements.clearSearch.hidden = !store.search;
  renderFilterChips();
  renderMobileSort();
  renderHttpAlert();
}

function renderApp() {
  syncHeaderControls();

  renderSidebar(store, {
    onSelectEntity: (entityKey) => {
      store.switchEntity(entityKey);
      openMobileSidebar(false);
      openEditorModal(false);
    },
    onSelectOferta: () => {
      store.switchToOferta();
      openMobileSidebar(false);
      openEditorModal(false);
    },
  });

  renderMetrics(store);

  if (store.activeView === "oferta") {
    renderOfertaView(store, {
      onRetry: refreshRecords,
      onResetFilters: () => {
        store.setState({ search: "", statusFilter: "all" });
      },
      onJump: (entityKey, id) => {
        store.switchEntity(entityKey, id);
        openEditorModal(true);
      },
    });
  } else {
    renderTableView(store, {
      onRetry: refreshRecords,
      onCreate: () => {
        store.startCreate();
        openEditorModal(true);
      },
      onResetFilters: () => {
        store.setState({ search: "", statusFilter: "all" });
      },
      onSort: (key) => {
        const nextDir =
          store.sort.key === key && store.sort.dir === "asc" ? "desc" : "asc";
        store.setState({ sort: { key, dir: nextDir } });
      },
      onSelect: (id) => {
        store.selectRecord(id);
        openEditorModal(true);
      },
      onToggleStatus: async (id) => {
        const cfg = ENTITY_CONFIG[store.activeEntity];
        const record = store.getById(cfg.key, id);
        if (store.saving || store.loading || !record || !cfg.getTogglePayload) return;
        const payload = cfg.getTogglePayload(record);
        try {
          const { record: updated, http } = await store.toggleRecordStatus(cfg.key, id, payload.estado);
          const statusWord =
            typeof updated.estado === "boolean"
              ? updated.estado
                ? "activo"
                : "inactivo"
              : String(updated.estado).toLowerCase();
          showToast(
            `${formatHttpTag(http, 200, "OK")} · ${cfg.recordLabel(updated, store)} · Estado ${statusWord}.`,
            "success"
          );
        } catch (err) {
          showToast(err.message || "No se pudo cambiar el estado.", "error", 5000);
        }
      },
      onAskDelete: (id) => {
        if (store.saving || store.loading) return;
        store.selectRecord(id);
        openDeleteModal(id);
      },
      onJump: (entityKey, id) => {
        store.switchEntity(entityKey, id);
        openEditorModal(true);
      },
    });
  }
}

async function refreshRecords() {
  if (store.saving || store.loading) return;
  try {
    const http = await store.loadAll();
    showToast(`${formatHttpTag(http, 200, "OK")} · Registros sincronizados.`, "success");
  } catch (err) {
    showToast(err.message || "No se pudo conectar con la API.", "error", 5000);
  }
}

function renderEditor() {
  renderEditorPanel(store, {
    onClose: () => openEditorModal(false, { force: true }),
    onJump: (entityKey, id) => {
      store.switchEntity(entityKey, id);
      openEditorModal(true);
    },
    onOpenDeleteModal: (id) => openDeleteModal(id),
    onCopyId: (id, ok = true) => {
      showToast(ok ? `ID copiado: ${id}` : `ID del registro: ${id}`, "info", 2800);
    },
    onValidationError: (message) => {
      showToast(`Validación: ${message}`, "error", 4500);
    },
    onSubmit: async (payload, existingId) => {
      const cfg = ENTITY_CONFIG[store.activeEntity];
      try {
        if (existingId === null) {
          const { record: created, http } = await store.createRecord(cfg.key, payload);
          openEditorModal(false, { force: true });
          showToast(
            `${formatHttpTag(http, 201, "Created")} · Se guardó «${cfg.recordLabel(created, store)}».`,
            "success"
          );
        } else {
          const { record: updated, http } = await store.updateRecord(cfg.key, existingId, payload);
          openEditorModal(false, { force: true });
          showToast(
            `${formatHttpTag(http, 200, "OK")} · Se actualizó «${cfg.recordLabel(updated, store)}».`,
            "success"
          );
        }
      } catch (err) {
        showToast(err.message || "No se pudo guardar el registro.", "error", 5000);
        return err.fields;
      }
    },
  });
}

function wireEvents() {
  elements.searchInput?.addEventListener("input", (e) => {
    store.setState({ search: e.target.value });
  });

  elements.clearSearch?.addEventListener("click", () => {
    store.setState({ search: "" });
    elements.searchInput?.focus();
  });

  elements.mobileSortSelect?.addEventListener("change", (e) => {
    const val = e.target.value;
    if (!val) {
      store.setState({ sort: { key: null, dir: "asc" } });
      return;
    }
    const [key, dir] = val.split(":");
    store.setState({ sort: { key, dir: dir === "desc" ? "desc" : "asc" } });
  });

  const handleNew = () => {
    if (store.saving || store.loading) return;
    if (store.activeView === "oferta") {
      store.switchEntity("cursos");
    }
    store.startCreate();
    openMobileSidebar(false);
    openEditorModal(true);
  };

  elements.btnRailFab?.addEventListener("click", handleNew);
  elements.btnMobileFab?.addEventListener("click", handleNew);

  elements.btnRailToggle?.addEventListener("click", () => {
    const collapsed = elements.appShell?.classList.toggle("is-rail-collapsed");
    elements.btnRailToggle?.setAttribute("aria-expanded", String(!collapsed));
    localStorage.setItem("m3e-rail-collapsed", String(Boolean(collapsed)));
  });

  const toggleTheme = (e) => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "dark" ? "light" : "dark";
    runWaveTransition(e.currentTarget, () => applyTheme(next));
  };

  elements.btnThemeToggle?.addEventListener("click", toggleTheme);
  elements.btnThemeMobile?.addEventListener("click", toggleTheme);

  elements.btnPaletteMenu?.addEventListener("click", (e) => {
    e.stopPropagation();
    const opening = elements.paletteMenu?.hidden;
    togglePaletteMenu(opening, Boolean(opening));
  });

  elements.btnPaletteMenu?.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      togglePaletteMenu(true, true);
    }
  });

  elements.paletteMenu?.addEventListener("keydown", (e) => {
    const items = [...elements.paletteMenu.querySelectorAll('[role="menuitemradio"]')];
    if (!items.length) return;
    const currentIdx = items.indexOf(document.activeElement);
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      items[(currentIdx + 1 + items.length) % items.length].focus();
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      items[(currentIdx - 1 + items.length) % items.length].focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      items[0].focus();
    } else if (e.key === "End") {
      e.preventDefault();
      items[items.length - 1].focus();
    } else if (e.key === "Tab") {
      togglePaletteMenu(false);
    }
  });

  document.querySelectorAll("[data-set-palette]").forEach((item) => {
    item.addEventListener("click", () => {
      const paletteId = item.dataset.setPalette;
      const swatchColor = getComputedStyle(document.documentElement)
        .getPropertyValue(`--swatch-${paletteId}`)
        .trim();
      runWaveTransition(
        item,
        () => {
          applyPalette(paletteId);
          togglePaletteMenu(false);
        },
        swatchColor
      );
    });
  });

  document.addEventListener("click", (e) => {
    if (
      elements.paletteMenu &&
      !elements.paletteMenu.hidden &&
      !elements.paletteDropdown?.contains(e.target)
    ) {
      togglePaletteMenu(false);
    }
  });

  elements.btnRefreshAll?.addEventListener("click", refreshRecords);

  elements.btnTest404?.addEventListener("click", async () => {
    openMobileSidebar(false);
    const targetEntity = store.activeView === "oferta" ? "aprendices" : store.activeEntity;
    try {
      const result = await store.probeNotFound(targetEntity);
      showToast(
        `GET · ${result.status} ${result.statusText} · Recurso inexistente manejado sin bloqueo.`,
        "info",
        5000
      );
    } catch (err) {
      showToast(err.message || "No se pudo ejecutar la prueba 404.", "error", 5000);
    }
  });

  elements.btnMenuOpen?.addEventListener("click", () => openMobileSidebar(true));
  elements.btnMenuClose?.addEventListener("click", () => openMobileSidebar(false));
  elements.sidebarBackdrop?.addEventListener("click", () => openMobileSidebar(false));

  elements.editorModalBackdrop?.addEventListener("click", (e) => {
    if (e.target === elements.editorModalBackdrop) openEditorModal(false);
  });

  elements.btnDialogCancel?.addEventListener("click", closeDeleteModal);
  elements.deleteDialogBackdrop?.addEventListener("click", (e) => {
    if (e.target === elements.deleteDialogBackdrop) closeDeleteModal();
  });
  elements.btnDialogConfirm?.addEventListener("click", async () => {
    if (!pendingDeleteTargetId || store.saving || store.loading) return;
    elements.btnDialogConfirm.disabled = true;
    const cfg = ENTITY_CONFIG[store.activeEntity];
    const id = pendingDeleteTargetId;
    const record = store.getById(cfg.key, id);
    const label = record ? cfg.recordLabel(record, store) : cfg.singular;
    try {
      const { http } = await store.deleteRecord(cfg.key, id);
      closeDeleteModal();
      openEditorModal(false, { force: true });
      showToast(
        `${formatHttpTag(http, 200, "OK")} · Se eliminó «${label}».`,
        "info"
      );
    } catch (err) {
      closeDeleteModal();
      showToast(err.message || "Error al eliminar el registro.", "error", 5000);
    }
  });

  window.addEventListener("resize", () => {
    if (!isCompactViewport()) {
      openMobileSidebar(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      const container = getActiveModalContainer();
      if (container) {
        const focusables = getFocusableElements(container);
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
      return;
    }

    if (e.key === "Escape") {
      if (elements.deleteDialogBackdrop && !elements.deleteDialogBackdrop.hidden) {
        closeDeleteModal();
        return;
      }
      if (elements.editorModalBackdrop && !elements.editorModalBackdrop.hidden) {
        openEditorModal(false);
        return;
      }
      if (elements.paletteMenu && !elements.paletteMenu.hidden) {
        togglePaletteMenu(false);
        elements.btnPaletteMenu?.focus();
        return;
      }
      openMobileSidebar(false);
      return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey || getActiveModalContainer()) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || document.activeElement?.isContentEditable) return;

    if (e.key === "/") {
      e.preventDefault();
      elements.searchInput?.focus();
    } else if (e.key === "n" || e.key === "N") {
      e.preventDefault();
      handleNew();
    }
  });
}

initPreferences();
store.subscribe(renderApp);
wireEvents();
store
  .loadAll()
  .catch(() => {
    showToast("Sin conexión con la API.", "error", 5000);
  });
