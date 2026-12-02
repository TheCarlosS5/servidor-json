---
version: 1
slug: "public-index-html"
primary_target: "public/index.html"
related_targets: []
---

# Surface Brief — Gestión Académica SENA ADSO

- **Scope & Mode:** `operate` — Single-page relational CRUD web application (`public/index.html`) served via `json-server -s ./public message.json`.
- **Audience & Task:** SENA ADSO developer/student and instructors inspecting, creating, editing, searching, and deleting records across all 6 entities (`programas`, `aprendices`, `instructores`, `cursos`, `matriculas`, `calificaciones`) with live relational resolution.

## Direction contract

- **THESIS:** Un espacio operativo de taller técnico con jerarquía clara y relaciones legibles al instante, rechazando el panel SaaS genérico azul/gris y las tablas crudas de IDs numéricos.
- **OWN-WORLD:** Barra lateral carbón (`#1F2421`) con puntos codificados por entidad y contadores reales; lienzo piedra cálido (`#FAF8F5`) con tarjetas de superficie blanca (`#FFFFFF`), bordes arena (`#E4DDD2`), acento primario terracota (`#C85A32`), éxito/activo esmeralda (`#1E6B52`) y alertas ocre (`#B87A14`). Tipografía `Onest` con numerales tabulares y controles de radio `10px`.
- **STORY:** El usuario identifica inmediatamente las 6 tablas en la barra lateral, ve resúmenes numéricos útiles, filtra o selecciona cualquier registro y lo crea o edita en el panel contextual derecho viendo sus vínculos reales (ej. nombre del instructor o aprendiz y notas asociadas) sin perder la vista de la tabla.
- **FIRST VIEWPORT:** En escritorio (1440×900), barra lateral fija de `264px` (`aside.sidebar`) con marca, navegación de 6 entidades y estado del servidor; área principal (`main.workspace`) con encabezado de entidad, barra de búsqueda/filtro + botón primario `+ Nuevo [Entidad]` (`#btn-create`), tira compacta de 4 métricas vivas y grilla de 2 columnas (`1fr` tabla relacional a la izquierda, `380px` panel lateral contextual de formulario/detalle a la derecha).
- **FORM:** Cartelera Académica de Taller (Candidate 3 of 7), seed:8b36436d8011314f. Raises aplicados: codificación cromática por entidad y decodificación de IDs foráneos (Saville), panel lateral inmediato sin modales pesados (Feed), chips planos de alto contraste (Zoo), barras geométricas proporcionales de horas y notas (Labanotation).
- **SIGNATURE INTERACTION:** Panel lateral contextual dual (inspección relacional + formulario de creación/edición en vivo) con saltos cruzados entre entidades vinculadas, más confirmación en línea no destructiva para eliminar y toasts de respuesta REST real.
- **FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
