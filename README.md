# SENA ADSO · Gestión Académica

Aplicación web de capa de cliente (Frontend) construida en **HTML5**, **CSS3 (Material Design 3 Expressive)** y **JavaScript modular (ES6)** que consume una API REST en Node.js, manteniendo separación estricta entre presentación, estado/lógica de interfaz y comunicación HTTP (`fetch`).

> **Nota sobre persistencia (`db.json` / `message.json`):** En este proyecto el archivo [`message.json`](./message.json) actúa como base de datos de la API (equivalente a `db.json` en la guía) con las 6 colecciones: `programas`, `aprendices`, `instructores`, `cursos`, `matriculas` y `calificaciones`.

---

## 1. Estructura Modular del Proyecto

```text
.
├── package.json                  # Script de arranque de Node.js en puerto 3000
├── message.json                  # Persistencia JSON (6 colecciones)
├── server/                       # Rutas HTTP, validación y escritura en message.json
├── test/                         # Pruebas de integración de la API
├── DESIGN.md                     # Guía del sistema visual Material Design 3 Expressive
├── .gitignore                    # Exclusión de node_modules, logs y archivos del sistema
├── README.md                     # Documentación y evidencias de ejecución
└── public/                       # Capa de Cliente (archivos estáticos servidos por Node.js)
    ├── index.html                # Vista / estructura semántica HTML
    ├── css/
    │   ├── tokens.css            # 8 paletas HCT M3E (claro y oscuro) + tokens de forma/motion
    │   ├── base.css              # Reset y tipografía local (Lexend + Onest)
    │   ├── layout.css            # Navigation Rail adaptativo y rejilla responsive
    │   └── components.css        # Tabla, tarjetas bento, modal centrado, menú y alertas HTTP
    └── js/
        ├── api/
        │   └── client.js         # Módulo dedicado exclusivamente a peticiones fetch y códigos HTTP
        ├── config/
        │   ├── entities.js       # Configuración de vistas y columnas
        │   └── schema.js         # Campos, límites, opciones y relaciones compartidos
        ├── state/
        │   └── store.js          # Estado central, caché relacional y coordinación con apiClient
        ├── utils/
        │   ├── formatters.js     # Formateo seguro de fechas, notas y sanitización HTML
        │   ├── validators.js     # Validación compartida de campos y relaciones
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

Se requiere **Node.js 18 o superior**. La API y el frontend no necesitan dependencias externas.

1. Ejecuta `npm start` en la raíz del proyecto.
2. Abre [http://localhost:3000](http://localhost:3000).
3. Ejecuta `npm test` para verificar la API con datos de prueba temporales.

La consola registra método, ruta y estado HTTP. La aplicación se ejecuta en la interfaz local y admite un puerto distinto mediante la variable `PORT`.

---

## 3. Requerimientos Funcionales Implementados

### Fase 2 · Módulos de la Interfaz de Cliente
- **Gestión de Aprendices — Consulta (`GET /aprendices`):** Tabla con documento, nombre completo, correo, ciudad, matrículas vinculadas y estado actual.
- **Registro de Aprendices — Creación (`POST /aprendices`):** Formulario modal centrado con validación previa en cliente (`validators.js`) y en el servidor, que bloquea documentos o correos duplicados dentro de la colección.
- **Actualización de Estado — Modificación (`PATCH /aprendices/:id`):** Botón interactivo en la columna **Estado** para alternar entre `Activo` e `Inactivo` con persistencia inmediata en `message.json`.
- **Eliminación de Registros — Borrado (`DELETE /aprendices/:id`):** Acción por fila y dentro del modal con diálogo de confirmación previa (`role="alertdialog"`) que bloquea la eliminación si hay registros vinculados.
- **Oferta Académica — Consulta combinada (`GET /programas` y `GET /cursos`):** Vista dedicada **Oferta Académica** en el menú lateral para visualizar en un solo lugar los programas vigentes (con duración en meses) y los cursos disponibles (con intensidad horaria).
- **Proceso de Matrícula — Creación (`POST /matriculas`):** Formulario modal con listas desplegables (`<select>`) alimentadas dinámicamente desde `aprendices` y `cursos`.
- **Historial de Notas (`GET /calificaciones`):** Listado con observaciones docentes que resalta visualmente toda fila e indicador con nota **inferior a `3.0`** (tinte de error, borde lateral y etiqueta `Bajo desempeño (< 3.0)`).

### Fase 3 · Protocolo HTTP y Manejo de Errores
- **Retroalimentación con códigos de estado:** El módulo `public/js/api/client.js` captura el código y texto HTTP real del servidor (`GET · 200 OK`, `POST · 201 Created`, `PATCH · 200 OK`, `DELETE · 200 OK`), mostrándolo tanto en notificaciones tipo Snackbar como en el indicador de estado del servidor en la barra lateral.
- **Prueba controlada `404 Not Found`:** El botón **Probar 404** en el panel lateral lanza una petición real `GET /<recurso>/999999-inexistente` hacia la API, captura el código `404 Not Found` sin bloquear la aplicación y presenta una alerta amigable descartable (`#http-alert-region`) además de quedar registrada la traza `404` en consola del servidor.

---

## 4. Validaciones y relaciones

- Los seis recursos admiten `GET /recurso`, `GET /recurso/:id`, `POST /recurso`, `PATCH /recurso/:id`, `PUT /recurso/:id` y `DELETE /recurso/:id`. `PATCH` modifica los campos enviados y `PUT` exige un registro completo.
- Cada campo tiene un tipo, formato, rango, longitud u opciones permitidas. Los códigos de programa aceptan de 2 a 20 dígitos y conservan los ceros iniciales. Los nombres y apellidos admiten hasta 60 caracteres, los títulos hasta 120 y las descripciones u observaciones hasta 1000.
- La duración admite de 1 a 48 meses, la intensidad de 4 a 500 horas, ambas en enteros, y la nota de 0 a 5 con un decimal como máximo.
- La práctica admite edades cumplidas de 14 a 120 años. Al corregir una fecha de nacimiento se comprueba también la edad mínima en cada matrícula existente. Las matrículas nuevas reciben la fecha de hoy en hora de Colombia y las anteriores conservan la que ya tienen. La fecha de evaluación debe estar entre la de su matrícula y hoy.
- Se admite una matrícula por pareja aprendiz-curso y una nota por matrícula. Se bloquea la eliminación de registros con dependientes. Una vez guardados, quedan fijos la fecha, el aprendiz y el curso de una matrícula y la matrícula asociada a una nota.
- Una matrícula nueva empieza en estado Matriculado. Para matricular o reactivar, se requiere un aprendiz activo y un curso disponible con instructor activo. Una matrícula retirada no admite una nueva calificación.
- La API rechaza JSON inválido o campos desconocidos con `400`, conflictos de duplicados o dependencias con `409`, cuerpos de más de 16 KiB con `413`, formatos de cuerpo incorrectos con `415` y campos inválidos con `422`. Los errores de campo incluyen un objeto `fields`. Las escrituras se aplican una por una y reemplazan el archivo completo mediante una operación atómica.

### Recuperación de datos

En la copia de trabajo original había registros de texto fuera de límite y matrículas que apuntaban a aprendices ausentes. Los registros afectados y las notas que dependían de esas matrículas quedaron en `data-recovery.local.json`, un archivo local que Git ignora. Para recuperar una fila, primero corrige sus campos o recupera el registro de origen. El servidor valida la integridad de `message.json` al iniciar.

---

## 5. Evidencias de Ejecución y Persistencia

### Ejecución simultánea (Cliente Web + Logs HTTP en Consola)
Se verificó en tiempo real la comunicación entre la capa de cliente y el servidor (`GET 200`, `POST 201 Created`, `PATCH 200 OK`, consulta controlada `GET .../999999-inexistente -> 404 Not Found` y `DELETE 200 OK`), reflejando los cambios directamente sobre [`message.json`](./message.json):

![Ejecución simultánea del cliente web y consola del servidor](./docs/evidencias/01-ejecucion-simultanea.png)

### Sistema Visual Material Design 3 Expressive (8 Paletas HCT, Onda Radial y Logo ADSO)
Selector desplegable con 8 paletas calibradas en espacio HCT, logotipo SVG artesanal y transición circular tipo onda al alternar tema claro/oscuro o color:

![Selector de 8 paletas M3E y nuevo logotipo](./docs/evidencias/02-paletas-m3e-y-logo.png)

### Oferta Académica y Modo Oscuro (`Turquesa Cyber`)
Consulta combinada de programas vigentes (duración en meses) y cursos disponibles (intensidad horaria):

![Oferta Académica en modo oscuro Turquesa Cyber](./docs/evidencias/03-oferta-academica-dark.png)

### Vista Móvil Adaptativa (`390×844`)
Diseño responsivo con navegación lateral adaptativa, tarjetas apiladas sin recorte horizontal y FAB inferior derecho:

![Vista móvil adaptativa de Directorio de Aprendices](./docs/evidencias/04-vista-movil.png)

### Persistencia verificada en [`message.json`](./message.json)
Los registros creados, actualizados (`PATCH`) y eliminados (`DELETE`) desde la interfaz web quedan almacenados mediante escritura atómica en [`message.json`](./message.json) al cierre de cada petición exitosa.
