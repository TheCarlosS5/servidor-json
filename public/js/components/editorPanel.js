import { ENTITY_CONFIG } from "../config/entities.js";
import { escapeHtml, parseTypedValue } from "../utils/formatters.js";
import { icons } from "../utils/icons.js";
import { validateField, validateForm } from "../utils/validators.js";

function getInitialValue(field, record) {
  if (record && record[field.name] !== undefined && record[field.name] !== null) {
    return String(record[field.name]);
  }
  if (typeof field.defaultValue === "function") return field.defaultValue();
  if (field.defaultValue !== undefined) return String(field.defaultValue);
  return "";
}

function renderFieldControl(field, value, store) {
  const id = `field-${field.name}`;
  const errorId = `error-${field.name}`;

  if (field.type === "textarea") {
    return `<textarea id="${id}" name="${field.name}" class="form-control" placeholder="${escapeHtml(field.placeholder || "")}" aria-describedby="${errorId}">${escapeHtml(value)}</textarea>`;
  }

  if (field.type === "select" || field.type === "fk") {
    const opts = field.type === "fk" ? field.getOptions(store) : field.options;
    const optionTags = [
      `<option value="">Selecciona una opción...</option>`,
      ...opts.map(
        (opt) =>
          `<option value="${escapeHtml(opt.value)}" ${String(opt.value) === String(value) ? "selected" : ""}>${escapeHtml(opt.label)}</option>`
      ),
    ].join("");
    return `<select id="${id}" name="${field.name}" class="form-control" aria-describedby="${errorId}">${optionTags}</select>`;
  }

  if (field.type === "radio" || field.type === "boolean") {
    const radios = field.options
      .map((opt) => {
        const checked = String(opt.value) === String(value);
        return `
          <label class="connected-option">
            <input type="radio" name="${field.name}" value="${escapeHtml(opt.value)}" ${checked ? "checked" : ""} />
            ${checked ? icons.check : ""}
            <span>${escapeHtml(opt.label)}</span>
          </label>
        `;
      })
      .join("");
    return `<div class="connected-group" role="radiogroup" aria-labelledby="label-${field.name}">${radios}</div>`;
  }

  const inputType = field.type === "email" ? "email" : field.type === "date" ? "date" : field.type === "number" ? "number" : "text";
  const attrs = [
    field.min !== undefined ? `min="${field.min}"` : "",
    field.max !== undefined ? `max="${field.max}"` : "",
    field.step !== undefined ? `step="${field.step}"` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return `<input id="${id}" name="${field.name}" type="${inputType}" value="${escapeHtml(value)}" class="form-control" placeholder="${escapeHtml(field.placeholder || "")}" ${attrs} aria-describedby="${errorId}" />`;
}

export function renderEditorPanel(store, handlers) {
  const panel = document.getElementById("editor-panel");
  if (!panel) return;

  const cfg = ENTITY_CONFIG[store.activeEntity];
  const isCreate = store.mode === "create";
  const record = isCreate ? null : store.getActiveRecord();

  if (!isCreate && !record) {
    panel.innerHTML = `
      <div class="editor-header">
        <div>
          <h3 id="editor-modal-title" class="editor-title">${escapeHtml(cfg.createLabel)}</h3>
          <p class="editor-subtitle">Completa los campos para guardar en message.json</p>
        </div>
        <button type="button" id="btn-close-modal" class="m3-icon-btn" aria-label="Cerrar ventana" title="Cerrar">
          ${icons.close}
        </button>
      </div>
      <div class="editor-body">
        <p class="state-text">Selecciona un registro de la tabla o pulsa Nuevo para crear uno.</p>
      </div>
    `;
    panel.querySelector("#btn-close-modal")?.addEventListener("click", handlers.onClose);
    return;
  }

  const title = isCreate ? cfg.createLabel : `Editar ${cfg.singular} #${record.id}`;
  const subtitle = isCreate
    ? `POST /${cfg.key} · Registro nuevo`
    : `PATCH /${cfg.key}/${record.id} · Edición directa`;

  const fieldsHtml = cfg.fields
    .map((field) => {
      const value = getInitialValue(field, record);
      const optNote = field.required ? "" : ` <span class="form-optional">(opcional)</span>`;
      const helpHtml = field.help ? `<span class="form-help">${escapeHtml(field.help)}</span>` : "";
      const fullClass = field.span === 2 ? "is-full" : "";
      return `
        <div class="form-field ${fullClass}">
          <label id="label-${field.name}" class="form-label" for="field-${field.name}">${escapeHtml(field.label)}${optNote}</label>
          ${renderFieldControl(field, value, store)}
          ${helpHtml}
          <span id="error-${field.name}" class="field-error" hidden></span>
        </div>
      `;
    })
    .join("");

  const relations = !isCreate ? cfg.getRelations(record, store) : [];
  const relationsHtml =
    relations.length > 0
      ? `
        <div class="relations-box">
          <span class="relations-title">Vínculos en message.json</span>
          <div class="relations-list">
            ${relations
              .map(
                (rel) => `
                  <button type="button" class="relation-chip" data-jump-entity="${escapeHtml(rel.entity)}" data-jump-id="${escapeHtml(rel.id)}">
                    <span>${escapeHtml(rel.label)}</span>
                    ${icons.arrowRight}
                  </button>
                `
              )
              .join("")}
          </div>
        </div>
      `
      : "";

  panel.innerHTML = `
    <div class="editor-header">
      <div>
        <h3 id="editor-modal-title" class="editor-title">${escapeHtml(title)}</h3>
        <p class="editor-subtitle tabular">${escapeHtml(subtitle)}</p>
      </div>
      <button type="button" id="btn-close-modal" class="m3-icon-btn" aria-label="Cerrar ventana" title="Cerrar">
        ${icons.close}
      </button>
    </div>

    <form id="crud-form" class="editor-form" novalidate>
      <div class="editor-body">
        <div class="form-grid">
          ${fieldsHtml}
        </div>
        ${relationsHtml}
      </div>

      <div class="editor-footer">
        <div class="editor-btn-row">
          ${
            !isCreate
              ? `<button type="button" id="btn-ask-delete" class="m3-btn m3-btn-danger-outlined" ${store.saving ? "disabled" : ""}>Eliminar</button>`
              : ""
          }
          <button type="button" id="btn-cancel-modal" class="m3-btn m3-btn-outlined">Cancelar</button>
          <button type="submit" class="m3-btn m3-btn-filled" ${store.saving ? "disabled" : ""}>
            ${store.saving ? "Guardando..." : isCreate ? "Crear registro" : "Guardar cambios"}
          </button>
        </div>
      </div>
    </form>
  `;

  const form = panel.querySelector("#crud-form");

  function setFieldError(name, message) {
    const errEl = panel.querySelector(`#error-${name}`);
    const ctrlEl = panel.querySelector(`[name="${name}"]`);
    if (errEl) {
      errEl.textContent = message;
      errEl.hidden = !message;
    }
    if (ctrlEl && ctrlEl.classList.contains("form-control")) {
      ctrlEl.classList.toggle("is-invalid", Boolean(message));
      ctrlEl.setAttribute("aria-invalid", message ? "true" : "false");
    }
  }

  function readFormValues() {
    const raw = {};
    const fd = new FormData(form);
    for (const field of cfg.fields) {
      raw[field.name] = fd.get(field.name) ?? "";
    }
    return raw;
  }

  const validationContext = {
    records: store.data[cfg.key] || [],
    currentId: isCreate ? null : record.id,
  };

  cfg.fields.forEach((field) => {
    const controls = panel.querySelectorAll(`[name="${field.name}"]`);
    controls.forEach((ctrl) => {
      ctrl.addEventListener("blur", () => {
        const values = readFormValues();
        setFieldError(field.name, validateField(field, values[field.name], validationContext));
      });
      ctrl.addEventListener("input", () => {
        if (ctrl.classList.contains("is-invalid")) {
          const values = readFormValues();
          setFieldError(field.name, validateField(field, values[field.name], validationContext));
        }
      });
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const rawValues = readFormValues();
    const errors = validateForm(cfg.fields, rawValues, validationContext);

    cfg.fields.forEach((f) => setFieldError(f.name, errors[f.name] || ""));

    const firstInvalid = Object.keys(errors)[0];
    if (firstInvalid) {
      panel.querySelector(`[name="${firstInvalid}"]`)?.focus();
      handlers.onValidationError?.(errors[firstInvalid]);
      return;
    }

    const typedPayload = {};
    for (const field of cfg.fields) {
      typedPayload[field.name] = parseTypedValue(rawValues[field.name], field.type);
    }

    await handlers.onSubmit(typedPayload, isCreate ? null : record.id);
  });

  panel.querySelector("#btn-close-modal")?.addEventListener("click", handlers.onClose);
  panel.querySelector("#btn-cancel-modal")?.addEventListener("click", handlers.onClose);
  panel.querySelector("#btn-ask-delete")?.addEventListener("click", () => {
    if (record) handlers.onOpenDeleteModal(record.id);
  });

  panel.querySelectorAll("[data-jump-entity]").forEach((btn) => {
    btn.addEventListener("click", () => {
      handlers.onJump(btn.dataset.jumpEntity, btn.dataset.jumpId);
    });
  });
}
