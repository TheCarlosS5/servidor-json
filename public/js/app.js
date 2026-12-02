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
  appShell: document.getElementById("app-shell"),
  sidebar: document.getElementById("sidebar"),
  sidebarBackdrop: document.getElementById("sidebar-backdrop"),
  editorModalBackdrop: document.getElementById("editor-modal-backdrop"),
  editorPanel: document.getElementById("editor-panel"),
  entityTitle: document.getElementById("entity-title"),
  entityDescription: document.getElementById("entity-description"),
  searchInput: document.getElementById("search-input"),
  clearSearch: document.getElementById("btn-clear-search"),
  filterChips: document.getElementById("filter-chips"),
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
  deleteDialogDesc: document.getElementById("delete-dialog-desc"),
  btnDialogCancel: document.getElementById("btn-dialog-cancel"),
  btnDialogConfirm: document.getElementById("btn-dialog-confirm"),
};

let pendingDeleteTargetId = null;
let lastFocusedBeforeModal = null;
let lastFocusedBeforeDelete = null;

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
      if (elements.paletteActiveDot && item.dataset.paletteColor) {
        elements.paletteActiveDot.style.backgroundColor = item.dataset.paletteColor;
      }
      if (elements.paletteActiveLabel && item.dataset.paletteName) {
        elements.paletteActiveLabel.textContent = item.dataset.paletteName;
      }
    }
  });
}

function togglePaletteMenu(open) {
  if (!elements.paletteMenu || !elements.btnPaletteMenu) return;
  const next = open !== undefined ? open : elements.paletteMenu.hidden;
  elements.btnPaletteMenu.setAttribute("aria-expanded", String(next));

  if (next) {
    elements.paletteMenu.classList.add("is-entering");
    elements.paletteMenu.hidden = false;
    requestAnimationFrame(() => {
      elements.paletteMenu?.classList.remove("is-entering");
    });
  } else {
    elements.paletteMenu.hidden = true;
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
    if (!wasOpen) lastFocusedBeforeModal = document.activeElement;
    elements.sidebar?.setAttribute("role", "dialog");
    elements.sidebar?.setAttribute("aria-modal", "true");
    elements.btnMenuClose?.focus();
  } else {
    elements.sidebar?.removeAttribute("role");
    elements.sidebar?.removeAttribute("aria-modal");
    if (wasOpen && !shouldOpen && lastFocusedBeforeModal instanceof HTMLElement) {
      lastFocusedBeforeModal.focus();
      lastFocusedBeforeModal = null;
    }
  }
}

function openEditorModal(open) {
  if (!elements.editorModalBackdrop) return;

  if (open) {
    if (elements.editorModalBackdrop.hidden) {
      lastFocusedBeforeModal = document.activeElement;
      elements.editorModalBackdrop.classList.add("is-entering");
      elements.editorModalBackdrop.hidden = false;
      requestAnimationFrame(() => {
        elements.editorModalBackdrop?.classList.remove("is-entering");
        const firstControl = elements.editorPanel?.querySelector(".form-control, #btn-close-modal");
        if (firstControl instanceof HTMLElement) firstControl.focus();
      });
    }
  } else if (!elements.editorModalBackdrop.hidden) {
    elements.editorModalBackdrop.hidden = true;
    if (lastFocusedBeforeModal instanceof HTMLElement) {
      lastFocusedBeforeModal.focus();
      lastFocusedBeforeModal = null;
    }
  }
}

function openDeleteModal(id) {
  const cfg = ENTITY_CONFIG[store.activeEntity];
  const record = store.getById(cfg.key, id);
  if (!record || !elements.deleteDialogBackdrop) return;

  pendingDeleteTargetId = String(id);
  const depCount = store.getDependencyCount(cfg.key, id);
  elements.deleteDialogDesc.textContent =
    depCount > 0
      ? `${cfg.singular} #${id} tiene ${depCount} ${depCount === 1 ? "vínculo activo" : "vínculos activos"} en otra tabla de message.json. ¿Seguro que deseas eliminarlo?`
      : `¿Confirmas eliminar ${cfg.singular} #${id} de message.json? Esta acción no se puede deshacer.`;

  lastFocusedBeforeDelete = document.activeElement;
  elements.deleteDialogBackdrop.classList.add("is-entering");
  elements.deleteDialogBackdrop.hidden = false;
  requestAnimationFrame(() => {
    elements.deleteDialogBackdrop?.classList.remove("is-entering");
    elements.btnDialogCancel?.focus();
  });
}

function closeDeleteModal() {
  if (!elements.deleteDialogBackdrop || elements.deleteDialogBackdrop.hidden) return;
  elements.deleteDialogBackdrop.hidden = true;
  pendingDeleteTargetId = null;
  if (lastFocusedBeforeDelete instanceof HTMLElement) {
    lastFocusedBeforeDelete.focus();
    lastFocusedBeforeDelete = null;
  }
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
  elements.httpAlertRegion.innerHTML = `
    <div class="http-alert-banner" role="alert">
      <div class="http-alert-main">
        <span class="badge badge-warning tabular">HTTP ${escapeHtml(alertData.code)} Not Found</span>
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

function syncHeaderControls() {
  if (store.activeView === "oferta") {
    elements.entityTitle.textContent = "Oferta Académica Disponible";
    elements.entityDescription.textContent =
      "Programas vigentes con su duración en meses y cursos disponibles con intensidad horaria.";
    elements.searchInput.placeholder = "Buscar programa, nivel, curso o instructor...";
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
      onRetry: async () => {
        try {
          const http = await store.loadAll();
          showToast(`${formatHttpTag(http, 200, "OK")} · Colecciones cargadas.`, "success");
        } catch (err) {
          showToast(err.message || "Error al consultar la API.", "error", 5000);
        }
      },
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
        if (!record || !cfg.getTogglePayload) return;
        const payload = cfg.getTogglePayload(record);
        try {
          const { record: updated, http } = await store.toggleRecordStatus(cfg.key, id, payload.estado);
          showToast(
            `${formatHttpTag(http, 200, "OK")} · ${cfg.singular} #${updated.id} → ${updated.estado}.`,
            "success"
          );
        } catch (err) {
          showToast(err.message || "No se pudo cambiar el estado.", "error", 5000);
        }
      },
      onAskDelete: (id) => {
        store.selectRecord(id);
        openDeleteModal(id);
      },
      onJump: (entityKey, id) => {
        store.switchEntity(entityKey, id);
        openEditorModal(true);
      },
    });
  }

  renderEditorPanel(store, {
    onClose: () => openEditorModal(false),
    onJump: (entityKey, id) => {
      store.switchEntity(entityKey, id);
      openEditorModal(true);
    },
    onOpenDeleteModal: (id) => openDeleteModal(id),
    onValidationError: (message) => {
      showToast(`Validación: ${message}`, "error", 4500);
    },
    onSubmit: async (payload, existingId) => {
      const cfg = ENTITY_CONFIG[store.activeEntity];
      try {
        if (existingId === null) {
          const { record: created, http } = await store.createRecord(cfg.key, payload);
          openEditorModal(false);
          showToast(
            `${formatHttpTag(http, 201, "Created")} · ${cfg.singular} #${created.id} guardado.`,
            "success"
          );
        } else {
          const { http } = await store.updateRecord(cfg.key, existingId, payload);
          openEditorModal(false);
          showToast(
            `${formatHttpTag(http, 200, "OK")} · ${cfg.singular} #${existingId} actualizado.`,
            "success"
          );
        }
      } catch (err) {
        showToast(err.message || "No se pudo guardar el registro.", "error", 5000);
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

  const handleNew = () => {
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

  const toggleTheme = () => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    applyTheme(current === "dark" ? "light" : "dark");
  };

  elements.btnThemeToggle?.addEventListener("click", toggleTheme);
  elements.btnThemeMobile?.addEventListener("click", toggleTheme);

  elements.btnPaletteMenu?.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePaletteMenu();
  });

  document.querySelectorAll("[data-set-palette]").forEach((item) => {
    item.addEventListener("click", () => {
      applyPalette(item.dataset.setPalette);
      togglePaletteMenu(false);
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

  elements.btnRefreshAll?.addEventListener("click", async () => {
    try {
      const http = await store.loadAll();
      showToast(`${formatHttpTag(http, 200, "OK")} · Colecciones sincronizadas desde message.json.`, "success");
    } catch (err) {
      showToast(err.message || "No se pudo conectar con json-server.", "error", 5000);
    }
  });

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
    if (!pendingDeleteTargetId) return;
    const cfg = ENTITY_CONFIG[store.activeEntity];
    const id = pendingDeleteTargetId;
    try {
      const { http } = await store.deleteRecord(cfg.key, id);
      closeDeleteModal();
      openEditorModal(false);
      showToast(
        `${formatHttpTag(http, 200, "OK")} · ${cfg.singular} #${id} eliminado de message.json.`,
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
    }
  });
}

initPreferences();
store.subscribe(renderApp);
wireEvents();
store
  .loadAll()
  .then((http) => {
    showToast(`${formatHttpTag(http, 200, "OK")} · Datos cargados desde json-server.`, "success");
  })
  .catch(() => {
    showToast("Sin conexión con json-server en puerto 3000.", "error", 5000);
  });
