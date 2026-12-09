---
version: 2
slug: "public-index-html"
primary_target: "public/index.html"
related_targets: []
---

# Surface Brief — Gestión Académica SENA ADSO (M3E)

- **Scope & Mode:** `operate` — Single-page relational CRUD web application (`public/index.html`) served by the native Node.js REST server in `server/index.js` against `message.json`.
- **Audience & Task:** SENA ADSO developer/student and instructors inspecting, creating, editing, searching, filtering, sorting, and deleting records across all 6 entities (`programas`, `aprendices`, `instructores`, `cursos`, `matriculas`, `calificaciones`) plus the combined `Oferta Académica` view with live relational resolution.

## Direction contract

- **THESIS:** Espacio operativo Material Design 3 Expressive con jerarquía tonal clara, relaciones académicas legibles al instante y accesibilidad completa de teclado y móvil.
- **OWN-WORLD:** Navigation Rail colapsable (`236px` / `92px`, `surface-container`), 8 paletas HCT claro/oscuro (por defecto `Violeta M3E` `#562FFF`, incluyendo `Esmeralda SENA` `#006D38`), tipografía local `Lexend` + `Onest` con numerales tabulares sin quiebre y escala de formas M3E de 10 pasos con redondez óptica anidada sin tarjetas doblemente bordeadas.
- **STORY:** El usuario identifica inmediatamente las 6 tablas + `Oferta Académica` en el Navigation Rail, inspecciona 4 métricas vivas (con 1 tarjeta hero y 1 terciaria), filtra, ordena o alterna estados en 1 clic, y crea o edita registros en un diálogo modal centrado con validación compartida front/back, ID copiable, saltos cruzados entre entidades y resguardo de cambios sin guardar.
- **FIRST VIEWPORT:** En escritorio (1440×900), Navigation Rail fijo de `236px` con marca ADSO, Extended FAB, 6 entidades + `Oferta Académica` y estado REST; área principal con `<h1>` de entidad, barra de búsqueda, selector de paleta y tema, barra de chips de filtro + contador `Mostrando X de Y`, y `.content-pane` unificado con tira de 4 métricas bento y tabla relacional a ancho completo.
- **SIGNATURE INTERACTION:** Diálogo modal centrado M3E con focus trap, validación inline compartida cliente/servidor, saltos cruzados entre registros relacionados, confirmación inline de cambios sin guardar y diálogo de borrado con enlaces clicables a dependencias bloqueantes.
- **FINISH:** Verificado con `npm test`, `impeccable detect` (exit code 0 sin hallazgos), contraste WCAG AA en las 16 combinaciones de paleta/tema y batería E2E + Break-UI en Chromium real (320px a 1440px).
