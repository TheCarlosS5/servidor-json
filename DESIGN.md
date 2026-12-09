---
name: SENA Gestión Académica ADSO (M3E)
description: Sistema Material Design 3 Expressive con color dinámico HCT, Navigation Rail colapsable, morphing de formas y resortes espaciales.
colors:
  primary: "#562FFF"
  on-primary: "#FFFFFF"
  primary-container: "#E4DFFF"
  on-primary-container: "#3E00DD"
  secondary: "#67587A"
  secondary-container: "#EDDCFF"
  on-secondary-container: "#4E4161"
  tertiary: "#74527F"
  tertiary-container: "#F9D8FF"
  on-tertiary-container: "#5B3A66"
  surface: "#FCF8FF"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F6F1FF"
  surface-container: "#F0ECFB"
  surface-container-high: "#EBE6F5"
  surface-container-highest: "#E5E0EF"
  on-surface: "#1C1A25"
  on-surface-variant: "#474553"
  outline: "#787585"
  outline-variant: "#C8C4D6"
  error: "#BA1A1A"
  error-container: "#FFDAD6"
  inverse-surface: "#312F3A"
  inverse-on-surface: "#F3EEFD"
  success: "#0F6D48"
  success-container: "#CEF5E0"
  warning: "#8A5300"
  warning-container: "#FFE8C2"
  scrim: "rgba(0, 0, 0, 0.46)"
  swatch-violet: "#562FFF"
  swatch-cobalt: "#0052DC"
  swatch-cyber: "#006972"
  swatch-sena: "#006D38"
  swatch-amber: "#964900"
  swatch-coral: "#934933"
  swatch-sakura: "#BC004F"
  swatch-orchid: "#A200BB"
typography:
  headline:
    fontFamily: "Lexend, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.28
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Lexend, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.27
  base:
    fontFamily: "Onest, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Onest, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Onest, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
rounded:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  lg-increased: "20px"
  xl: "28px"
  xl-increased: "32px"
  xxl: "48px"
  full: "9999px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
components:
  button-filled:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    padding: "10px 20px"
  button-tonal:
    backgroundColor: "{colors.secondary-container}"
    textColor: "{colors.on-secondary-container}"
    rounded: "{rounded.full}"
    padding: "10px 20px"
  fab-extended:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.on-primary-container}"
    rounded: "{rounded.lg}"
    height: "56px"
  modal-sheet:
    backgroundColor: "{colors.surface-container-lowest}"
    rounded: "{rounded.xl}"
    padding: "24px"
  menu-dropdown:
    backgroundColor: "{colors.surface-container-low}"
    rounded: "{rounded.lg}"
    padding: "8px"
---

# Design System: SENA Gestión Académica ADSO (M3E)

## Overview

**Creative North Star: "Material 3 Expressive Académico"**

Este sistema aplica las guías oficiales de **Material Design 3 Expressive (M3E)**: jerarquía tonal por capas de superficie (`surface-container` → `surface-container-lowest`), escala de formas de 10 pasos con redondez óptica anidada (`inner = outer − padding`), tipografía emparejada (`Lexend` para títulos enfatizados y `Onest` para UI/datos tabulares) y física de resortes diferenciada entre movimiento espacial (con rebote controlado) y efectos de opacidad/color (sin rebote).

**Key Characteristics:**
- Ocho paletas dinámicas generadas en espacio HCT (`Violeta M3E`, `Cobalto Eléctrico`, `Turquesa Cyber`, `Esmeralda SENA`, `Ámbar Solar`, `Coral Expressive`, `Fucsia Sakura`, `Orquídea Neón`) con soporte completo de modo claro y oscuro (`[data-theme="dark"]`) y contraste WCAG AA (`>= 4.5:1`) verificado en las 16 combinaciones.
- Navigation Rail colapsable (`surface-container`) con Extended FAB que se transforma en FAB regular (`56×56px`, `20px` radio) al contraerse y vista combinada `Oferta Académica`.
- Morphing de formas en interacción: botones `full` (`9999px`) → `medium` (`12px`) al presionar; chips de filtro `small` (`8px`) → `full` (`9999px`) al seleccionar.
- Contención tonal limpia sin tarjetas anidadas (`nested-cards`): `.content-pane` alberga métricas tipo bento (1 tarjeta hero `primary-container` + 1 terciaria `tertiary-container`), tabla sin doble borde y diálogo modal centrado con formulario en rejilla de 2 columnas.

## Colors

Sistema completo de roles M3 (`primary`, `secondary`, `tertiary`, `surface-container-*`, `outline`, `error`, `inverse-surface`, `scrim`) calibrado en espacio HCT (`SchemeVibrant` / `SchemeExpressive`).

### Primary
- **Violeta Expresivo** (`#562FFF` claro / `#C7BFFF` oscuro): Botón principal Filled, foco de campos y ordenamiento activo.
- **Primary Container** (`#E4DFFF` / `#3E00DD`): Extended FAB, métrica hero destacada y fila seleccionada durante edición activa.

### Secondary
- **Secondary Container** (`#EDDCFF` / `#4E4161`): Elemento activo del Navigation Rail, chips de filtro seleccionados y opciones activas de grupos conectados.

### Tertiary
- **Tertiary Container** (`#F9D8FF` / `#5B3A66`): Métrica terciaria de acento y estado hover de chips relacionales.

### Neutral
- **Surface Container** (`#F0ECFB` claro / `#201E29` oscuro): Navigation Rail y fondo secundario.
- **Surface Container Low** (`#F6F1FF` / `#1C1A25`): Encabezados de tabla, menú desplegable de paletas y tarjetas de `Oferta Académica`.
- **Surface Container Lowest** (`#FFFFFF` / `#0E0D17`): Contenedor principal `.content-pane` y diálogo modal de edición.

### Named Rules
**The Tonal Layering Rule.** La separación visual entre el Navigation Rail, el lienzo, las tarjetas y las tablas se logra mediante pasos tonales de `surface-container` y `outline-variant` (`1px`) sin cajas doblemente bordeadas, reservando la sombra para FABs, menús desplegables, Snackbars y diálogos modales centrados.

## Typography

**Brand Font:** Lexend (Display, Headline, Title Large, Title Medium y cifras métricas).
**Plain Font:** Onest (Body, Label, botones, navegación y datos tabulares).

### Hierarchy
- **Headline Medium** (600, `1.75rem`, `2.25rem`, `-0.02em`): `<h1>` de entidad en barra superior (`#entity-title`).
- **Title Large** (600, `1.375rem`, `1.75rem`): `<h2>` de diálogos modales CRUD y confirmación de borrado.
- **Title Medium / Small** (700, `1rem` / `0.9375rem`): Títulos de sección y tarjetas de `Oferta Académica`.
- **Body Medium** (400, `0.875rem`, `1.25rem`): Celdas de tabla, descripciones y campos de entrada.
- **Label Large / Medium** (500–700, `0.875rem` / `0.75rem`): Botones, chips, etiquetas de formulario y encabezados de tabla.

### Named Rules
**The Emphasized Contrast Rule.** Solo los puntos de decisión (títulos, botones primarios, chip seleccionado, columna ordenada y 1 métrica hero) reciben peso enfatizado; el resto permanece en pesos regulares y medios.

## Layout

Rejilla adaptativa de Navigation Rail (`236px` expandido / `92px` colapsado, fondo `surface-container`) + área de trabajo a ancho completo sobre `surface` (`minmax(0, 1fr)`). La creación y edición ocurren en un diálogo modal centrado (`min(620px, 100%)`, formulario en 2 columnas, focus trap y resguardo de cambios sin guardar) y el selector de paleta vive en un menú desplegable M3 (`#palette-menu`) con navegación por teclado. En pantallas `<= 960px`, el rail pasa a modal lateral (`288px`) con FAB flotante (`56×56px`, radio `20px`); en `<= 720px`, la tabla cambia a tarjetas con `data-label` por campo y selector móvil de ordenamiento.

## Elevation & Depth

Superficies en reposo planas por tono (`surface-container-*`) y bordes `outline-variant`; elevación `--md-sys-elevation-1..3` aplicada a FABs, menú desplegable de color, Snackbars (`inverse-surface`, centrados abajo en escritorio y arriba en móvil) y diálogos modales.

## Shapes

Escala M3 Expressive de 10 pasos (`0`, `4`, `8`, `12`, `16`, `20`, `28`, `32`, `48`, `9999px`) con redondez óptica anidada (`28px` `.content-pane` − `12px` padding = `16px` tarjetas internas) y monograma ADSO en squircle para la insignia de marca.

## Components

- **Buttons & FAB:** Pill completo (`9999px`) que hace morph a `12px` al presionar con `--md-sys-motion-expressive-fast-spatial` (`180ms`, `cubic-bezier(0.23, 1, 0.32, 1)`).
- **Filter Chips & Connected Group:** `8px` en reposo → `9999px` pill al seleccionar con ícono de verificación sincronizado por CSS `:has(input:checked)`.
- **State Layers:** Capas `::before` con `currentColor` al `8%` (hover) y `12%` (press) usando curva `fast-effects` (`150ms`).
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` desactiva movimiento espacial y ondas manteniendo transiciones suaves de opacidad/color (`150ms`).

## Do's and Don'ts

### Do:
- **Do** usar curvas `emphasized-decelerate` sin overshoot en layout y mantener `effects` en opacidad/color.
- **Do** mantener contraste WCAG AA (`>= 4.5:1`) en todas las combinaciones de paleta y modo claro/oscuro.

### Don't:
- **Don't** anidar bordes de contenedor (`nested-cards`) ni usar el mismo radio en un padre con padding y su tarjeta hija (`inner = outer − padding`).
- **Don't** partir números tabulares (documentos, códigos, fechas) a mitad de dígito (`white-space: nowrap`).
