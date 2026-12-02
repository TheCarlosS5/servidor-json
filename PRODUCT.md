# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

HTML, CSS, and modular ES6 JavaScript with a clean technical folder structure inside `public/` (`css/`, `js/api/`, `js/components/`, `js/views/`, `js/state/`, `js/utils/`), served alongside the REST API via `json-server -s ./public message.json`.

## Users

SENA ADSO student/developer presenting an academic full-stack CRUD practice project, evaluated in desktop and laptop browsers by instructors or peers acting as academic coordinators.

## Product Purpose

Provide a clean, visually striking, full-featured CRUD web application backed by `message.json` and `json-server` to inspect, create, edit, filter, and delete records across all six academic entities (`programas`, `aprendices`, `instructores`, `cursos`, `matriculas`, `calificaciones`) while resolving real relational links between them.

## Positioning

Instead of six disconnected raw JSON tables or generic admin templates, this interface presents relational academic records in human-readable form—resolving instructor names on courses, apprentice and course labels on enrollments, and enrollment context on grades—so every create, update, and delete operation feels immediate, safe, and coherent.

## Operating Context

Run locally in Node.js with `json-server` (`v1.0.0-beta.15`) against `message.json`. Used during academic demonstrations on desktop/laptop screens and verified across responsive viewports.

## Capabilities and Constraints

- Full CRUD (`GET`, `POST`, `PATCH`/`PUT`, `DELETE`) for all 6 collections in `message.json`: `programas`, `aprendices`, `instructores`, `cursos`, `matriculas`, `calificaciones`.
- Relational lookups and human-readable display for foreign keys (`cursos.instructorId` -> `instructores`, `matriculas.aprendizId` -> `aprendices`, `matriculas.cursoId` -> `cursos`, `calificaciones.matriculaId` -> `matriculas`).
- Pure HTML, CSS, and modular JavaScript (ES modules) with no bundler required; clean technical folder organization.
- Must preserve `message.json` schema and field types (including string IDs, numeric foreign keys/hours/duration/grades, booleans on `programas.estado` and `instructores.estado`, and Spanish status strings on `aprendices`, `cursos`, `matriculas`).
- Interactive search, filtering, validation, confirmation before delete, toast feedback, loading/empty/error states, and Spanish UI copy matching the domain.

## Evidence on Hand

- `message.json` with seeded SENA academic records (2 programas, 3 aprendices, 2 instructores, 3 cursos, 4 matriculas, 3 calificaciones).
- `package.json` with `json-server@^1.0.0-beta.15`.

## Product Principles

1. **Relational clarity over raw IDs**: Always translate numeric foreign keys into readable names and badges while keeping IDs inspectable.
2. **Immediate, honest feedback**: Every REST mutation reflects real server state, with inline validation, loading indicators, and clear error recovery.
3. **Calm operational precision**: High scannability, consistent component behavior across all six entities, and zero decorative clutter.
4. **Technical modularity**: Clean separation between API transport, state cache, reusable UI primitives, and entity views.
