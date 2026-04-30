# Motion System (A + C) — Design Spec

**Fecha**: 2026-04-30
**Estado**: aprobado para implementación
**Repo**: `alberto-portfolio` (Astro 6 estático, GitHub Pages)

---

## 1. Objetivo

Elevar el portfolio de Alberto a un nivel "premium / professional plus" mediante un sistema coherente de motion. Hoy el sitio es funcional y visualmente sólido (tema Cortex Coffee, layout editorial), pero estático: nada se mueve, nada reacciona. La meta es agregar el "plus profesional" que distingue portfolios de Awwwards/Stripe/Linear sin romper el tono editorial existente.

**Definición de éxito**:
1. La carga del hero produce una entrada animada que se siente intencional (no decorativa).
2. Mover el cursor sobre hero o cards produce respuesta táctil (depth tilt).
3. El scroll revela cada sección con un ritmo coherente.
4. Las transiciones entre `/es/` y `/en/` se sienten suaves.
5. Todo respeta `prefers-reduced-motion: reduce` con fallback a fade simple.
6. El bundle adicional no degrada Lighthouse Performance por debajo de 90.

---

## 2. Sistema de motion: A + C

Se eligieron 2 escuelas tras descartar B (magnetic cursor) y D (3D WebGL):

- **A — Editorial / kinetic typography + scroll storytelling**
  Inspiración: Apple, Stripe. Las palabras suben en cascada, las secciones se ensamblan al scrollear. Premium, lento, deliberado.

- **C — Depth tilt / parallax 3D**
  Inspiración: Linear, Arc. Capas que se separan en Z al mover el mouse. Cinematográfico.

**Combinación**: A define el ritmo narrativo (entrada, scroll); C aporta profundidad espacial (hero, cards). Coexisten sin interferir porque A actúa en tiempo de carga/scroll y C en tiempo de cursor.

---

## 3. Scope

### 3.1 Hero (`src/components/Hero.astro`)

**Entrada (A)**:
- "Hola." aparece primero (200ms delay).
- "Soy Alberto." entra después en color coral `--accent-coral` (360ms delay).
- Cada palabra del lead "Construyo productos agentic con LLMs" sube en cascada (delay 600-1100ms, stagger 100ms). La última palabra "LLMs." en color ámbar `--accent-amber`.
- Stats fade-up (1200ms delay).
- CTAs fade-up (1300ms delay).
- Easing: `cubic-bezier(0.22, 1, 0.36, 1)` (ease-out, "smooth landing").

**Depth tilt (C)** (solo desktop, hover):
- Container `.hero-grid` rota hasta ±10deg X, ±12deg Y según posición del cursor.
- Capas internas con `translateZ`:
  - Watermark "PORTFOLIO": -200px (fondo)
  - Stats: +20px
  - Greeting: +40px
  - Lead: +30px
  - CTAs: +50px
  - Foto frame: +60px (capa principal), -30px (marco trasero), +120px (tag flotante "Disponible 2026").
- Watermark se desplaza horizontalmente con paralaje según cursor X (±20px).
- Transición de retorno al `mouseleave`: 700ms con easing `cubic-bezier(0.2, 0.9, 0.3, 1.05)`.

### 3.2 Selected Work cards (`src/components/ProjectCard.astro`)

**Reveal en cascada al entrar al viewport (A)**:
- Cuando el grid de cards entra al viewport, cada card hace fade-up con stagger 80ms.
- Easing `cubic-bezier(0.22, 1, 0.36, 1)`.

**Depth tilt individual (C)** (solo desktop, hover):
- Cada card tiene perspective propia.
- Al hover: rota ±6deg X, ±8deg Y según cursor sobre la card.
- Imagen interna `translateZ(40px)`, título `translateZ(20px)`, tag/categoría `translateZ(60px)`.
- Sombra del card aumenta de `0 8px 20px` a `0 20px 40px` durante hover.

### 3.3 Section reveals (`src/components/Section.astro`)

Cada bloque `<Section>` (selected-work, building-now, pulsed deep dive, teaching, stack, contact) se anima al entrar al viewport:

- `<h2>` aplica kinetic reveal (palabras suben en cascada, igual lógica que hero pero más rápido — stagger 60ms, total < 800ms).
- Resto del contenido del slot `<Section>` (todo lo que no sea el `<h2>`): fade-up de 16px con 150ms delay después del título.
- Trigger: `IntersectionObserver` con `threshold: 0.15` y `rootMargin: -10% 0px`.
- Una sola vez por sección (no re-trigger al volver a scrollear).

### 3.4 Page transitions ES↔EN (`src/layouts/*.astro`)

Astro 6 soporta View Transitions API nativamente (`<ClientRouter />`).

- Habilitar `<ClientRouter />` en el layout principal.
- Definir `transition:name` en elementos persistentes (LangToggle, Footer). Nota: el portfolio actual no tiene logo separado; el "branding" vive dentro del Hero, que sí cambia entre páginas.
- Transición default: fade + slight scale (0.98 → 1).
- Duración: 400ms.

---

## 4. Stack técnico

| Capability | Stack | Peso | Por qué |
|---|---|---|---|
| Kinetic reveals + scroll storytelling | **GSAP 3.13 + ScrollTrigger** | ~35 KB gzip | Estándar industry para motion premium. API declarativa, perfecto para A. Loaded as Astro client island. |
| Depth tilt | **CSS variables + JS vanilla** | ~1 KB | No necesita lib. `transform: rotate3d` + `requestAnimationFrame` + `mousemove` debounced. Mejor performance que cualquier lib de tilt. |
| Page transitions | **Astro View Transitions API (nativo)** | 0 KB | Astro 6 lo soporta out-of-the-box. Sin router custom. |
| Reduced-motion fallback | **CSS media query + JS check** | 0 KB | Todo encapsulado en `@media (prefers-reduced-motion: reduce)`. JS verifica `window.matchMedia` antes de iniciar GSAP. |

**Total bundle agregado**: ~36 KB gzip.

---

## 5. Arquitectura

### 5.1 Estructura nueva

```
src/
├── lib/
│   └── motion/
│       ├── kinetic.ts          # GSAP wrapper para reveals tipográficos
│       ├── tilt.ts             # Vanilla depth tilt (mousemove → CSS vars)
│       ├── reveal.ts           # IntersectionObserver para section reveals
│       └── reduced-motion.ts   # check helper
├── components/
│   ├── motion/
│   │   ├── KineticHeading.astro    # <h2> con kinetic reveal
│   │   └── TiltCard.astro          # wrapper que aplica depth tilt
│   ├── Hero.astro                  # refactorizado para usar motion lib
│   ├── ProjectCard.astro           # refactorizado para usar TiltCard
│   └── Section.astro               # refactorizado para usar reveal observer
└── layouts/
    └── BaseLayout.astro            # agrega <ClientRouter />
```

### 5.2 Contratos por unidad

**`kinetic.ts`** — exporta `kineticReveal(element, options)`. Splitea texto en palabras (envueltas en `<span class="word">`), aplica GSAP timeline con stagger. Options: `delay`, `stagger`, `accent` (palabras a colorear).

**`tilt.ts`** — exporta `attachTilt(element, options)`. Listener `mousemove` debounced con `requestAnimationFrame`, escribe CSS vars `--tilt-x`, `--tilt-y` en el elemento. Devuelve función de cleanup. Options: `maxRotation`, `layers` (array de selectores con `translateZ`).

**`reveal.ts`** — exporta `observeReveal(elements, callback)`. Wrapper sobre `IntersectionObserver`. Llama `callback` cuando entran al viewport con threshold 0.15. Una sola vez por elemento.

**`reduced-motion.ts`** — exporta `prefersReduced()`. Helper one-liner: `window.matchMedia('(prefers-reduced-motion: reduce)').matches`.

### 5.3 Data flow

```
Hero.astro (build time)
  └─ renderiza HTML con palabras envueltas en .word
  └─ inicializa script (client:load)
       ├─ if (prefersReduced()) → fade simple, fin
       ├─ kineticReveal(greeting, lead, ctas) → GSAP timeline
       └─ attachTilt(heroGrid, { layers: [...] }) → mousemove listener
```

---

## 6. Accesibilidad (`prefers-reduced-motion`)

**Regla**: si el usuario tiene `prefers-reduced-motion: reduce`, todos los efectos se reemplazan por:
- Kinetic reveal → fade simple (200ms, sin movimiento).
- Depth tilt → desactivado (no listener `mousemove`).
- Section reveals → fade simple sin desplazamiento.
- Page transitions → instantánea (sin fade).

**Implementación dual**:
1. CSS: `@media (prefers-reduced-motion: reduce) { ... }` para fallbacks visuales.
2. JS: `if (prefersReduced()) return;` antes de inicializar GSAP / tilt.

**Adicional**:
- `aria-hidden="true"` se mantiene en watermark y vertical label (decorativos).
- Foco visible (focus-visible ring ámbar) ya existe en `tokens.css`, no se toca.
- Toda animación es decorativa: el contenido es legible y navegable sin JS.

---

## 7. Performance budget

| Métrica | Antes | Target post-impl | Cómo |
|---|---|---|---|
| Lighthouse Performance | ~98 | ≥90 | GSAP lazy-cargado, no bloquea LCP. |
| LCP | ~1.2s | <1.5s | Hero text es HTML estático; GSAP solo afecta entrada animada. |
| CLS | 0.00 | 0.00 | Reservar altura de elementos animados con CSS, no animar `height` ni `margin`. |
| Bundle JS | ~5 KB | ~41 KB | +36 KB GSAP. Aceptable para portfolio. |
| TBT | ~30ms | <100ms | GSAP timeline se ejecuta post-paint, vanilla tilt usa rAF. |

**Optimizaciones**:
- GSAP loaded como `client:load` (no `client:idle`) para que el reveal arranque ASAP, pero en chunk separado.
- Tilt listener solo se attachea si `matchMedia('(hover: hover) and (pointer: fine)').matches` (skip mobile).
- IntersectionObserver con `rootMargin` negativo evita over-triggering.

---

## 8. Testing

Hay infraestructura de tests existente: Vitest + Playwright.

### Vitest (unit)
- `lib/motion/reduced-motion.test.ts` — mock `matchMedia`, verificar que `prefersReduced()` devuelve true/false según media query.
- `lib/motion/kinetic.test.ts` — verificar que el splitter de palabras envuelve cada palabra en `<span class="word">`.
- `lib/motion/reveal.test.ts` — mock `IntersectionObserver`, verificar callback invocado al entrar al viewport.

### Playwright (e2e)
- `tests/motion-hero.spec.ts` — visitar `/es/`, verificar que después de 1500ms el greeting es visible y opacidad 1.
- `tests/motion-reduced.spec.ts` — emular `prefers-reduced-motion: reduce`, verificar que kinetic NO se ejecuta (greeting visible inmediato).
- `tests/page-transitions.spec.ts` — navegar de `/es/` a `/en/`, verificar que la transición se completa sin error consola.

### Manual QA
- Probar en Chrome desktop: hero tilt funciona.
- Probar en mobile (Chrome Android): tilt no se attachea, kinetic sí ejecuta.
- Probar con `prefers-reduced-motion: reduce` en DevTools: todo es fade simple.
- Probar con throttling 4G: GSAP no bloquea render inicial.

---

## 9. No-goals (explícitos)

- **No** se agrega 3D WebGL/Three.js (descartamos D durante brainstorming).
- **No** se agrega magnetic cursor (descartamos B — incoherente con A editorial).
- **No** se cambia tipografía, paleta, ni layout estructural.
- **No** se modifica copy ni i18n strings.
- **No** se agregan páginas ni rutas.
- **No** se modifica CMS ni content collections.
- **No** se introduce dependencias adicionales más allá de `gsap`.

---

## 10. Riesgos y mitigaciones

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| GSAP rompe SSR de Astro | media | alto | Loaded como `client:load`, nunca import en código server. |
| Depth tilt en touch devices da glitch | baja | medio | Guard con `matchMedia('(hover: hover)')`, skip en mobile/touch. |
| ScrollTrigger se rompe con View Transitions | media | medio | Re-init ScrollTrigger en evento `astro:after-swap`. |
| Bundle de 36 KB degrada Lighthouse | baja | medio | Verificar Lighthouse post-impl; si baja de 90, code-split GSAP por ruta. |
| Animación se siente "demasiado" en el hero | media | bajo | Stagger y duración configurables; iterar tras review visual. |

---

## 11. Plan de implementación (alto nivel)

El plan detallado paso-a-paso se generará con `writing-plans` skill después de la aprobación de este spec. Estructura tentativa:

1. **Setup** — instalar GSAP, crear estructura `lib/motion/`, agregar `prefers-reduced-motion` helper.
2. **Hero** — refactor `Hero.astro` con kinetic + depth tilt.
3. **ProjectCard / TiltCard** — extraer wrapper `TiltCard.astro`, aplicar a cards.
4. **Section reveals** — `KineticHeading.astro`, integrar en `Section.astro`, observer.
5. **Page transitions** — habilitar `<ClientRouter />` en `BaseLayout.astro`.
6. **Tests** — unit + e2e según sección 8.
7. **QA manual + Lighthouse** — validar perf budget y reduced-motion.

---

## 12. Referencias

- Hero mockup interactivo (visto en brainstorm session 2026-04-30): `.superpowers/brainstorm/1862-1777559442/content/hero-mockup.html`.
- Astro View Transitions: https://docs.astro.build/en/guides/view-transitions/
- GSAP ScrollTrigger: https://gsap.com/docs/v3/Plugins/ScrollTrigger/
- Tokens existentes: `src/styles/tokens.css`.
- Componentes a refactorizar: `src/components/Hero.astro`, `src/components/Section.astro`, `src/components/ProjectCard.astro`.

---

## 13. Decisiones clave (registro)

- **2026-04-30**: usuario eligió A+C tras ver demos vivos en visual companion. Descartó B (magnetic, "incoherente con tono editorial") y D (3D WebGL, "rompe coherencia A+C").
- **2026-04-30**: usuario aprobó hero mockup completo (kinetic + depth tilt + watermark con paralaje + foto en 3 capas).
- **2026-04-30**: stack decidido por Cortex sin consulta — GSAP+ScrollTrigger por ser estándar industry; vanilla tilt por performance; View Transitions nativas por simplicidad. Si se valida con review humano, queda fijo.
