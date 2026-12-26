# DISENO.md — Sistema de diseño de Revita para `web/`

> Documento de dirección visual y reglas de interfaz del cliente web (React 18 + Vite + Tailwind CSS v3.4).
> Audiencia: @developer (implementación) y @reviewer (auditoría). Todo el texto de interfaz va en español.
> Este archivo es la **fuente de verdad del diseño**; cualquier CSS/JSX debe poder rastrearse hasta una regla de aquí.

---

## 1. Identidad y concepto de dirección de arte

### 1.1 Qué es Revita y cómo debe verse

Revita es un **sistema cívico de reciclaje barrio**: vecinos que reportan residuos, gestores que recolectan y una comunidad que ve sus resultados en cifras públicas. No es una startup, no es una app de "productividad", no es una ONG corporativa. La interfaz debe parecer **cartelería municipal bien hecha + nota de periódico barrial**: clara, honesta, con datos a la vista y sin promesas vacías.

### 1.2 El isotipo como origen

`web/src/resources/icon.png` es un **isotipo de hoja con signo `%` en verde lima sobre fondo negro redondeado**. De él salen tres decisiones:

1. **El verde lima `#9CDB32` es el acento único.** Es el color del signo de porcentaje: representa el "tanto por ciento" que el barrio recupera. Se dosifica (≈5–10 % de la superficie visible); nunca tiñe secciones enteras ni es color de texto.
2. **El verde oscuro `#17201A` es la tinta.** El fondo negro del isotipo se convierte en el color de texto y en el fondo oscuro de pie/banner. Da peso institucional sin caer en el azul corporativo genérico.
3. **El fondo claro `#F1F3EF` es papel.** Gris con tinte verde, como papel reciclado sin blanquear: respira distinto de un blanco puro de plantilla.

### 1.3 Tono editorial barrial

- **Titulares con voz de imprenta** (serif con carácter) + **cuerpo neutro y legible** en pantalla chica.
- **Cifras grandes como protagonistas**: el tablero es un tablero de resultados, no un dashboard decorativo.
- **Ritmo de secciones alternas** (papel → blanco → tinta oscura) para que la landing se lea como un pliego informativo, no como una grilla de tarjetas.
- **Copy concreto**: siempre se dice qué pasa, qué va en cada bolsa, qué puntos se ganan. Nada de "transforma tu flujo de trabajo".

### 1.4 Por qué no se ve genérico

La regla anti-IA de `AGENTS.md` se cumple por construcción: no hay un solo gradiente en el sistema, no hay glassmorphism, no hay `shadow-xl`, no hay grilla de 3 tarjetas idénticas, no hay radios > 6 px, no hay emojis como íconos y ningún texto es relleno (cada bloque tiene un mensaje verificable contra la API real).

---

## 2. Paleta y tokens para `tailwind.config.ts`

### 2.1 Tabla de tokens

| Token semántico | Hex | Uso |
|---|---|---|
| `fondo` | `#F1F3EF` | Fondo general de página (papel reciclado) |
| `superficie` | `#FFFFFF` | Tarjetas, campos, paneles sobre `fondo` |
| `superficie-receso` | `#E7EAE4` | Bandas alternas, pistas de barras, filas de tabla |
| `tinta` | `#17201A` | Texto principal, fondos oscuros (pie, sección impacto) |
| `tinta-suave` | `#4A564D` | Texto secundario (6.9:1 sobre `fondo`) |
| `tinta-tenue` | `#5E6A61` | Texto terciario, notas, metadatos (5.1:1 sobre `fondo`) |
| `acento` | `#9CDB32` | Lima: fondos de acento, barras, foco sobre oscuro |
| `acento-fuerte` | `#7FB81E` | Hover/pressed del acento (6.9:1 con tinta encima) |
| `borde` | `#DCE1DA` | Separadores decorativos, bordes de tarjeta (1 px) |
| `borde-control` | `#7E887F` | Bordes de campos/botones secundarios (3.3:1 sobre `fondo`, cumple 3:1 UI) |
| `error` | `#A32B21` | Texto/icono de error |
| `error-suave` | `#F7E7E5` | Fondo de aviso de error |
| `exito` | `#3F6B12` | Texto/icono de éxito (verde derivado de la lima, oscurecido) |
| `exito-suave` | `#EAF3DE` | Fondo de aviso de éxito / etiqueta `RECOGIDO` |
| `alerta` | `#8A5A00` | Texto/icono de alerta (ámbar sobrio) |
| `alerta-suave` | `#F6EEDC` | Fondo de aviso / etiqueta `PENDIENTE` |
| `info` | `#1E5E62` | Información neutra (teal tinta, sin gradiente) |
| `info-suave` | `#E4EEEE` | Fondo de aviso informativo |
| `anillo` | `#17201A` | Foco visible en superficies claras |
| `anillo-oscuro` | `#9CDB32` | Foco visible sobre fondos `tinta` |

Derivados: los neutros heredan el tinte verdoso de `#17201A` (nunca grises puros azulados); los estados son colores sólidos, planos, sin degradados.

### 2.2 Verificación de contraste AA (relación de luminancia, texto normal ≥ 4.5:1, UI/gráfico ≥ 3:1)

| Combinación | Ratio | Veredicto |
|---|---|---|
| `tinta` sobre `fondo` | 14.9:1 | ✅ Texto principal |
| `tinta` sobre `superficie` | 16.7:1 | ✅ Texto principal |
| `tinta` sobre `acento` (lima) | 10.0:1 | ✅ Única combinación válida con lima |
| `tinta-suave` sobre `fondo` / `superficie` | 6.9:1 / 7.7:1 | ✅ Texto secundario |
| `tinta-tenue` sobre `fondo` / `superficie` | 5.1:1 / 5.7:1 | ✅ Notas y metadatos |
| `error` sobre `superficie` / `fondo` | 7.2:1 / 6.4:1 | ✅ |
| `exito` sobre `exito-suave` | 5.5:1 | ✅ |
| `alerta` sobre `alerta-suave` | 5.1:1 | ✅ |
| `info` sobre `info-suave` | 6.3:1 | ✅ |
| Blanco sobre `tinta` | 16.7:1 | ✅ Texto en fondos oscuros |
| `acento` (lima) sobre `tinta` | 10.0:1 | ✅ Enlaces/detalles sobre oscuro |
| **`acento` sobre `superficie`** | **1.67:1** | ❌ **Prohibido**: nunca texto lima sobre blanco |
| **`acento` sobre `fondo`** | **1.49:1** | ❌ **Prohibido**: nunca texto lima sobre papel |
| `borde-control` sobre `fondo` | 3.3:1 | ✅ Borde de control (3:1 UI) |
| `borde` sobre `superficie` | ~1.4:1 | ⚠️ Solo separadores decorativos, **nunca** único borde de un campo |

**Reglas derivadas:**
- La lima **solo es fondo, barra o icono grande**; el texto que va encima de lima siempre es `tinta` (10:1).
- Nunca se comunica estado solo con color: siempre hay texto y, si aplica, ícono (ver §5 `EtiquetaEstado`).
- Texto sobre fotos: siempre velo (`rgba(23, 32, 26, 0.88)` mínimo) o caja sólida.

### 2.3 Ejemplo real de `theme.extend` (fragmento para `tailwind.config.ts`; aún no se crea el archivo)

```ts
// web/tailwind.config.ts (fragmento de referencia — lo escribe @developer)
import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        fondo: '#F1F3EF',
        superficie: '#FFFFFF',
        'superficie-receso': '#E7EAE4',
        tinta: '#17201A',
        'tinta-suave': '#4A564D',
        'tinta-tenue': '#5E6A61',
        acento: '#9CDB32',
        'acento-fuerte': '#7FB81E',
        borde: '#DCE1DA',
        'borde-control': '#7E887F',
        error: { DEFAULT: '#A32B21', suave: '#F7E7E5' },
        exito: { DEFAULT: '#3F6B12', suave: '#EAF3DE' },
        alerta: { DEFAULT: '#8A5A00', suave: '#F6EEDC' },
        info: { DEFAULT: '#1E5E62', suave: '#E4EEEE' },
        anillo: '#17201A',
        'anillo-oscuro': '#9CDB32',
      },
      borderRadius: { xs: '2px', sm: '4px', DEFAULT: '6px' }, // radios 2–6 px
      boxShadow: {
        sm: '0 1px 2px rgba(23, 32, 26, 0.06)', // única sombra permitida
        none: 'none',
      },
      fontFamily: {
        titular: ['"Fraunces Variable"', 'Georgia', 'serif'],
        cuerpo: ['"Inter Variable"', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
      },
      fontSize: {
        display: ['2.25rem', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '900' }],
        h1: ['1.75rem', { lineHeight: '1.15', letterSpacing: '-0.015em', fontWeight: '800' }],
        h2: ['1.375rem', { lineHeight: '1.25', letterSpacing: '-0.01em', fontWeight: '700' }],
        h3: ['1.125rem', { lineHeight: '1.35', letterSpacing: '-0.005em', fontWeight: '700' }],
        cuerpo: ['1rem', { lineHeight: '1.6', fontWeight: '400' }],
        'cuerpo-sm': ['0.875rem', { lineHeight: '1.55', fontWeight: '400' }],
        etiqueta: ['0.75rem', { lineHeight: '1.4', letterSpacing: '0.08em', fontWeight: '600' }],
        cifra: ['2.5rem', { lineHeight: '1', letterSpacing: '-0.02em', fontWeight: '900' }],
      },
      spacing: { 18: '4.5rem', 22: '5.5rem' }, // extiende la escala base de 4 px
      maxWidth: { contenedor: '72rem' }, // 1152 px
      transitionDuration: { corta: '150ms', media: '200ms' },
    },
  },
  plugins: [],
} satisfies Config;
```

En `@media (min-width: 768px)` se redefinen `display`, `h1` y `h2` con `clamp()` o una media query en CSS base:

```css
@media (min-width: 768px) {
  .text-display { font-size: 3rem; }
  .text-h1 { font-size: 2.25rem; }
  .text-h2 { font-size: 1.75rem; }
}
```

### 2.4 Reglas de uso (obligatorias)

| Aspecto | Regla |
|---|---|
| Bordes | **1 px** siempre (`border` con `borde` o `borde-control`). Nunca 2 px salvo anillo de foco/selección. |
| Sombras | Solo `shadow-sm` (0 1px 2px, 6 % de opacidad). **Prohibido** `shadow-md`+ y `shadow-xl`. |
| Radios | `rounded-xs` (2 px) controles pequeños; `rounded-sm` (4 px) campos/botones/tarjetas; `rounded` (6 px) máximo en paneles e imágenes. **Prohibido** `rounded-lg/2xl/3xl`. |
| Espaciado | Escala base **4 px**; ritmo vertical de secciones en múltiplos de 8 px (`py-16` móvil ≈ 64 px, `py-24` escritorio ≈ 96 px); separación interna de bloques 16/24/32 px (`gap-4/gap-6/gap-8`). |
| Contenedor | `max-w-contenedor` (1152 px) centrado; `px-4` (16 px) en móvil, `sm:px-6` (24 px), `lg:px-8` (32 px). |
| Breakpoints | Tailwind por defecto: `sm 640`, `md 768`, `lg 1024`, `xl 1280`. Mobile-first: sin clases por defecto + `md:`/`lg:`. |
| Áreas táctiles | Cualquier control interactivo ≥ **44 × 44 px** (ver §9). |

---

## 3. Tipografía local (`@fontsource-variable`)

### 3.1 Paquetes elegidos

| Familia | Paquete | Papel | Por qué |
|---|---|---|---|
| **Fraunces** | `@fontsource-variable/fraunces` | Titulares, cifras destacadas | Serif variable con carácter de imprenta (ejes de peso y tamaño óptico). Da el tono editorial barrial y rompe el aspecto de plantilla. Cobertura latina completa con acentos españoles. |
| **Inter** | `@fontsource-variable/inter` | Cuerpo, UI, etiquetas, tablas | Legibilidad probada en gama media y tamaños chicos (uso en calle), números tabulares (`tnum`), amplia aceptación como grotesca neutra que no compite con Fraunces. |

Justificación del par: **contraste de voces** (serif con personalidad vs. grotesca neutra) en lugar de dos grotescas parecidas; ambas variables, mantenidas y verificables en fontsource; **máximo 2 familias** (regla del sistema).

**Prohibiciones:** sin CDN (Google Fonts, Adobe, etc.); sin terceras familias; sin `font-family` suelto fuera de los tokens; sin pesos estáticos duplicados.

### 3.2 Importación (sin CDN)

```ts
// web/src/main.tsx (o entrada de la aplicación)
import '@fontsource-variable/fraunces';
import '@fontsource-variable/inter';
```

```css
/* CSS base */
body {
  font-family: 'Inter Variable', system-ui, -apple-system, 'Segoe UI', sans-serif;
  color: #17201A;
  background-color: #F1F3EF;
}
h1, h2, .text-display, .text-cifra { font-family: 'Fraunces Variable', Georgia, serif; }
```

Fallback de sistema: `Georgia, serif` (titulares) y `system-ui, -apple-system, 'Segoe UI', sans-serif` (cuerpo), ya declarados en los tokens.

### 3.3 Escala tipográfica completa

| Estilo | Móvil → Escritorio | Familia / peso | line-height | letter-spacing | Uso |
|---|---|---|---|---|---|
| `display` (hero) | 2.25 rem → 3 rem | Fraunces 900 | 1.10 → 1.05 | −0.02 em | Título del tablero, cifra total de kg |
| `cifra` | 2.5 rem → 3.5 rem | Fraunces 900 | 1.0 | −0.02 em | Totales del tablero y saldo de puntos |
| `h1` | 1.75 rem → 2.25 rem | Fraunces 800 | 1.15 | −0.015 em | Título de página (login, reportes, perfil…) |
| `h2` | 1.375 rem → 1.75 rem | Fraunces 700 | 1.25 | −0.01 em | Títulos de sección de la landing y bloques |
| `h3` | 1.125 rem → 1.25 rem | Inter 700 | 1.35 | −0.005 em | Subtítulos de tarjeta/panel (puente editorial, sin saturar serif) |
| `cuerpo` | 1 rem (fijo) | Inter 400 | 1.60 | 0 | Párrafos |
| `cuerpo-sm` | 0.875 rem (fijo) | Inter 400 | 1.55 | 0 | Notas, ayuda de campo, metadatos |
| `etiqueta` | 0.75 rem (fijo) | Inter 600, MAYÚSCULAS | 1.40 | +0.08 em | Overlines ("TABLERO PÚBLICO", "SALDO"), etiquetas de estado |
| `botón` | 0.9375 rem (15 px) | Inter 600 | 1.2 | 0 | Texto de botones |

- **Párrafo:** máximo ~68 caracteres por línea en escritorio (`max-w-prose` ≈ 42 rem para textos largos), sin justificar, `text-cuerpo`.
- **Cifras tabulares:** en tablas, listas de movimientos, montos de puntos y barras del ranking usar Inter con `font-feature-settings: 'tnum' 1` para que las columnas se alineen. Las cifras hero (kg, saldo) van en Fraunces 900 con `line-height: 1`.
- **Jerarquía de encabezados:** un solo `h1` por pantalla; la landing encadena `h2` por sección y `h3` dentro; nunca se salta de `h1` a `h4`.
- **Móvil:** `display` y `h1` bajan un paso; nunca menos de 16 px para cuerpo ni 14 px para `cuerpo-sm` (evita zoom automático en iOS).

---

## 4. Iconografía y recursos

### 4.1 Set de iconos SVG propios (en línea, sin librería externa)

Todos: viewBox `0 0 24 24`, **trazo 1.5**, `stroke="currentColor"`, `fill="none"`, `stroke-linecap="round"`, `stroke-linejoin="round"`, renderizados con `aria-hidden="true"` cuando son decorativos o con `role="img"` + `<title>` cuando sustituyen texto. **Prohibido** emoji como ícono.

| Icono | Nombre interno | Dónde se usa |
|---|---|---|
| Hoja | `hoja` | Marca/isotipo en textos, favicon |
| Calendario | `calendario` | Fecha de reportes y movimientos |
| Cámara | `camara` | Subida de foto en `/reportes/nuevo` |
| Ubicación (pin) | `ubicacion` | GPS opcional, barrio |
| Estrella/puntos | `puntos` | Saldo, movimientos ganados |
| Regalo | `regalo` | Catálogo y canje de recompensas |
| Usuario | `usuario` | Perfil, sesión |
| Salir | `salir` | Cerrar sesión |
| Flecha izq/der | `flecha-izq`, `flecha-der` | Paginación, carrusel |
| Chevron abajo | `chevron-abajo` | Selectores, menú |
| Menú (hamburguesa) | `menu` | Navegación móvil |
| Cerrar (×) | `cerrar` | Diálogos, avisos descartables |
| Error (círculo con ×) | `error` | Estados de error |
| Éxito (check) | `exito` | Confirmaciones, `RECOGIDO` |
| Alerta (triángulo) | `alerta` | Avisos, `PENDIENTE` |
| Info (i) | `info` | Avisos informativos |
| Reintentar (flecha circular) | `reintentar` | Botón "Reintentar" |
| Subir (flecha + línea) | `subir` | Carga de archivo/foto |
| Basura/bolsa | `bolsa` | Guía de bolsas, cancelar |
| Reciclaje (triángulo de flechas) | `reciclar` | Acentos del tablero y guía |
| Filtro | `filtro` | Filtros de estado |
| Ojo (mostrar/ocultar) | `ojo` | Campo de contraseña: botón "Mostrar/ocultar" |
| Chevron izq/der | `chevron-izq`, `chevron-der` | Colapsables, paginación compacta |

Tamaños: 16 px (inline en texto), 20 px (controles), 24 px (estándar), 32 px (estados vacíos/errores). Clase base de icono: `h-5 w-5 shrink-0`.

### 4.2 Tabla de uso de recursos reales (`web/src/resources/`)

| Ruta real | Dónde se usa | Tratamiento / tamaño aprox. | `alt` recomendado | Decorativa |
|---|---|---|---|---|
| `icon.png` | Favicon; pie sobre fondo oscuro; variantes de marca | Original (isotipo sobre negro redondeado). Nunca escalar > 2× | `""` si es decorativo junto al nombre; si es la única marca: `Marca de Reciclaje por Barrio` | Sí (junto a texto) |
| `logo_con_lema.avif` | Encabezado principal de la landing; cabecera de `/login` y `/registro` | Altura de línea del encabezado (≈ 40–48 px); fondo blanco propio, no recortar | `Reciclaje por Barrio — logo con lema` | No (es la marca) |
| `logo_sin_lema.avif` | Modales, cabeceras compactas, `/sin-acceso` | ≈ 32–40 px de alto | `Reciclaje por Barrio` | No |
| `botella_plastica.avif` | Carrusel de materiales | `object-cover`, alto fijo (≈ 240–320 px), ancho fluido; `loading="lazy"` salvo el primero (`eager`) | `Botella de plástico lista para reciclar` | No (ilustra el material) |
| `botella_vidrio.avif` | Carrusel de materiales | igual que anterior | `Frasco de vidrio para reciclaje` | No |
| `carton_papel.avif` | Carrusel de materiales | igual | `Cartón y papel apilados para reciclar` | No |
| `electronicos.avif` | Carrusel de materiales | igual | `Residuos electrónicos para disposición especial` | No |
| `latas_aluminio.avif` | Carrusel de materiales | igual | `Latas de aluminio para reciclar` | No |
| `carro_recolector.avif` | Sección "Cómo se recolecta" (landing) | 5/12 columnas escritorio, ancho 100 % móvil; `object-cover`; `loading="lazy"` | `Carro de recolección recorriendo el barrio` | No |
| `familia_reciclando.avif` | Sección de impacto (fondo `tinta`) | ancho completo del panel, `object-cover` | `Familia separando residuos para reciclar` | No |
| `gestores_reciduos.avif` | Sección institucional / recicladores de oficio | ancho 100 % del contenedor, `object-cover` | `Gestores de residuos trabajando en la labor de ReVita` | No |
| `punto_recoleccion.avif` | Guía "Bolsa Blanca vs Bolsa Negra" | cabecera de la guía o columna lateral; `object-cover` | `Punto de recolección con bolsas separadas` | No |
| `app_movil.avif` | Banner "Descarga nuestra app móvil" | Panel derecho del banner, `object-cover` | `Vista de la aplicación móvil de ReVita` | No |
| `paisage_limpio.avif` | Fondo del pie de página | `object-cover` + velo `rgba(23,32,26,0.88)` para contraste del texto | `""` (decorativa con velo) | Sí |
| `tomar_foto_reciduos.avif` | Estado vacío/ilustración de `/reportes/nuevo` y vacío de `/reportes` | Ancho máx. ≈ 320 px, centrada; `loading="lazy"` | `Tomando una foto de residuos con el celular` | No (acompaña el estado vacío) |

Reglas comunes de imagen: proporción natural respetada con `object-cover` solo donde el recorte es seguro; `decoding="async"` en todas; `loading="lazy"` en todas menos la imagen del primer viewport (logo y primera del carrusel); AVIF ya está optimizado — no convertir ni recomprimir en el cliente; nunca texto encima de foto sin velo.

---

## 5. Componentes base y todos sus estados

Convención global: **altura mínima táctil 44 px**, foco visible con `focus-visible:outline-2 focus-visible:outline-anillo focus-visible:outline-offset-2` (en fondos oscuros: `anillo-oscuro`), `disabled` con opacidad 60 % y `cursor-not-allowed`, transiciones 150 ms.

### 5.1 `Boton`

- **Anatomía:** ícono opcional (16–20 px) + texto (Inter 600, 15 px) + estado de carga.
- **Altura:** `sm` 36 px (solo acciones secundarias densas), `md` 44 px (estándar), `lg` 52 px (CTA de landing/formularios). Móvil: los CTAs principales usan `w-full`.
- **Variantes:**

| Variante | Fondo | Texto | Borde | Hover |
|---|---|---|---|---|
| `primario` | `acento` | `tinta` (10:1) | 1 px `tinta` opcional no | `acento-fuerte` |
| `secundario` | `superficie` | `tinta` | 1 px `borde-control` | fondo `superficie-receso` |
| `fantasma` | transparente | `tinta` | sin borde | fondo `superficie-receso` |
| `peligro` | `error` | `#FFFFFF` (7.2:1) | 1 px `error` | `#8F241C` |

- **Carga:** mantiene ancho (evita saltos), muestra spinner SVG propio (`animate-spin`, 16 px) + texto cambiando a "Guardando…"/"Enviando…" según contexto; `aria-busy="true"`; `disabled` durante la petición. Con `prefers-reduced-motion` el spinner se sustituye por el texto "Cargando…" sin rotación decorativa.
- **Peligro** siempre requiere confirmación previa (§5.10).

### 5.2 `Campo` (texto, email, teléfono, password, área, archivo)

- **Anatomía:** `label` asociada (`htmlFor`/`id`) → control → mensaje de ayuda (`cuerpo-sm`, `tinta-tenue`) → mensaje de error (`cuerpo-sm`, `error`, ícono `error`, `aria-describedby`, `aria-invalid="true"`).
- **Altura:** 44 px (inputs); área de texto mín. 112 px; archivo: botón de 44 px + nombre del archivo seleccionado.
- **Estados:** base (borde 1 px `borde-control`, fondo `superficie`), `hover` (borde `tinta-suave`), foco (anillo 2 px + borde `tinta`), `error` (borde `error`, fondo `error-suave` al 100 % solo si no oscurece el texto), `disabled` (fondo `superficie-receso`, texto `tinta-tenue`), `readonly`.
- **Password:** botón "Mostrar/ocultar" con el icono propio `ojo`, texto alternativo para lectores de pantalla ("Mostrar contraseña" / "Ocultar contraseña").
- **Archivo (foto):** acepta `image/jpeg,image/png`, aviso "JPG o PNG, máximo 5 MB", vista previa 1:1 con `object-cover` + botón `cerrar` de 44 px para quitar; error 413 se muestra en `Aviso` de error.
- **Ayuda contextual** siempre visible (`cuerpo-sm`), no solo en `title`.

### 5.3 `Selector`

- Nativo `<select>` estilizado (accesibilidad gratis): 44 px, borde 1 px `borde-control`, chevron propio `chevron-abajo` con `pointer-events-none`.
- Estados: carga de opciones (deshabilitado con texto "Cargando barrios…"), vacío ("No hay barrios disponibles" + reintento), error de red (`Aviso` con reintento).
- Opción por defecto siempre: "Seleccione…" con `value=""` y validación.

### 5.4 `Aviso`

- **Anatomía:** ícono (20 px) + título opcional (`h3` en minúsculas normales) + mensaje + acción opcional (botón fantasma/peligro o enlace).
- **Variantes:** `info` (`info-suave`/`info`), `exito` (`exito-suave`/`exito`), `error` (`error-suave`/`error`), `alerta` (`alerta-suave`/`alerta`). Borde 1 px del color de texto, radio 4 px.
- **Con reintento:** variante `error` con botón `secundario` "Reintentar" (ícono `reintentar`).
- **Anuncio:** `role="status"` para info/éxito, `role="alert"` para error. Nunca se cierra solo si contiene un error de formulario.

### 5.5 `EtiquetaEstado`

- Pill plana (radio 4 px, borde 1 px, `etiqueta` en MAYÚSCULAS, ícono de 14 px + texto):

| Estado | Fondo | Texto/icono | Ícono |
|---|---|---|---|
| `PENDIENTE` | `alerta-suave` | `alerta` | `alerta` (triángulo) |
| `RECOGIDO` | `exito-suave` | `exito` | `exito` (check) |
| `CANCELADO` | `superficie-receso` | `tinta-tenue` | `cerrar` |

- El **texto es obligatorio**: el estado nunca depende solo del color.

### 5.6 `EstadoCarga` (skeleton)

- Bloque sólido `superficie-receso` con radio 4 px, **sin shimmer agresivo**: pulso de opacidad 0.6 → 1, 1200 ms, `ease-in-out`, desactivado con `prefers-reduced-motion` (queda estático).
- **Forma acorde al contenido:** tarjetas de lista → rectángulo 16:9 para foto + 2 líneas; tablero → 2 bloques de cifra + 5 filas de barra (ancho aleatorio realista); formulario → sin skeleton (solo spinner en el botón de envío).
- `aria-busy="true"` en el contenedor y texto sr-only "Cargando…".

### 5.7 `EstadoVacio`

- **Anatomía:** ícono grande (32 px) + **título concreto** + explicación de una línea + acción principal.
- Ejemplos reales: "Aún no tienes reportes" / "Publica tu primer reporte y suma puntos." + botón "Crear reporte"; "Aún no hay recolecciones registradas. Cuando un gestor registre la primera, verás los datos aquí."
- Nunca ilustración genérica ni copy motivacional.

### 5.8 `EstadoError`

- **Anatomía:** ícono `error` + título "No se pudieron cargar los datos" + **mensaje exacto del backend** (campo `{ error }`) + botón `secundario` "Reintentar" (ícono `reintentar`).
- Si la respuesta no trae `{ error }` (p. ej. 429 por express-rate-limit, que responde texto plano), usar el texto fijo: "Demasiadas solicitudes. Espere unos minutos y vuelva a intentarlo."
- `role="alert"`.

### 5.9 `Paginacion`

- Controles: "Anterior" / "Siguiente" (íconos `chevron-izq`/`chevron-der`, 44 × 44 px, deshabilitados al extremo) + texto "Página X de Y" (`cuerpo-sm`, cifras con `tnum`).
- Botones numéricos solo si hay > 5 páginas; siempre anunciar el cambio con `aria-live="polite"`.
- Paginación del servidor respetando `limit` por defecto (20) de la API.

### 5.10 `DialogoConfirmacion`

- `<dialog>` o panel con `role="dialog"` `aria-modal="true"`, título (`h2`), mensaje concreto, acciones: "Cancelar" (secundario) + acción confirmada (`primario` o `peligro`).
- Foco inicial en el botón seguro; **foco atrapado**; `Esc` cierra; clic en fondo cierra; devuelve el foco al disparador.
- Usos obligatorios: cancelar reporte, canjear recompensa, cerrar sesión con sesión activa en móvil no aplica (solo los dos primeros).

### 5.11 `Navegacion` / `BarraSesion`

- **Escritorio (`md+`):** barra superior 64 px, borde inferior 1 px `borde`, fondo `superficie`; izquierda: `logo_con_lema.avif` (enlaza a `/`); centro/derecha: enlaces de texto con subrayado lima 2 px en `:hover`/`:focus-visible` y `aria-current="page"`; a la derecha: CTAs o estado de sesión.
- **Estado de sesión:** etiqueta `etiqueta` con nombre + rol (`CIUDADANO`/`GESTOR`/`ADMIN`), botón fantasma "Cerrar sesión" (ícono `salir`).
- **Móvil:** logo + botón `menu` (44 × 44 px, `aria-expanded`, `aria-controls`); panel desplegable a ancho completo debajo de la barra, enlaces de 48 px de alto; se cierra con `Esc` o al navegar.
- **Por rol:** `CIUDADANO` ve Tablero, Mis reportes, Puntos, Recompensas, Perfil + Cerrar sesión. `GESTOR`/`ADMIN` ven **solo** Tablero, Perfil, Cerrar sesión (el resto vive en `desktop/`); si abren por URL una ruta ciudadana → redirección a `/sin-acceso`.

### 5.12 `Tarjeta` (base)

- Fondo `superficie`, **borde 1 px `borde`**, radio 4 px, `p-4`/`p-6`, **sin sombra** (o `shadow-sm` solo si el componente flota sobre fondo igual al suyo y lo justifique).
- Cabecera opcional (`h3`) + cuerpo + pie de acciones con borde superior 1 px `borde`.
- Las tarjetas de la landing **no** son idénticas en grilla: ver §6 (ritmo de secciones).

---

## 6. Landing pública `/` (Tablero RF18) — estructura escritorio y móvil

**Público para Visitante y autenticados.** Con sesión iniciada cambia únicamente la barra de sesión (nombre/rol/cerrar) y se ocultan "Ingresar/Registrarse"; los bloques de datos son idénticos. `GESTOR`/`ADMIN` ven la misma landing con navegación reducida (§5.11).

**Contrato de datos:** `GET /api/v1/tablero/publico` → `{ tablero: { totalKilos, totalRecolecciones, porBarrio: [...] } }`. La web **no reordena ni recalcula**: usa el orden recibido (kilos desc, empate por id) y los kilos tal cual (centésimas). Estados reales: carga (skeleton), error (`{ error }` + Reintentar), vacío (`porBarrio: []`, ambos totales en 0).

### 6.1 Encabezado

- Izquierda: `logo_con_lema.avif` enlazando a `/`.
- Navegación mínima: **Tablero** (ancla `#tablero`), **Guía de bolsas** (ancla `#guia`), **App** (ancla `#app`).
- Derecha: Visitante → botón `secundario` "Ingresar" (→ `/login`) + `primario` "Registrarse" (→ `/registro`). Autenticado → etiqueta de sesión + "Cerrar sesión".
- Móvil: logo + `menu` (ver §5.11).

### 6.2 Bloque principal del tablero (`#tablero`, fondo `fondo`)

**Escritorio (dos filas):**

```
┌────────────────────────────────────────────────────────────────────────┐
│ overline: TABLERO PÚBLICO DE RECICLAJE                                │
│ display: "Lo que el barrio recicla, en cifras"                        │
├────────────────────────────────────────────────────────────────────────┤
│  [ cifra: 1 234,56 kg ]   [ cifra: 89 ]        [ cifra: 7 ]           │
│  kilos reciclados          recolecciones        barrios con recolección │
│  (separadores verticales 1 px `borde`; cifras Fraunces 900 con tnum)  │
│  nota: "Datos de todas las recolecciones registradas." (tinta-tenue)   │
├──────────────────────────────────────────────────┬─────────────────────┤
│ RANKING POR BARRIO (7/12)                        │ DETALLE (5/12)      │
│ 1. Barrio Norte  ████████████████░░  456,2 kg    │ Barrio Norte        │
│ 2. Barrio Sur    ██████████░░░░░░░░  289,0 kg    │ Por material:       │
│ 3. Centro        ██████░░░░░░░░░░░░  150,4 kg    │  Plástico  180,1 kg│
│ … (cada fila es <button>, 48 px, nombre + barra  │  Vidrio    120,0 kg│
│    proporcional al máximo + kg con tnum)         │  Cartón     98,7 kg│
│ pista: `superficie-receso`; relleno `acento` +    │  Aluminio   57,4 kg│
│    borde 1 px `borde-control`; seleccionado:      │ Total barrio: …    │
│    relleno `acento-fuerte` + anillo 2 px `tinta`  │ (lista con tnum)   │
├──────────────────────────────────────────────────┴─────────────────────┤
│ DESGLOSE TOTAL POR MATERIAL (del tablero completo, misma lista)        │
│ "Del total reciclado:" — filas material | kg | % (tnum)               │
└────────────────────────────────────────────────────────────────────────┘
```

- **Barras accesibles:** cada fila lleva `aria-label` con valores ("Barrio Norte: 456,2 kilos, 34 recolecciones"); el porcentaje de ancho es `kg / maxKg × 100` calculado **solo para el ancho visual** (los números mostrados son los de la API); siempre hay cifra visible junto a la barra (nunca solo color).
- **Interacción:** la primera fila viene seleccionada por defecto; al elegir otro barrio se actualiza el panel de detalle (`aria-live="polite"`) sin recargar la página.
- **Frescura:** nota discreta bajo los totales: "Datos según la última recolección registrada." (sin inventar fechas que la API no devuelve).
- **Tercera cifra:** "barrios con recolección" **no es un campo de la API**: se deriva de `porBarrio.length` (conteo de los barrios que vienen en la respuesta). Los otros dos totales son exactamente `totalKilos` y `totalRecolecciones` tal cual llegan.
- **Estado carga:** skeleton = 2 bloques de cifra + 5 filas de barra + panel lateral con 4 líneas.
- **Estado error:** `EstadoError` central en el bloque del tablero con "Reintentar" (re-intenta `GET /tablero/publico`); el resto de la landing sigue visible.
- **Estado vacío:** `EstadoVacio` en el bloque: "Aún no hay recolecciones registradas" / "Cuando los gestores registren la primera recolección, verás los totales y el ranking aquí." (totales en 0 no se muestran como cifras decorativas).

**Móvil:** totales apilados en 3 filas (cifra a la izquierda, etiqueta debajo); ranking a ancho completo; el detalle del barrio seleccionado aparece **debajo** de la fila elegida (o como panel inmediato tras la lista, con `scroll` suave si hay desplazamiento); desglose total al final. Sin tablas horizontales: todo una columna.

### 6.3 Carrusel de materiales

- 5 láminas: `botella_plastica.avif`, `botella_vidrio.avif`, `carton_papel.avif`, `latas_aluminio.avif`, `electronicos.avif`.
- **Diseño anti-IA:** no es una grilla de tarjetas idénticas; es una **lámina editorial ancha** (imagen 7/12 a un lado + texto 5/12 al otro, alternando lado por lámina), sobre fondo `superficie`, con overline "MATERIALES" y `h2` del material.
- Copy por material (sin emojis):
  - **Plástico:** "Enjuaga, aplasta y deposita las botellas de bebidas en la bolsa blanca."
  - **Vidrio:** "Frascos y botellas sin líquidos. Las tapas metálicas se separan."
  - **Cartón y papel:** "Seco y sin grasas. Aplana las cajas para que ocupen menos."
  - **Aluminio:** "Latas y tapas, enjuagadas antes de depositar."
  - **Electrónicos:** "Pilas, cables y aparatos: lleva los a un punto de recolección especial."
- **Controles:** botones prev/next (44 × 44 px, íconos `flecha-izq`/`flecha-der`) + indicadores (puntos, el activo es lima relleno; `aria-label` "Ir a la lámina 2 de 5").
- **Automático en bucle** cada 6 s, pausa con `mouseenter`/`focus-within` y con la pestaña oculta (`document.visibilitychange`).
- **`prefers-reduced-motion`:** sin autoplay; solo transición manual instantánea (sin deslizamiento animado).
- Teclado: las flechas del teclado cambian de lámina cuando el carrusel tiene foco; `aria-roledescription="carrusel"`.

### 6.4 Guía educativa: Bolsa Blanca vs Bolsa Negra (`#guia`)

- Estructura: `h2` "Separa bien: bolsa blanca y bolsa negra" + `punto_recoleccion.avif` como imagen de cabecera (ancho completo del contenedor, alto ≈ 240 px, `object-cover`).
- **Dos columnas contrastadas (no gradiente):**

| Bolsa blanca (fondo `superficie`, borde 1 px `borde-control`) | Bolsa negra (fondo `tinta`, texto `superficie`) |
|---|---|
| **Secos y limpios:** cartón y papel · plástico · vidrio · aluminio | **No reciclables:** residuos orgánicos y húmedos · servilletas y papel sucio · pañales · restos con grasa |
| Ícono `bolsa` en `tinta` | Ícono `bolsa` en lima (gráfico sobre tinta: 10:1) |

- Cada columna: título (`h3`), lista con viñetas propias (cuadrado lima de 6 px, no emoji) y nota "Enjuaga y seca antes de depositar" (`cuerpo-sm`).
- **Móvil:** las columnas se apilan (blanca primero); cada bloque mantiene su contraste sólido; nada de texto sobre imagen.

### 6.5 Secciones informativas (ritmo alternado — tres layouts distintos)

1. **"Cómo se recolecta"** (logística) — fondo `superficie`.
   Layout A: texto 5/12 a la izquierda (`h2` + párrafo + dato de proceso) e imagen `carro_recolector.avif` 7/12 a la derecha, alineada al borde del contenedor. Sin sombra, radio 6 px.
2. **"Lo que cambia en el barrio"** (impacto familiar/comunitario) — fondo `tinta` (oscuro).
   Layout B: **imagen a sangre a la izquierda (6/12, sin radio)** `familia_reciclando.avif` + texto a la derecha en `superficie`, con una cifra de acento en lima (gráfico) y overline en lima. Invierte el orden visual de la sección anterior.
3. **"La labor de ReVita"** (recicladores de oficio) — fondo `superficie-receso`.
   Layout C: composición de **nota de periódico** — `gestores_reciduos.avif` ancho completo del contenedor arriba, debajo `h2` + **dos columnas de texto** (`cuerpo`) en escritorio, una en móvil. Sin tarjetas.

Estas tres secciones nunca repiten la misma retícula imagen-izquierda/texto-derecha en bloque consecutivo: A (texto-izq/imagen-der) → B (imagen-izq/texto-der, oscuro) → C (imagen arriba + texto a dos columnas).

### 6.6 Banner "Descarga nuestra app móvil" (`#app`)

- Fondo `superficie-receso`, borde superior e inferior 1 px `borde`.
- Izquierda: `h2` "Descarga nuestra app móvil" + párrafo de una línea ("Reporta desde la calle con foto y ubicación.") + botón `primario` **"Próximamente"** deshabilitado con nota `cuerpo-sm` "Enlaces de tienda próximamente." (**no se inventan URLs de tiendas**; si más adelante hay enlace real, queda como dato configurable).
- Derecha: `app_movil.avif` (≈ 4/12, `object-cover`, radio 6 px).
- Móvil: texto primero, imagen después, botón `w-full`.

### 6.7 Pie de página

- Fondo: `paisage_limpio.avif` con **velo `rgba(23, 32, 26, 0.88)`** encima (garantiza 16:1 del texto blanco); sin degradados.
- Columnas: marca (`icon.png` + nombre + una línea de propósito) · Enlaces (Tablero, Guía de bolsas, App) · Cuenta (Ingresar, Registrarse, Perfil si hay sesión) · Legal ("Tratamiento de datos personales — Ley 1581" enlazando al aviso de la landing/registro) · Créditos ("ReVita — Reciclaje por Barrio").
- Texto enlaces `superficie`, hover `acento` (10:1 sobre tinta); borde superior 1 px `rgba(255,255,255,0.15)`; `py-16`.

### 6.8 Reglas responsive de la landing

- Mobile-first; cortes en `md 768` (2 columnas) y `lg 1024` (retículas 7/5 y 12 columnas).
- Las cifras del tablero nunca bajan de 2 rem en móvil; las barras mantienen nombre visible (si no cabe, se apila el nombre encima de la barra).
- Imágenes: `w-full` con `aspect-ratio` contenido en móvil (sin recortes agresivos), `object-cover` solo en escritorio cuando el contenedor tiene alto fijo.
- Nada de scroll horizontal: tablas → listas apiladas.

---

## 7. Portal Ciudadano — bocetos estructurales (escritorio y móvil)

Convención de todos los formularios: columna única con `max-w-md` centrado en escritorio; `h1` arriba; campos apilados con `gap-6`; acciones al pie del formulario (en móvil, flujo normal con botón `w-full`, **no** fijo salvo que se indique); errores de campo inline + error de servidor en `Aviso` `role="alert"` arriba de las acciones; `aria-live` en mensajes de estado.

### 7.1 `/login` — Inicio de sesión

- **Objetivo:** autenticar y redirigir: al **destino pendiente** si existe; si no, a `/reportes` cuando la sesión es `CIUDADANO`, y a `/` para el resto de roles.
- **Bloques:** encabezado con `logo_con_lema.avif` → `h1` "Ingresar" → `Aviso` de error si aplica → `Campo` correo (type email, autocompletar `email`) → `Campo` contraseña (`current-password`, enlace "¿Olvidó su contraseña?" **no** se muestra porque la API no tiene flujo de recuperación) → `Boton` primario "Ingresar" (`w-full`) → enlace "Crear una cuenta" → `/registro`.
- **Componentes:** `Boton`, `Campo`, `Aviso`, logo.
- **Estados:** envío (botón en carga); error 401 → "Credenciales inválidas."; 403 → "La cuenta está desactivada. Contacte a un administrador."; 429 → texto fijo de rate limit (§5.8); éxito → redirección según el destino pendiente o el rol (ver objetivo).
- **Validación cliente:** correo obligatorio y formato, contraseña obligatoria (la política de 8+ letras/números se valida en registro; aquí solo vacío/72 bytes).
- **Ya con sesión:** redirigir al destino pendiente o, en su defecto, a `/reportes` (CIUDADANO) o `/` (demás roles), sin mostrar el formulario.
- **Móvil:** una columna, logo centrado, botón `w-full`, teclado `type="email"` + `enterKeyHint="go"`.

### 7.2 `/registro` — Registro ciudadano

- **Objetivo:** crear cuenta CIUDADANO con aceptación explícita de tratamiento de datos (Ley 1581) y login automático.
- **Bloques:** `h1` "Crear cuenta" → campos: nombre, correo, teléfono, contraseña (con reglas visibles: "Mínimo 8 caracteres, al menos una letra y un número"), confirmar contraseña (validación local) → `Selector` barrio (carga de `GET /catalogo/barrios`: solo activos) → checkbox obligatorio: "Acepto el tratamiento de datos personales conforme a la Ley 1581." (enlace al aviso) → `Boton` primario "Registrarse" → enlace "Ya tengo cuenta".
- **Estados del selector barrio:** carga ("Cargando barrios…"), vacío (`Aviso` alerta "No hay barrios disponibles." + Reintentar), error (mismo `Aviso` con `{ error }`).
- **Éxito:** `Aviso` éxito "Cuenta creada. Bienvenido/a." → login automático → entrar directo a **`/reportes`**, salvo que hubiera un destino pendiente (en ese caso, ir a él).
- **Errores servidor:** 400 (mensajes Zod reales, p. ej. "Debe aceptar el tratamiento de datos personales para registrarse.", "El barrio seleccionado no existe o está inactivo."), 409 → "El correo ya está registrado.", 429 → texto fijo.
- **Validación cliente** con los mismos mensajes que Zod (espejo, no texto nuevo): nombre ≥ 2, correo formato, teléfono `^[0-9+\s-]{7,25}$`, contraseña ≥ 8 con letra y número y ≤ 72 bytes.
- **Móvil:** una columna; checkbox con área táctil completa (label clickeable, 44 px); botón `w-full`.

### 7.3 `/reportes` — Mis reportes (solo CIUDADANO)

- **Objetivo:** listar y cancelar reportes propios.
- **Bloques:** `h1` "Mis reportes" + contador (`cuerpo-sm`) → barra de acciones: `Selector` filtro estado (`Todos | PENDIENTE | RECOGIDO | CANCELADO`, ícono `filtro`) + `Boton` primario "Nuevo reporte" (→ `/reportes/nuevo`) → lista de tarjetas → `Paginacion`.
- **Tarjeta:** foto (`fotoUrl` relativa de la API, 96 × 96 px `object-cover`, radio 4 px, `loading="lazy"`; si no hay foto, bloque `superficie-receso` con ícono `camara`) · `h3` material (**resuelto por catálogo**, fallback `Material #id`) · barrio (catálogo, fallback `Barrio #id`) · `EtiquetaEstado` · fecha (ícono `calendario`, formato local `dd/mm/aaaa`) · descripción (`cuerpo-sm`, "Sin descripción." si viene vacía) · acción: `Boton` `peligro` "Cancelar" **solo en `PENDIENTE`**.
- **Cancelar:** `DialogoConfirmacion` ("¿Cancelar este reporte?" / "Esta acción no se puede deshacer.") → `PATCH /api/v1/reportes/:id/cancelar` → refresco de lista; errores 403 "No puede cancelar un reporte que no le pertenece.", 409 "Solo se pueden cancelar reportes pendientes." / "El reporte ya fue atendido por un gestor.", 404 "Reporte no encontrado." → `Aviso` error con Reintentar.
- **Estados:** carga → 4 skeletons de tarjeta; vacío → `EstadoVacio` "Aún no tienes reportes" / "Publica tu primer reporte y suma puntos por cada kilo." + `tomar_foto_reciduos.avif` (≈ 320 px) + botón "Crear reporte"; error → `EstadoError` con `{ error }` + Reintentar.
- **Móvil:** tarjetas apiladas con foto a la izquierda y texto a la derecha (grid `96px 1fr`); acción "Cancelar" ancho completo al pie de la tarjeta; filtro en `Selector` a ancho completo; paginación con botones de 44 px.

### 7.4 `/reportes/nuevo` — Crear reporte (solo CIUDADANO)

- **Objetivo:** registrar un reporte con foto y, opcionalmente, GPS.
- **Bloques:** `h1` "Nuevo reporte" → nota fija (`Aviso` info): "El barrio se toma de tu perfil. Puedes cambiarlo en Perfil." → `Campo` archivo (foto, JPG/PNG, máx. 5 MB, campo multipart `foto`, vista previa 1:1) → `Selector` material activo **con sus puntos por kilo visibles** ("Plástico — 3 puntos/kg") → `Campo` área descripción (opcional, máx. 500, contador `0/500`) → bloque GPS opcional: `Boton` secundario "Agregar ubicación" (ícono `ubicacion`) que dispara `getCurrentPosition` **solo tras clic** (permiso explícito); al obtener: mostrar par lat/lon con `tnum` + botón quitar; si el usuario niega: `Aviso` alerta "No se pudo obtener la ubicación. Puedes enviar el reporte sin ella." → `Boton` primario "Enviar reporte" (`w-full` en móvil).
- **Estados:** envío (botón en carga, campos bloqueados); éxito → `Aviso` éxito "Reporte enviado." → redirigir a `/reportes`; 400 → mensajes Zod reales ("Debe indicar un material válido.", "La latitud no es válida.", "Debe indicar latitud y longitud juntas.") o de caso de uso ("El material seleccionado no existe o está inactivo."); 413 → "La fotografía supera el tamaño máximo permitido." (validación local previa: > 5 MB → error antes de enviar); 429 → texto fijo.
- **Validación local:** foto obligatoria, tipo JPG/PNG, ≤ 5 MB, material obligatorio; GPS opcional siempre.
- **Móvil:** una columna; vista previa de foto ancho completo (aspecto cuadrado); bloque GPS con botón de 44 px; sin acciones fijas (el formulario es corto); `capture` no se fuerza (que el usuario elija cámara o galería).

### 7.5 `/puntos` — Saldo e historial (solo CIUDADANO)

- **Objetivo:** ver saldo y movimientos.
- **Bloques:** `h1` "Mis puntos" → panel de saldo (`superficie`, borde 1 px, `cifra` Fraunces 900 con `tnum` + etiqueta "SALDO") → `Selector` filtro (`Todos | GANADO | CANJEADO`) → lista de movimientos → `Paginacion`.
- **Fila de movimiento:** ícono (`puntos` si GANADO, `regalo` si CANJEADO) + concepto (GANADO: material y peso "Plástico — 12,4 kg"; CANJEADO: nombre de recompensa) + fecha (`calendario`, `tnum`) + puntos firmados a la derecha (`+45` en `exito`, `−200` en `tinta`; nunca solo color: el signo y el filtro dan el contexto).
- **Estados:** carga → skeleton del panel + 5 filas; vacío → `EstadoVacio` "Aún no tienes movimientos" / "Cuando recojas o canjes puntos, verás el historial aquí."; error → `EstadoError` + Reintentar.
- **Móvil:** una columna; saldo arriba en panel ancho; filas con dos líneas (concepto/fecha arriba, puntos a la derecha).

### 7.6 `/recompensas` — Catálogo y canje (solo CIUDADANO)

- **Objetivo:** canjear puntos por recompensas activas.
- **Bloques:** `h1` "Recompensas" + panel de saldo en la cabecera (`cifra` + "SALDO") → rejilla de tarjetas (**2 columnas `md`, 3 `lg`, con jerarquía**: la primera tarjeta puede destacarse si es la recomendada por saldo, no las demás idénticas) → sin datos: `EstadoVacio`.
- **Tarjeta de recompensa:** `h3` nombre · descripción (`cuerpo-sm`) · costo en puntos (`tnum`, ícono `puntos`) · indicador: "Te alcanza" (`exito`) o "Faltan 120 puntos" (`alerta`) — ambos con texto, no solo color → `Boton` "Canjear" (deshabilitado si no alcanza, con `aria-describedby` al indicador).
- **Canje:** `DialogoConfirmacion` ("¿Canjear por {recompensa}?" / "Se descontarán {costo} puntos de tu saldo.") → petición → éxito: `Aviso` éxito "Canje realizado. Saldo restante: 340 puntos." + actualización optimista del saldo y refresco del historial de `/puntos`; error 409 → "Saldo insuficiente para canjear esta recompensa." en `Aviso` (no cierra el diálogo hasta que el usuario lo haga); 400 → "Debe indicar una recompensa válida."; 429 → texto fijo.
- **Estados:** carga → 4 skeletons de tarjeta; vacío → "No hay recompensas disponibles." + "Vuelve pronto: se agregan nuevas recompensas."; error → `EstadoError` + Reintentar.
- **Móvil:** una columna; tarjetas completas; botón "Canjear" `w-full`; saldo arriba (sticky no necesario).

### 7.7 `/perfil` — Editar perfil (cualquier autenticado)

- **Objetivo:** editar nombre, teléfono, barrio y contraseña propia.
- **Bloques:** `h1` "Mi perfil" → datos de sesión no editables (correo con ícono `usuario`, rol como `EtiquetaEstado` neutra) → `h2` "Datos personales": nombre, teléfono, `Selector` barrio (activos) + `Boton` primario "Guardar cambios" → `h2` "Cambiar contraseña": actual + nueva (con las mismas reglas del registro) + confirmar → `Aviso` alerta permanente: "Al cambiar la contraseña, se cerrará la sesión en todos los dispositivos." → `Boton` `peligro`-tono (secundario con texto "Cambiar contraseña", confirmación con `DialogoConfirmacion`) → separador → `Boton` `peligro` "Cerrar sesión".
- **Validación local:** si se envía `passwordNueva` sin `passwordActual` → "Debe indicar la contraseña actual para cambiarla." (mensaje real del backend); si el formulario está vacío → "Debe indicar al menos un campo para actualizar el perfil."; coincidencia de confirmación local.
- **Errores servidor:** 400 "La contraseña actual no es correcta." y mensajes Zod; 404 "Usuario no encontrado."; 429 → texto fijo (rate limit estricto de `PATCH /auth/me`).
- **Éxito:** `Aviso` éxito "Perfil actualizado." (la sesión solo se cierra si cambió la contraseña → redirigir a `/login`).
- **Móvil:** una columna, secciones apiladas con `h2`, botones `w-full`, contraseñas con autocompletar correcto (`current-password`/`new-password`).

### 7.8 `/sin-acceso` — Aviso para GESTOR/ADMIN

- **Objetivo:** explicar que la operación vive en la app de escritorio.
- **Bloques:** centrado, `logo_sin_lema.avif` → `h1` "Este módulo es para la app de escritorio" → párrafo: "La gestión de recolecciones y la administración se realizan en la aplicación de escritorio de ReVita." → acciones: `primario` "Ir al tablero" (→ `/`) + `secundario` "Mi perfil" (→ `/perfil`).
- **Estados:** no aplica (página estática); accesible sin JS adicional.
- **Móvil:** una columna, logo ≤ 160 px, botones `w-full`.

### 7.9 404 — No encontrada

- Centrada: `h1` "Página no encontrada" + "La dirección puede estar equivocada o la página ya no existe." + `primario` "Ir al tablero" + enlace a "Contactar" no aplica (sin endpoint) → solo tablero y, si hay sesión, perfil.
- Mantener la barra de navegación normal (no romper la identidad).

### 7.10 Navegación por rol (resumen)

| Rol | Rutas visibles | Al entrar a ruta ciudadana |
|---|---|---|
| Visitante | `/`, `/login`, `/registro`, 404 | — |
| CIUDADANO | `/`, `/reportes`, `/reportes/nuevo`, `/puntos`, `/recompensas`, `/perfil`, 404 | — |
| GESTOR / ADMIN | `/`, `/perfil`, `/sin-acceso`, 404 | Redirigir a `/sin-acceso` (mostrar enlaces a `/` y `/perfil`) |

---

## 8. Tokens y reglas de movimiento

| Regla | Valor |
|---|---|
| Transiciones de estado | 150 ms `ease-out` (colores, opacidad, bordes) |
| Transiciones de panel/menú | 200 ms `ease-out` (despliegue del menú móvil, cambio de lámina) |
| Animaciones decorativas | **Ninguna** (sin parallax, sin flotar, sin rebotes, sin contadores animados de cifras) |
| Carrusel | Autoplay 6 s; pausa en hover/foco/pestaña oculta; con `prefers-reduced-motion`: **sin autoplay y sin transición deslizante** |
| Skeleton | Pulso de opacidad 0.6→1, 1200 ms; estático con `prefers-reduced-motion` |
| Spinner | Rotación mientras carga (informa estado); con `prefers-reduced-motion` se reemplaza por texto "Cargando…" |
| Foco | Siempre visible (`:focus-visible`), nunca `outline: none` sin sustituto |
| Scroll | `scroll-behavior: smooth` solo con `@media (prefers-reduced-motion: no-preference)`; `scroll-margin-top` de 80 px en anclas por la barra fija |
| Parpadeos | Prohibidos: nada de `opacity` en bucle rápido ni cambios de layout en bucle |

---

## 9. Accesibilidad — checklist concreta

- [ ] **Táctil:** todo control ≥ 44 × 44 px (botones, filtros, filas seleccionables del ranking, controles del carrusel, menú móvil).
- [ ] **Foco visible:** `focus-visible` con anillo de 2 px + 2 px de separación (`anillo` en claro, `anillo-oscuro` en tinta); nunca outline suppress sin reemplazo.
- [ ] **Contraste AA:** solo combinaciones de §2.2; revisar especialmente texto sobre fotos (velo ≥ 0.88) y sobre lima (siempre `tinta`).
- [ ] **`alt`:** según §4.2; imágenes decorativas con `alt=""` (logo con texto visible, fondo del pie).
- [ ] **Landmarks:** un `<header>`, `<nav>`, `<main>`, `<footer>` por página; `aria-label` en navegaciones múltiples ("Principal", "Cuenta").
- [ ] **Encabezados:** un `h1` por pantalla; orden sin saltos; la landing usa `h2` por sección y `h3` en tarjetas.
- [ ] **Etiquetas:** todo campo con `<label>` asociado; ayuda con `aria-describedby`; errores con `aria-invalid` + `aria-describedby`.
- [ ] **Errores anunciados:** contenedores de error con `role="alert"`; éxitos con `role="status"`; resultados de filtro/paginación con `aria-live="polite"`.
- [ ] **Teclado:** carrusel (flechas), menú móvil (Esc + `aria-expanded`), diálogos (foco atrapado, Esc, retorno de foco), filas del ranking son `<button>` reales.
- [ ] **`prefers-reduced-motion`:** cubre carrusel, skeleton, spinner, smooth scroll (§8).
- [ ] **Sin dependencia del color:** toda etiqueta/estado/indicador lleva texto; las barras llevan cifras visibles.
- [ ] **Formularios:** `autocomplete` correcto (`email`, `current-password`, `new-password`, `name`, `tel`), tipos de teclado (`type="email"`, `inputmode`), mensajes de error en texto junto al campo (no solo `title`).
- [ ] **Idioma:** `<html lang="es">`; fechas con formato local; números con separadores consistentes (`tnum`).

---

## 10. Checklist anti-IA y de calidad

| Patrón prohibido | Cómo este diseño lo evita |
|---|---|
| Gradientes morados/azules/cian | No existe un solo gradiente en el sistema: fondos sólidos y velos planos (`rgba(23,32,26,0.88)`) |
| Glassmorphism | Sin `backdrop-filter`, sin fondos translúcidos; la barra es sólida `superficie` con borde 1 px |
| Grilla de 3 tarjetas idénticas sin jerarquía | La landing usa tres layouts distintos (A/B/C, §6.5); el catálogo de recompensas tiene primera tarjeta destacable y columna única en móvil; las listas son filas con jerarquía foto+texto |
| Sombras `shadow-xl` | Solo `shadow-sm` (0 1px 2px, 6 %); la regla está en `boxShadow` del config |
| `rounded-2xl` por defecto | Radios 2/4/6 px exclusivamente (`rounded-xs/sm/default`) |
| Emojis como íconos | Set SVG propio de 25 íconos con trazo 1.5 (§4.1); viñetas = cuadrados CSS |
| Copy de relleno | Todo texto es accionable o verificable contra la API: nombres de estado reales, mensajes reales del backend, guía concreta de bolsas, cifras del tablero |
| Texto lima sobre blanco | Prohibido por contraste (1.67:1) y auditado en §2.2 |
| Animación decorativa | §8: solo transiciones de estado de 150–200 ms |
| Imágenes genéricas de stock | Se usan exclusivamente los 15 recursos reales de `web/src/resources/` |

---

## 11. Pendientes y notas para @developer

1. **Orden de implementación sugerido:** (1) `tailwind.config.ts` con el `theme.extend` de §2.3 + import de fuentes y CSS base de §3.2; (2) iconos SVG (§4.1) en un módulo de íconos; (3) componentes base de §5 (Boton, Campo, Selector, Aviso, EtiquetaEstado, Esqueleto/EstadoCarga, EstadoVacio, EstadoError, Paginacion, DialogoConfirmacion, Tarjeta, BarraSesion); (4) layout landing §6; (5) portal §7 pantalla por pantalla; (6) pulido responsive y accesibilidad (§9).
2. **Archivos que implementarán esto (estructura del plan aprobado):** `tailwind.config.ts`, `src/estilos/index.css`, `src/api/recursos.ts` (imports tipados de `../resources/*.avif`), iconos en `src/componentes/ui/iconos/`, componentes base en `src/componentes/ui/`, layout en `src/componentes/layout/`, secciones del tablero en `src/componentes/tablero/`, reportes en `src/componentes/reportes/`, puntos en `src/componentes/puntos/`, páginas en `src/paginas/publicas/`, `src/paginas/ciudadano/` y `src/paginas/sistema/`, más `src/rutas/` y `src/sesion/` según el plan. Seguir la estructura del plan aprobado.
3. **Fuentes:** importar **solo** `@fontsource-variable/fraunces` y `@fontsource-variable/inter` en la entrada; sin CDN, sin terceras familias.
4. **Imágenes:** usar siempre las rutas reales de §4.2 (`.avif`, salvo `icon.png`); aplicar `loading="lazy"` + `decoding="async"` excepto logo y primera lámina del carrusel; no recomprimir.
5. **Errores:** todos los mensajes de error de servidor vienen en `{ error }` y se muestran **tal cual** (§5.8); las únicas cadenas fijas propias son las de validación local (espejo de Zod) y el texto de 429 sin `{ error }`. No reescribir ni traducir mensajes del backend.
6. **Tablero:** consumir `GET /tablero/publico` respetando orden y valores tal cual llegan; la única transformación permitida es el ancho de la barra visual (`kg / maxKg`).
7. **Fuera de alcance:** **RF03 no existe en la API — no crear ninguna pantalla, botón ni flujo para él**; no implementar módulos de escritorio (recolecciones, admin) en web; `GESTOR`/`ADMIN` solo ven `/`, `/perfil`, `/sin-acceso` (§7.10).
8. **Tests (contexto, no diseño):** los estados `loading`/`error`/`empty` definidos aquí deben ser identificables por el testing library (textos concretos, roles ARIA) para `vitest` + `jsdom`.
9. **Tokens primero:** cualquier valor de color/radio/sombra/tipografía debe salir de los tokens; si algo no está en este documento, se propone aquí antes de codificarse.
