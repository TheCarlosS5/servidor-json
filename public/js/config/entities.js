import { escapeHtml, formatDate, formatNota } from "../utils/formatters.js";
import { icons } from "../utils/icons.js";

function renderStatusBadge(label, variant) {
  return `<span class="badge badge-${variant}">${escapeHtml(label)}</span>`;
}

function renderMeter(value, max, label, tone = "success") {
  const pct = Math.max(6, Math.min(100, Math.round((Number(value) / max) * 100)));
  const toneClass = tone === "success" ? "" : `is-${tone}`;
  return `
    <span class="meter-group tabular">
      <span class="meter-track" aria-hidden="true">
        <span class="meter-fill ${toneClass}" style="width: ${pct}%"></span>
      </span>
      <span>${escapeHtml(label)}</span>
    </span>
  `;
}

export const ENTITY_CONFIG = {
  programas: {
    key: "programas",
    label: "Programas",
    singular: "Programa",
    color: "var(--entity-programas)",
    title: "Programas de Formación",
    description: "Catálogo de programas SENA con código, nivel académico, duración en meses y vigencia.",
    createLabel: "Nuevo Programa",
    searchPlaceholder: "Buscar nombre, código o nivel...",
    statusOptions: [
      { value: "true", label: "Activos" },
      { value: "false", label: "Inactivos" },
    ],
    matchesStatus: (item, filter) => filter === "all" || String(Boolean(item.estado)) === filter,
    searchText: (item) => `${item.id} ${item.codigo} ${item.nombre} ${item.nivel}`,
    getMetrics: (items) => {
      const activos = items.filter((p) => Boolean(p.estado)).length;
      const tecnologos = items.filter((p) => p.nivel === "Tecnólogo").length;
      const avgDur = items.length
        ? Math.round(items.reduce((acc, p) => acc + Number(p.duracion || 0), 0) / items.length)
        : 0;
      return [
        { label: "Total programas", value: items.length },
        { label: "Vigentes", value: activos, tone: "success" },
        { label: "Tecnólogos", value: tecnologos },
        { label: "Duración promedio", value: `${avgDur} meses` },
      ];
    },
    columns: [
      {
        key: "codigo",
        label: "Código",
        sortable: true,
        render: (item) => `<span class="cell-primary tabular">${escapeHtml(item.codigo)}</span><span class="cell-secondary tabular">ID #${escapeHtml(item.id)}</span>`,
      },
      {
        key: "nombre",
        label: "Programa",
        sortable: true,
        render: (item) => `<span class="cell-primary">${escapeHtml(item.nombre)}</span>`,
      },
      {
        key: "nivel",
        label: "Nivel",
        sortable: true,
        render: (item) => renderStatusBadge(item.nivel, "neutral"),
      },
      {
        key: "duracion",
        label: "Duración",
        sortable: true,
        render: (item) => renderMeter(item.duracion, 30, `${item.duracion} meses`),
      },
      {
        key: "estado",
        label: "Estado",
        sortable: true,
        render: (item) =>
          item.estado
            ? renderStatusBadge("Activo", "success")
            : renderStatusBadge("Inactivo", "neutral"),
      },
    ],
    fields: [
      { name: "nombre", label: "Nombre del programa", type: "text", required: true, minLength: 4, span: 2, placeholder: "Ej. Análisis y Desarrollo de Software" },
      { name: "codigo", label: "Código", type: "text", required: true, minLength: 2, unique: true, uniqueMessage: "Ya existe un programa registrado con este código.", placeholder: "Ej. ADSO" },
      {
        name: "nivel",
        label: "Nivel de formación",
        type: "select",
        required: true,
        options: [
          { value: "Tecnólogo", label: "Tecnólogo" },
          { value: "Técnico", label: "Técnico" },
          { value: "Especialización", label: "Especialización" },
          { value: "Curso Corto", label: "Curso Corto" },
        ],
      },
      { name: "duracion", label: "Duración (meses)", type: "number", required: true, min: 1, max: 48, placeholder: "24" },
      {
        name: "estado",
        label: "Estado del programa",
        type: "boolean",
        required: true,
        defaultValue: true,
        options: [
          { value: "true", label: "Activo" },
          { value: "false", label: "Inactivo" },
        ],
      },
    ],
    getRelations: () => [],
  },

  aprendices: {
    key: "aprendices",
    label: "Aprendices",
    singular: "Aprendiz",
    color: "var(--entity-aprendices)",
    title: "Directorio de Aprendices",
    description: "Consulta, registra y actualiza aprendices vinculados a matrículas y calificaciones.",
    createLabel: "Nuevo Aprendiz",
    searchPlaceholder: "Buscar nombre, doc. o ciudad...",
    statusOptions: [
      { value: "Activo", label: "Activos" },
      { value: "Inactivo", label: "Inactivos" },
    ],
    matchesStatus: (item, filter) => filter === "all" || item.estado === filter,
    searchText: (item) =>
      `${item.id} ${item.documento} ${item.nombres} ${item.apellidos} ${item.correo} ${item.ciudad}`,
    getMetrics: (items, store) => {
      const activos = items.filter((a) => a.estado === "Activo").length;
      const matriculasActivas = store.data.matriculas.filter((m) => m.estado === "Matriculado").length;
      const notas = store.data.calificaciones.map((c) => Number(c.nota)).filter((n) => !Number.isNaN(n));
      const promedio = notas.length
        ? (notas.reduce((sum, n) => sum + n, 0) / notas.length).toFixed(1)
        : "—";
      return [
        { label: "Total aprendices", value: items.length },
        { label: "Activos", value: activos, tone: "success" },
        { label: "Matrículas vigentes", value: matriculasActivas },
        { label: "Promedio general", value: promedio },
      ];
    },
    columns: [
      {
        key: "documento",
        label: "Documento",
        sortable: true,
        render: (item) => `<span class="cell-primary tabular">${escapeHtml(item.documento)}</span><span class="cell-secondary tabular">ID #${escapeHtml(item.id)}</span>`,
      },
      {
        key: "nombres",
        label: "Aprendiz",
        sortable: true,
        render: (item) =>
          `<span class="cell-primary">${escapeHtml(`${item.nombres} ${item.apellidos}`)}</span><span class="cell-secondary">${escapeHtml(item.correo)}</span>`,
      },
      {
        key: "ciudad",
        label: "Ciudad y teléfono",
        sortable: true,
        render: (item) =>
          `<span class="cell-primary">${escapeHtml(item.ciudad)}</span><span class="cell-secondary tabular">${escapeHtml(item.telefono)}</span>`,
      },
      {
        key: "matriculas",
        label: "Matrículas",
        sortable: false,
        render: (item, store) => {
          const count = store.getMatriculasByAprendiz(item.id).length;
          return renderMeter(count, 4, `${count} ${count === 1 ? "curso" : "cursos"}`, count > 0 ? "success" : "warn");
        },
      },
      {
        key: "estado",
        label: "Estado (PATCH)",
        sortable: true,
        render: (item) => {
          const isActivo = item.estado === "Activo";
          const next = isActivo ? "Inactivo" : "Activo";
          const label = item.estado || "Inactivo";
          return `
            <button
              type="button"
              class="badge badge-toggle ${isActivo ? "badge-success" : "badge-neutral"}"
              data-toggle-id="${escapeHtml(item.id)}"
              title="Alternar a ${next} (PATCH /aprendices/${escapeHtml(item.id)})"
              aria-label="Alternar estado de ${escapeHtml(item.nombres)} ${escapeHtml(item.apellidos)} a ${next}"
            >
              <span>${escapeHtml(label)}</span>
              ${icons.swap}
            </button>
          `;
        },
      },
    ],
    getTogglePayload: (item) => ({ estado: item.estado === "Activo" ? "Inactivo" : "Activo" }),
    fields: [
      { name: "nombres", label: "Nombres", type: "text", required: true, minLength: 2, placeholder: "Juan David" },
      { name: "apellidos", label: "Apellidos", type: "text", required: true, minLength: 2, placeholder: "Pérez López" },
      { name: "documento", label: "Documento", type: "text", required: true, minLength: 5, unique: true, uniqueMessage: "Ya existe un aprendiz registrado con este número de documento.", placeholder: "1001234567" },
      { name: "telefono", label: "Teléfono", type: "text", required: true, minLength: 7, placeholder: "3001234567" },
      { name: "correo", label: "Correo electrónico", type: "email", required: true, span: 2, placeholder: "aprendiz@example.com" },
      { name: "fechaNacimiento", label: "Fecha de nacimiento", type: "date", required: true },
      { name: "ciudad", label: "Ciudad", type: "text", required: true, minLength: 2, placeholder: "Neiva" },
      {
        name: "estado",
        label: "Estado académico",
        type: "radio",
        required: true,
        span: 2,
        defaultValue: "Activo",
        options: [
          { value: "Activo", label: "Activo" },
          { value: "Inactivo", label: "Inactivo" },
        ],
      },
    ],
    getRelations: (item, store) => {
      const matriculas = store.getMatriculasByAprendiz(item.id);
      return matriculas.map((m) => {
        const curso = store.getCursoForMatricula(m);
        const nota = store.getCalificacionByMatricula(m.id);
        const notaTxt = nota ? ` · Nota ${formatNota(nota.nota)}` : "";
        return {
          entity: "matriculas",
          id: m.id,
          label: `${curso ? curso.nombre : `Curso #${m.cursoId}`} (${m.estado}${notaTxt})`,
        };
      });
    },
  },

  instructores: {
    key: "instructores",
    label: "Instructores",
    singular: "Instructor",
    color: "var(--entity-instructores)",
    title: "Planta de Instructores",
    description: "Docentes técnicos registrados, su especialidad y los cursos asignados a su cargo.",
    createLabel: "Nuevo Instructor",
    searchPlaceholder: "Buscar nombre, doc. o área...",
    statusOptions: [
      { value: "true", label: "Activos" },
      { value: "false", label: "Inactivos" },
    ],
    matchesStatus: (item, filter) => filter === "all" || String(Boolean(item.estado)) === filter,
    searchText: (item) =>
      `${item.id} ${item.documento} ${item.nombres} ${item.apellidos} ${item.especialidad} ${item.correo}`,
    getMetrics: (items, store) => {
      const activos = items.filter((i) => Boolean(i.estado)).length;
      const cursosAsignados = store.data.cursos.length;
      const especialidades = new Set(items.map((i) => i.especialidad).filter(Boolean)).size;
      return [
        { label: "Total instructores", value: items.length },
        { label: "Activos", value: activos, tone: "success" },
        { label: "Especialidades", value: especialidades },
        { label: "Cursos asignados", value: cursosAsignados },
      ];
    },
    columns: [
      {
        key: "documento",
        label: "Documento",
        sortable: true,
        render: (item) => `<span class="cell-primary tabular">${escapeHtml(item.documento)}</span><span class="cell-secondary tabular">ID #${escapeHtml(item.id)}</span>`,
      },
      {
        key: "nombres",
        label: "Instructor",
        sortable: true,
        render: (item) =>
          `<span class="cell-primary">${escapeHtml(`${item.nombres} ${item.apellidos}`)}</span><span class="cell-secondary">${escapeHtml(item.correo)}</span>`,
      },
      {
        key: "especialidad",
        label: "Especialidad",
        sortable: true,
        render: (item) => `<span class="cell-primary">${escapeHtml(item.especialidad)}</span>`,
      },
      {
        key: "cursos",
        label: "Cursos a cargo",
        sortable: false,
        render: (item, store) => {
          const count = store.getCursosByInstructor(item.id).length;
          return `<span class="tabular">${count} ${count === 1 ? "curso" : "cursos"}</span>`;
        },
      },
      {
        key: "estado",
        label: "Estado",
        sortable: true,
        render: (item) =>
          item.estado
            ? renderStatusBadge("Activo", "success")
            : renderStatusBadge("Inactivo", "neutral"),
      },
    ],
    fields: [
      { name: "nombres", label: "Nombres", type: "text", required: true, minLength: 2, placeholder: "Carlos" },
      { name: "apellidos", label: "Apellidos", type: "text", required: true, minLength: 2, placeholder: "Ramírez" },
      { name: "documento", label: "Documento", type: "text", required: true, minLength: 5, unique: true, uniqueMessage: "Ya existe un instructor registrado con este número de documento.", placeholder: "12345678" },
      { name: "especialidad", label: "Especialidad", type: "text", required: true, minLength: 3, placeholder: "Desarrollo de Software" },
      { name: "correo", label: "Correo institucional", type: "email", required: true, span: 2, placeholder: "instructor@example.com" },
      {
        name: "estado",
        label: "Disponibilidad",
        type: "boolean",
        required: true,
        span: 2,
        defaultValue: true,
        options: [
          { value: "true", label: "Activo" },
          { value: "false", label: "Inactivo" },
        ],
      },
    ],
    getRelations: (item, store) =>
      store.getCursosByInstructor(item.id).map((curso) => ({
        entity: "cursos",
        id: curso.id,
        label: `${curso.nombre} (${curso.horas}h)`,
      })),
  },

  cursos: {
    key: "cursos",
    label: "Cursos",
    singular: "Curso",
    color: "var(--entity-cursos)",
    title: "Catálogo de Cursos",
    description: "Cursos formativos, intensidad horaria e instructor responsable asignado.",
    createLabel: "Nuevo Curso",
    searchPlaceholder: "Buscar curso o instructor...",
    statusOptions: [
      { value: "Disponible", label: "Disponible" },
      { value: "En curso", label: "En curso" },
      { value: "Cerrado", label: "Cerrado" },
    ],
    matchesStatus: (item, filter) => filter === "all" || item.estado === filter,
    searchText: (item, store) => {
      const inst = store.getInstructorForCurso(item);
      const instName = inst ? `${inst.nombres} ${inst.apellidos}` : "";
      return `${item.id} ${item.nombre} ${item.descripcion} ${instName}`;
    },
    getMetrics: (items, store) => {
      const disponibles = items.filter((c) => c.estado === "Disponible").length;
      const totalHoras = items.reduce((sum, c) => sum + Number(c.horas || 0), 0);
      const totalMatriculas = store.data.matriculas.length;
      return [
        { label: "Total cursos", value: items.length },
        { label: "Disponibles", value: disponibles, tone: "success" },
        { label: "Carga horaria total", value: `${totalHoras} h` },
        { label: "Matrículas asociadas", value: totalMatriculas },
      ];
    },
    columns: [
      {
        key: "nombre",
        label: "Curso",
        sortable: true,
        render: (item) =>
          `<span class="cell-primary">${escapeHtml(item.nombre)}</span><span class="cell-secondary">${escapeHtml(item.descripcion)}</span>`,
      },
      {
        key: "instructorId",
        label: "Instructor",
        sortable: true,
        sortValue: (item, store) => {
          const inst = store.getInstructorForCurso(item);
          return inst ? `${inst.nombres} ${inst.apellidos}` : String(item.instructorId);
        },
        render: (item, store) => {
          const inst = store.getInstructorForCurso(item);
          if (!inst) {
            return `<span class="badge badge-warning">Sin asignar (#${escapeHtml(item.instructorId)})</span>`;
          }
          return `<button type="button" class="relation-chip" data-jump-entity="instructores" data-jump-id="${escapeHtml(inst.id)}">${escapeHtml(`${inst.nombres} ${inst.apellidos}`)}</button>`;
        },
      },
      {
        key: "horas",
        label: "Intensidad",
        sortable: true,
        render: (item) => renderMeter(item.horas, 80, `${item.horas} horas`),
      },
      {
        key: "estado",
        label: "Estado",
        sortable: true,
        render: (item) => {
          const tone = item.estado === "Disponible" ? "success" : item.estado === "En curso" ? "warning" : "neutral";
          return renderStatusBadge(item.estado, tone);
        },
      },
    ],
    fields: [
      { name: "nombre", label: "Nombre del curso", type: "text", required: true, minLength: 3, span: 2, placeholder: "Fundamentos de Java" },
      { name: "horas", label: "Intensidad horaria", type: "number", required: true, min: 4, max: 500, placeholder: "60" },
      {
        name: "estado",
        label: "Estado del curso",
        type: "select",
        required: true,
        defaultValue: "Disponible",
        options: [
          { value: "Disponible", label: "Disponible" },
          { value: "En curso", label: "En curso" },
          { value: "Cerrado", label: "Cerrado" },
        ],
      },
      {
        name: "instructorId",
        label: "Instructor responsable",
        type: "fk",
        targetEntity: "instructores",
        required: true,
        span: 2,
        getOptions: (store) =>
          store.data.instructores.map((i) => ({
            value: String(i.id),
            label: `${i.nombres} ${i.apellidos} — ${i.especialidad}`,
          })),
      },
      { name: "descripcion", label: "Descripción", type: "textarea", required: true, minLength: 6, span: 2, placeholder: "Objetivo y alcance del curso..." },
    ],
    getRelations: (item, store) => {
      const links = [];
      const inst = store.getInstructorForCurso(item);
      if (inst) {
        links.push({
          entity: "instructores",
          id: inst.id,
          label: `Instructor: ${inst.nombres} ${inst.apellidos}`,
        });
      }
      store.getMatriculasByCurso(item.id).forEach((m) => {
        const apr = store.getAprendizForMatricula(m);
        links.push({
          entity: "matriculas",
          id: m.id,
          label: `Matrícula #${m.id}: ${apr ? `${apr.nombres} ${apr.apellidos}` : `Aprendiz #${m.aprendizId}`}`,
        });
      });
      return links;
    },
  },

  matriculas: {
    key: "matriculas",
    label: "Matrículas",
    singular: "Matrícula",
    color: "var(--entity-matriculas)",
    title: "Registro de Matrículas",
    description: "Inscripciones activas y retiradas que conectan aprendices con cada curso.",
    createLabel: "Nueva Matrícula",
    searchPlaceholder: "Buscar aprendiz, curso o fecha...",
    statusOptions: [
      { value: "Matriculado", label: "Matriculados" },
      { value: "Finalizado", label: "Finalizados" },
      { value: "Retirado", label: "Retirados" },
    ],
    matchesStatus: (item, filter) => filter === "all" || item.estado === filter,
    searchText: (item, store) => {
      const apr = store.getAprendizForMatricula(item);
      const cur = store.getCursoForMatricula(item);
      return `${item.id} ${item.fechaMatricula} ${item.estado} ${apr ? `${apr.nombres} ${apr.apellidos} ${apr.documento}` : ""} ${cur ? cur.nombre : ""}`;
    },
    getMetrics: (items, store) => {
      const activas = items.filter((m) => m.estado === "Matriculado").length;
      const retiradas = items.filter((m) => m.estado === "Retirado").length;
      const calificadas = items.filter((m) => store.getCalificacionByMatricula(m.id)).length;
      return [
        { label: "Total matrículas", value: items.length },
        { label: "Matriculados", value: activas, tone: "success" },
        { label: "Con calificación", value: calificadas },
        { label: "Retirados", value: retiradas, tone: retiradas > 0 ? "warning" : "default" },
      ];
    },
    columns: [
      {
        key: "id",
        label: "Matrícula",
        sortable: true,
        render: (item) => `<span class="cell-primary tabular">#${escapeHtml(item.id)}</span>`,
      },
      {
        key: "aprendizId",
        label: "Aprendiz",
        sortable: true,
        sortValue: (item, store) => {
          const apr = store.getAprendizForMatricula(item);
          return apr ? `${apr.nombres} ${apr.apellidos}` : String(item.aprendizId);
        },
        render: (item, store) => {
          const apr = store.getAprendizForMatricula(item);
          if (!apr) return `<span class="badge badge-warning">Aprendiz #${escapeHtml(item.aprendizId)}</span>`;
          return `<button type="button" class="relation-chip" data-jump-entity="aprendices" data-jump-id="${escapeHtml(apr.id)}">${escapeHtml(`${apr.nombres} ${apr.apellidos}`)}</button>`;
        },
      },
      {
        key: "cursoId",
        label: "Curso",
        sortable: true,
        sortValue: (item, store) => {
          const cur = store.getCursoForMatricula(item);
          return cur ? cur.nombre : String(item.cursoId);
        },
        render: (item, store) => {
          const cur = store.getCursoForMatricula(item);
          if (!cur) return `<span class="badge badge-warning">Curso #${escapeHtml(item.cursoId)}</span>`;
          return `<button type="button" class="relation-chip" data-jump-entity="cursos" data-jump-id="${escapeHtml(cur.id)}">${escapeHtml(cur.nombre)}</button>`;
        },
      },
      {
        key: "fechaMatricula",
        label: "Fecha",
        sortable: true,
        render: (item) => `<span class="tabular">${escapeHtml(formatDate(item.fechaMatricula))}</span>`,
      },
      {
        key: "estado",
        label: "Estado",
        sortable: true,
        render: (item) => {
          const tone =
            item.estado === "Matriculado" ? "success" : item.estado === "Retirado" ? "danger" : "neutral";
          return renderStatusBadge(item.estado, tone);
        },
      },
    ],
    fields: [
      {
        name: "aprendizId",
        label: "Aprendiz",
        type: "fk",
        targetEntity: "aprendices",
        required: true,
        span: 2,
        getOptions: (store) =>
          store.data.aprendices.map((a) => ({
            value: String(a.id),
            label: `${a.nombres} ${a.apellidos} (${a.documento})`,
          })),
      },
      {
        name: "cursoId",
        label: "Curso",
        type: "fk",
        targetEntity: "cursos",
        required: true,
        span: 2,
        getOptions: (store) =>
          store.data.cursos.map((c) => ({
            value: String(c.id),
            label: `${c.nombre} (${c.horas}h)`,
          })),
      },
      {
        name: "fechaMatricula",
        label: "Fecha de matrícula",
        type: "date",
        required: true,
        defaultValue: () => new Date().toISOString().slice(0, 10),
      },
      {
        name: "estado",
        label: "Estado de matrícula",
        type: "select",
        required: true,
        defaultValue: "Matriculado",
        options: [
          { value: "Matriculado", label: "Matriculado" },
          { value: "Finalizado", label: "Finalizado" },
          { value: "Retirado", label: "Retirado" },
        ],
      },
    ],
    getRelations: (item, store) => {
      const links = [];
      const apr = store.getAprendizForMatricula(item);
      const cur = store.getCursoForMatricula(item);
      const cal = store.getCalificacionByMatricula(item.id);
      if (apr) links.push({ entity: "aprendices", id: apr.id, label: `Aprendiz: ${apr.nombres} ${apr.apellidos}` });
      if (cur) links.push({ entity: "cursos", id: cur.id, label: `Curso: ${cur.nombre}` });
      if (cal) links.push({ entity: "calificaciones", id: cal.id, label: `Nota registrada: ${formatNota(cal.nota)}` });
      return links;
    },
  },

  calificaciones: {
    key: "calificaciones",
    label: "Calificaciones",
    singular: "Calificación",
    color: "var(--entity-calificaciones)",
    title: "Calificaciones y Desempeño",
    description: "Evaluaciones numéricas (0.0 a 5.0) asociadas a cada matrícula con observaciones docentes.",
    createLabel: "Nueva Calificación",
    searchPlaceholder: "Buscar aprendiz, curso o nota...",
    statusOptions: [
      { value: "aprobada", label: "Aprobadas (>= 3.0)" },
      { value: "refuerzo", label: "Requiere refuerzo (< 3.0)" },
    ],
    matchesStatus: (item, filter) => {
      if (filter === "all") return true;
      const nota = Number(item.nota);
      return filter === "aprobada" ? nota >= 3.0 : nota < 3.0;
    },
    searchText: (item, store) => {
      const mat = store.getMatriculaForCalificacion(item);
      const apr = mat ? store.getAprendizForMatricula(mat) : null;
      const cur = mat ? store.getCursoForMatricula(mat) : null;
      return `${item.id} ${item.nota} ${item.observacion} ${item.fecha} ${apr ? `${apr.nombres} ${apr.apellidos}` : ""} ${cur ? cur.nombre : ""}`;
    },
    getMetrics: (items) => {
      const notas = items.map((c) => Number(c.nota)).filter((n) => !Number.isNaN(n));
      const aprobadas = notas.filter((n) => n >= 3.0).length;
      const refuerzo = notas.filter((n) => n < 3.0).length;
      const avg = notas.length ? (notas.reduce((a, b) => a + b, 0) / notas.length).toFixed(1) : "—";
      return [
        { label: "Total notas", value: items.length },
        { label: "Promedio", value: `${avg} / 5.0` },
        { label: "Aprobadas", value: aprobadas, tone: "success" },
        { label: "En refuerzo", value: refuerzo, tone: refuerzo > 0 ? "warning" : "default" },
      ];
    },
    rowClass: (item) => (Number(item.nota) < 3.0 ? "is-low-grade" : ""),
    columns: [
      {
        key: "matriculaId",
        label: "Matrícula",
        sortable: true,
        render: (item, store) => {
          const mat = store.getMatriculaForCalificacion(item);
          if (!mat) return `<span class="badge badge-warning">Matrícula #${escapeHtml(item.matriculaId)}</span>`;
          return `<button type="button" class="relation-chip tabular" data-jump-entity="matriculas" data-jump-id="${escapeHtml(mat.id)}">Matrícula #${escapeHtml(mat.id)}</button>`;
        },
      },
      {
        key: "contexto",
        label: "Aprendiz y curso",
        sortable: false,
        render: (item, store) => {
          const mat = store.getMatriculaForCalificacion(item);
          const apr = mat ? store.getAprendizForMatricula(mat) : null;
          const cur = mat ? store.getCursoForMatricula(mat) : null;
          const aprLabel = apr ? `${apr.nombres} ${apr.apellidos}` : "Aprendiz desconocido";
          const curLabel = cur ? cur.nombre : "Curso desconocido";
          return `<span class="cell-primary">${escapeHtml(aprLabel)}</span><span class="cell-secondary">${escapeHtml(curLabel)}</span>`;
        },
      },
      {
        key: "nota",
        label: "Nota",
        sortable: true,
        render: (item) => {
          const n = Number(item.nota);
          const tone = n >= 3.5 ? "success" : n >= 3.0 ? "warn" : "danger";
          const meter = renderMeter(n, 5, `${formatNota(n)} / 5.0`, tone);
          if (n < 3.0) {
            return `<div class="grade-highlight-cell">${meter}<span class="badge badge-danger">Bajo desempeño (&lt; 3.0)</span></div>`;
          }
          return meter;
        },
      },
      {
        key: "observacion",
        label: "Observación",
        sortable: true,
        render: (item) => `<span>${escapeHtml(item.observacion)}</span>`,
      },
      {
        key: "fecha",
        label: "Fecha",
        sortable: true,
        render: (item) => `<span class="tabular">${escapeHtml(formatDate(item.fecha))}</span>`,
      },
    ],
    fields: [
      {
        name: "matriculaId",
        label: "Matrícula asociada",
        type: "fk",
        targetEntity: "matriculas",
        required: true,
        span: 2,
        getOptions: (store) =>
          store.data.matriculas.map((m) => {
            const apr = store.getAprendizForMatricula(m);
            const cur = store.getCursoForMatricula(m);
            const aprName = apr ? `${apr.nombres} ${apr.apellidos}` : `Aprendiz #${m.aprendizId}`;
            const curName = cur ? cur.nombre : `Curso #${m.cursoId}`;
            return {
              value: String(m.id),
              label: `#${m.id} · ${aprName} — ${curName}`,
            };
          }),
      },
      {
        name: "nota",
        label: "Nota (0.0 a 5.0)",
        type: "number",
        required: true,
        min: 0,
        max: 5,
        step: "0.1",
        help: "Se aprueba desde 3.0 en adelante.",
        placeholder: "4.5",
      },
      {
        name: "fecha",
        label: "Fecha de evaluación",
        type: "date",
        required: true,
        defaultValue: () => new Date().toISOString().slice(0, 10),
      },
      {
        name: "observacion",
        label: "Observación docente",
        type: "textarea",
        required: true,
        minLength: 3,
        span: 2,
        placeholder: "Excelente desempeño en las entregas del módulo...",
      },
    ],
    getRelations: (item, store) => {
      const links = [];
      const mat = store.getMatriculaForCalificacion(item);
      if (mat) {
        links.push({ entity: "matriculas", id: mat.id, label: `Matrícula #${mat.id} (${mat.estado})` });
        const apr = store.getAprendizForMatricula(mat);
        const cur = store.getCursoForMatricula(mat);
        if (apr) links.push({ entity: "aprendices", id: apr.id, label: `Aprendiz: ${apr.nombres} ${apr.apellidos}` });
        if (cur) links.push({ entity: "cursos", id: cur.id, label: `Curso: ${cur.nombre}` });
      }
      return links;
    },
  },
};
