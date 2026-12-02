# SENA ADSO · Gestión Académica (Capa de Cliente REST + JSON Server)

Aplicación web de capa de cliente (Frontend) construida en **HTML5**, **CSS3 (Material Design 3 Expressive)** y **JavaScript modular (ES6)** que consume una API REST simulada mediante `json-server`, manteniendo separación estricta entre presentación, estado/lógica de interfaz y comunicación HTTP (`fetch`).

> **Nota sobre persistencia (`db.json` / `message.json`):** En este proyecto el archivo [`message.json`](./message.json) actúa como base de datos JSON Server (equivalente a `db.json` en la guía) con las 6 colecciones: `programas`, `aprendices`, `instructores`, `cursos`, `matriculas` y `calificaciones`.

---

## 1. Estructura Modular del Proyecto

```text
.
├── package.json                  # Script de arranque json-server en puerto 3000
├── message.json                  # Persistencia JSON Server (6 colecciones)
├── DESIGN.md                     # Guía del sistema visual Material Design 3 Expressive
├── .gitignore                    # Exclusión de node_modules, logs y archivos del sistema
├── README.md                     # Documentación y evidencias de ejecución
└── public/                       # Capa de Cliente (servida como estáticos por json-server)
    ├── index.html                # Vista / estructura semántica HTML
    ├── css/
    │   ├── tokens.css            # Tokens HCT (Violeta M3E, Esmeralda SENA, Coral) + modo oscuro
    │   ├── base.css              # Reset y tipografía local (Lexend + Onest)
    │   ├── layout.css            # Navigation Rail adaptativo y rejilla responsive
    │   └── components.css        # Tabla, tarjetas bento, modal centrado, menú y alertas HTTP
    └── js/
        ├── api/
        │   └── client.js         # Módulo dedicado exclusivamente a peticiones fetch y códigos HTTP
        ├── config/
        │   └── entities.js       # Definición declarativa de columnas, relaciones y validaciones
        ├── state/
        │   └── store.js          # Estado central, caché relacional y coordinación con apiClient
        ├── utils/
        │   ├── formatters.js     # Formateo seguro de fechas, notas y sanitización HTML
        │   ├── validators.js     # Validación de campos obligatorios y documentos/códigos duplicados
        │   └── icons.js          # Iconos SVG inline
        ├── components/
        │   ├── sidebar.js        # Navigation Rail, estado HTTP activo y acceso a Oferta Académica
        │   ├── metrics.js        # Métricas resumen dinámicas por módulo
        │   ├── tableView.js      # Listado, ordenamiento, alternar PATCH y resaltado de notas < 3.0
        │   ├── ofertaView.js     # Consulta combinada de programas vigentes y cursos disponibles
        │   ├── editorPanel.js    # Modal centrado para creación (POST) y edición (PATCH)
        │   └── toast.js          # Snackbars con retroalimentación HTTP (200 OK, 201 Created, 404)
        └── app.js                # Orquestación de eventos de UI y ciclo de renderizado
```

---

## 2. Cómo Levantar el Servidor y Ejecutar el Cliente

### Requisitos previos
- **Node.js** (v18 o superior recomendado) y **npm**.

### Pasos de ejecución
1. Instalar dependencias (si aún no existe `node_modules/`):
   ```bash
   npm install
   ```
2. Iniciar `json-server` **en modo primer plano** en el puerto `3000` apuntando a `message.json`:
   ```bash
   npm start
   ```
   *(Ejecuta `json-server -s ./public message.json --port 3000` para observar en la consola cada petición `GET`, `POST`, `PATCH`, `DELETE` y `404` en tiempo real).*
3. Abrir en el navegador:
   ```text
   http://localhost:3000
   ```

---

## 3. Requerimientos Funcionales Implementados

### Fase 2 · Módulos de la Interfaz de Cliente
- **Gestión de Aprendices — Consulta (`GET /aprendices`):** Tabla con documento, nombre completo, correo, ciudad, matrículas vinculadas y estado actual.
- **Registro de Aprendices — Creación (`POST /aprendices`):** Formulario modal centrado con validación previa en cliente (`validators.js`) que bloquea el envío si el número de documento ya existe en la colección.
- **Actualización de Estado — Modificación (`PATCH /aprendices/:id`):** Botón interactivo en cada fila dentro de la columna **Estado (PATCH)** para alternar directamente entre `Activo` e `Inactivo` con persistencia inmediata en `message.json`.
- **Eliminación de Registros — Borrado (`DELETE /aprendices/:id`):** Acción por fila y dentro del modal con diálogo de confirmación previa (`role="alertdialog"`) que advierte cuando el registro tiene vínculos activos.
- **Oferta Académica — Consulta combinada (`GET /programas` y `GET /cursos`):** Vista dedicada **Oferta Académica** en el menú lateral para visualizar en un solo lugar los programas vigentes (con duración en meses) y los cursos disponibles (con intensidad horaria).
- **Proceso de Matrícula — Creación (`POST /matriculas`):** Formulario modal con listas desplegables (`<select>`) alimentadas dinámicamente desde `aprendices` y `cursos`.
- **Historial de Notas (`GET /calificaciones`):** Listado con observaciones docentes que resalta visualmente toda fila e indicador con nota **inferior a `3.0`** (tinte de error, borde lateral y etiqueta `Bajo desempeño (< 3.0)`).

### Fase 3 · Protocolo HTTP y Manejo de Errores
- **Retroalimentación con códigos de estado:** El módulo `public/js/api/client.js` captura el código y texto HTTP real del servidor (`GET · 200 OK`, `POST · 201 Created`, `PATCH · 200 OK`, `DELETE · 200 OK`), mostrándolo tanto en notificaciones tipo Snackbar como en el indicador de estado del servidor en la barra lateral.
- **Prueba controlada `404 Not Found`:** El botón **Probar 404** en el panel lateral lanza una petición real `GET /<recurso>/999999-inexistente` hacia `json-server`, captura el código `404 Not Found` sin bloquear la aplicación y presenta una alerta amigable descartable (`#http-alert-region`) además de quedar registrada la traza `404` en consola del servidor.

---

## 4. Evidencias de Ejecución y Persistencia

> **Para completar antes de entregar el repositorio:** Ejecuta `npm start` en una terminal visible junto al navegador en `http://localhost:3000`, realiza un registro, un cambio de estado (`PATCH`), una prueba `404` y guarda las capturas aquí:

- **Ejecución simultánea (Navegador + Logs `200 OK` / `201 Created` / `404 Not Found` en consola):**
  - *Agregar captura: `docs/evidencia-consola-navegador.png`*
- **Persistencia verificada en [`message.json`](./message.json):**
  - Los cambios realizados desde la web (`POST`, `PATCH`, `DELETE`) se escriben directamente en [`message.json`](./message.json) mediante `json-server`.
