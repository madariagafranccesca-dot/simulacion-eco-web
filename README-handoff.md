# Simulab · README de handoff para Claude Code Web

Aplicación web estática y responsiva con **8 simulaciones interactivas** de economía y operaciones (mercados, finanzas, inventarios, cadena de suministro y colas). Este documento es la especificación para implementarla. Va acompañado de:

- **Mockups** en el canvas de diseño *Simulab · Simulaciones económicas* (12 artboards: inicio, sistema visual, 8 simulaciones de escritorio, móvil y tableta). Los artboards de simulación son **prototipos funcionales**: sus sliders, gráficas y botones Ejecutar / Pausar / Reiniciar funcionan.
- **`sims-reference.js`**: implementación de referencia de todos los modelos (la misma que corre dentro de cada artboard, en su método `models()`). Los valores esperados de las pruebas de este documento salen de ese código. Pórtalo a módulos ES en `public/js/lib/` y `public/js/sims/` sin cambiar el algoritmo, o las pruebas con semilla dejarán de coincidir.

Idioma de la interfaz: **español**. Formato numérico: `es-MX` (punto decimal, coma de miles: `1,200.5`). Moneda genérica `$`.

---

## 1. Restricciones del stack (no negociables)

| Capa | Tecnología | Versión | Motivo |
|---|---|---|---|
| Estructura / UI | HTML5 semántico | Estándar vivo | Lo que genera Claude Design; no requiere compilación. |
| Estilos | CSS nativo (variables CSS, nesting, container queries, `clamp()`) | CSS actual (navegadores modernos) | Diseño responsivo sin Tailwind (que en producción sí requiere compilar). Los tokens de diseño pasan directo a variables CSS. |
| Lógica de simulación | JavaScript ES2022 con módulos ES (`<script type="module">`) | ES2022 | Cada simulación es un módulo puro (entradas → salidas), fácil de probar. El navegador lo ejecuta sin bundler. |
| Reactividad de controles | Alpine.js | 3.17.x (fijar el último parche) | Liga sliders e inputs al estado con `x-data` y `x-model` desde el HTML, sin compilar. |
| Gráficas | Chart.js (build UMD `chart.umd.min.js`) | 4.5.1 | Curvas, inventario en el tiempo, órdenes por eslabón y longitud de cola. El build UMD no tiene dependencias (el ESM importa `@kurkle/color`). |
| Fórmulas | KaTeX | 0.19.1 | EOQ, ROP, interés compuesto, Little y M/M/1 con notación matemática, sin servidor. |
| Animaciones / diagramas de flujo | SVG nativo + `requestAnimationFrame` | Estándar | Cadena del Beer Game y entidades en la cola. Sin librería. |
| Aleatoriedad y estadística | PRNG con semilla (mulberry32), Box-Muller (normal), exponencial y Poisson, programados en JS | — | Simulaciones reproducibles: misma semilla, mismo resultado. |
| Navegación | Rutas con hash (`#/eoq`, `#/beer-game`) | — | No requiere reglas de SPA ni redirecciones en Cloudflare. |
| Persistencia | `localStorage` + parámetros en la URL | — | Guarda escenarios y comparte enlaces con parámetros. Sin backend. |
| Pruebas (opcional) | `node --test` sobre los módulos puros | Node 24 LTS | Valida fórmulas contra casos conocidos sin dependencias. |
| Repositorio | GitHub | — | Fuente única; Cloudflare se conecta al repo. |
| Hosting | Cloudflare Workers con Static Assets (solo assets, sin script) | Wrangler 4.x (≥ 4.34) | Gratuito, URL pública `*.workers.dev`. Alternativa: Cloudflare Pages. |
| Runtime de despliegue | Node.js (solo en el build de Cloudflare) | 24 LTS (`.node-version`) | Solo lo usa `npx wrangler deploy` para subir archivos. No compila nada de la app. |

Reglas derivadas:

1. **Sin compilación.** Nada de bundlers, transpiladores, TypeScript, Sass, PostCSS ni Tailwind. Lo que está en `public/` es exactamente lo que se sirve.
2. **Sin frameworks SPA.** Nada de React, Vue, Svelte, Angular ni routers de terceros. Alpine.js es el único framework y solo para ligar controles.
3. **Rutas por hash.** Todas las rutas son `#/…`. Los parámetros van dentro del hash: `#/eoq?D=1200&S=50&H=2`.
4. **Librerías locales.** Copiar Alpine, Chart.js y KaTeX (con sus fuentes) a `public/vendor/` con versión exacta en el nombre de carpeta; registrar las versiones en `public/vendor/VERSIONS.md`. No depender de un CDN en producción.
5. **Módulos puros.** Los archivos de `js/sims/` y `js/lib/` no tocan el DOM, `window`, `localStorage` ni `Math.random`. Toda aleatoriedad entra por una semilla.

## 2. Estructura del repositorio

```
/
├─ public/                       ← único directorio que se publica
│  ├─ index.html                 ← shell: barra superior, navegación, <main> con una <section> por ruta
│  ├─ css/
│  │  ├─ tokens.css              ← variables de la sección 6
│  │  ├─ base.css                ← reset, tipografía, foco, utilidades
│  │  └─ components.css          ← toolbar, panel, field, kpi, chart, formula, card, chip
│  ├─ js/
│  │  ├─ app.js                  ← registra Alpine.data(...) de cada simulación y Alpine.store('route')
│  │  ├─ router.js               ← lee/escribe location.hash, parsea ?query del hash
│  │  ├─ lib/
│  │  │  ├─ random.js            ← mulberry32, normal (Box-Muller), expo, poisson
│  │  │  ├─ stats.js             ← mean, variance (n−1), invNorm (Acklam), factorial
│  │  │  └─ format.js            ← fmt(x, dec) con es-MX
│  │  ├─ sims/                   ← módulos puros (sección 3 y 4)
│  │  │  ├─ supply-demand.js
│  │  │  ├─ compound-interest.js
│  │  │  ├─ eoq.js
│  │  │  ├─ inventory.js         ← demandSeries, safety, simInventory (compartido por 04 y 05)
│  │  │  ├─ reorder-point.js
│  │  │  ├─ review-systems.js
│  │  │  ├─ bullwhip.js
│  │  │  ├─ beer-game.js
│  │  │  └─ queues.js            ← mmc (Erlang C), simQueue (eventos discretos), serialLine
│  │  └─ ui/
│  │     ├─ chart.js             ← crea/actualiza instancias Chart.js + tabla alternativa
│  │     ├─ formula.js           ← katex.render sobre [data-tex]
│  │     ├─ sim-controller.js    ← máquina de estados Ejecutar/Pausar/Reiniciar
│  │     ├─ persist.js           ← localStorage + parámetros en URL
│  │     └─ anim/
│  │        ├─ beer-chain.js     ← SVG + requestAnimationFrame
│  │        └─ queue-lane.js     ← SVG + requestAnimationFrame
│  └─ vendor/
│     ├─ alpinejs-3.17.x/cdn.min.js
│     ├─ chartjs-4.5.1/chart.umd.min.js
│     ├─ katex-0.19.1/{katex.min.js, katex.min.css, fonts/}
│     └─ VERSIONS.md
├─ tests/                        ← *.test.js para node --test
├─ wrangler.jsonc
├─ package.json
├─ .node-version                 ← 24
└─ README.md
```

Orden de scripts en `index.html` (los módulos registran `Alpine.data` en el evento `alpine:init`, así que deben ir **antes** que Alpine):

```html
<link rel="stylesheet" href="vendor/katex-0.19.1/katex.min.css">
<script src="vendor/chartjs-4.5.1/chart.umd.min.js"></script>
<script src="vendor/katex-0.19.1/katex.min.js"></script>
<script type="module" src="js/app.js"></script>
<script defer src="vendor/alpinejs-3.17.x/cdn.min.js"></script>
```

## 3. Mapa de pantallas → módulos

Cada pantalla de simulación tiene la misma anatomía (ver artboards): barra superior → navegación de simulaciones → título y ruta → **toolbar** (Ejecutar, Pausar, Reiniciar, chip de estado, semilla, Valores por defecto, Guardar, Compartir) → **panel de parámetros** (sliders) junto a **resultados** (KPI + gráficas + tabla alternativa) → **bloque de fórmulas** (KaTeX) → **4 tarjetas de explicación**: ¿Qué simula?, Parámetros, Efectos, Utilidad en los negocios. El texto de esas tarjetas está escrito en los artboards: cópialo tal cual.

| Ruta | Artboard | Módulo puro | Componente Alpine | Componentes visuales |
|---|---|---|---|---|
| `#/` | `Main.dc.html` | — | — | hero, 8 tarjetas de simulación, “Cómo se usa en clase” |
| `#/oferta-demanda` | `OfertaDemanda.dc.html` | `sims/supply-demand.js` | `simSupplyDemand` | 7 sliders, 6 KPI, gráfica de líneas con punto de equilibrio, gráfica de telaraña |
| `#/interes-compuesto` | `InteresCompuesto.dc.html` | `sims/compound-interest.js` | `simCompound` | 6 sliders + select, 6 KPI, gráfica de 4 líneas |
| `#/eoq` | `EOQ.dc.html`, `EOQ-movil.dc.html` | `sims/eoq.js` | `simEoq` | 5 sliders, 6 KPI, curvas de costo con marcas Q* y Q, diente de sierra |
| `#/punto-reorden` | `PuntoReorden.dc.html` | `sims/reorder-point.js` (+ `inventory.js`) | `simReorder` | 6 sliders + semilla, 7 KPI, inventario escalonado con ROP y SS, demanda diaria |
| `#/revision` | `Revision.dc.html` | `sims/review-systems.js` (+ `inventory.js`) | `simReview` | 7 sliders + semilla, 4 KPI, 2 series escalonadas, tabla comparativa |
| `#/efecto-latigo` | `EfectoLatigo.dc.html` | `sims/bullwhip.js` | `simBullwhip` | 5 sliders + casilla + semilla, 4 KPI, 5 series, barras de amplificación (escala log) |
| `#/beer-game` | `BeerGame.dc.html` | `sims/beer-game.js` | `simBeerGame` | modo Automático/Jugador, 6 sliders + semilla, 4 KPI, cadena SVG animada, pedidos, inventario neto |
| `#/colas` | `Colas.dc.html`, `Colas-tableta.dc.html` | `sims/queues.js` | `simQueues` | 4 + 4 sliders + semilla, 8 + 4 KPI, carril de cola SVG animado, clientes en sistema, barras de utilización por estación |
| (guía) | `Tokens.dc.html` | — | — | tokens, tipografía, breakpoints, estados, componentes |

En los mockups los enlaces apuntan a otros artboards (`EOQ.dc.html`); en la app son las rutas con hash de esta tabla.

## 4. Contrato de cada simulación

Convenciones: cada módulo exporta una función `run(params) → result` pura y un objeto `PARAMS` con la definición de sus entradas (`{key, label, min, max, step, default, unit}`) que usa la UI para construir sliders y validar la URL. Los valores fuera de rango se recortan (`clamp`) al rango. Las tasas de colas están **por hora** y los tiempos se muestran en **minutos** (× 60).

Gráficas Chart.js: `type: 'line'`, `animation: false` durante la corrida, `parsing: false` con `{x, y}`, ejes lineales; series escalonadas con `stepped: 'before'`; series de referencia con `borderDash: [6, 5]`. Colores de la sección 6, en el orden de las leyendas de los mockups.

### 01 · Oferta y demanda — `supply-demand.js`

| Parámetro | Clave | Rango | Paso | Defecto | Unidad |
|---|---|---|---|---|---|
| Demanda máxima | `a` | 40 – 200 | 1 | 100 | unidades |
| Sensibilidad de la demanda | `b` | 0.5 – 5 | 0.1 | 2 | u por $ |
| Intercepto de la oferta | `c` | −60 – 40 | 1 | −20 | unidades |
| Sensibilidad de la oferta | `d` | 0.5 – 5 | 0.1 | 1.5 | u por $ |
| Impuesto por unidad | `tax` | 0 – 20 | 0.5 | 0 | $ |
| Precio máximo (0 = sin control) | `ceiling` | 0 – 60 | 1 | 0 | $ |
| Precio inicial de la telaraña | `P0` | 0 – 60 | 1 | 45 | $ |

Modelo: `Qd = a − bP`, `Qs = c + d(P − t)`. `P* = (a − c + d·t)/(b + d)`, `Q* = a − bP*`, `Ps = P* − t`. Excedentes: `EC = ½·Q*·(a/b − P*)`, `EP = ½·Q*·(Ps + c/d)`. Recaudación `t·Q*`; pérdida irrecuperable `½·t·(Q₀ − Q*)` con `Q₀` sin impuesto. Escasez si `0 < Pmax < P*`: `Qd(Pmax) − Qs(Pmax)`. Telaraña (20 periodos): `Qs,t = c + d(P_t − t)`, `P_{t+1} = max(0, (a − Qs,t)/b)`; converge si `d < b`.

KaTeX: `Q_d = a - bP`, `Q_s = c + d(P - t)`, `P^* = \frac{a - c + dt}{b + d}`, `P_{t+1} = \frac{a - Q_{s,t}}{b}`.

Salidas → gráfica: curvas de demanda y oferta (y oferta sin impuesto punteada; línea de precio máximo) con eje X = cantidad 0…a, eje Y = precio 0…a/b y punto de equilibrio → **“Curvas de oferta y demanda”**. `cobweb[0..20]` + línea `P*` → **“Dinámica de ajuste del precio”** (es la serie que avanza con Ejecutar). KPI: P*, Q*, EC, EP, recaudación · pérdida irrecuperable, escasez o “Converge/Oscila”.

### 02 · Interés compuesto y decisiones financieras — `compound-interest.js`

| Parámetro | Clave | Rango | Paso | Defecto | Unidad |
|---|---|---|---|---|---|
| Capital inicial | `pv` | 0 – 100,000 | 500 | 10,000 | $ |
| Tasa nominal anual | `rate` | 0 – 30 | 0.25 | 8 | % |
| Capitalización | `m` | {1, 2, 4, 12, 365, 0 = continua} | — | 12 | veces/año |
| Plazo | `years` | 1 – 40 | 1 | 10 | años |
| Aporte por periodo | `pmt` | 0 – 2,000 | 10 | 100 | $ por periodo (mensual si continua) |
| Tasa de la opción B | `rateB` | 0 – 30 | 0.25 | 5 | % |
| Inflación anual | `inflation` | 0 – 15 | 0.25 | 4 | % |

Modelo (i = r/m, N = m·n): `VF = VP(1+i)^N + PMT·((1+i)^N − 1)/i` (si i = 0: `VP + PMT·N`). Continua: `VF = VP·e^{rn} + 12·PMT·(e^{rn} − 1)/r`. `TEA = (1 + r/m)^m − 1` (continua `e^r − 1`). Valor real `VF/(1+π)^n`. Años para duplicar `ln 2 / ln(1+TEA)`. Total aportado `VP + PMT·m·n`.

KaTeX: `VF = VP\left(1+\frac{r}{m}\right)^{mn} + PMT\,\frac{\left(1+\frac{r}{m}\right)^{mn}-1}{r/m}`, `VF = VP\,e^{rn}`, `TEA = \left(1+\frac{r}{m}\right)^{m} - 1`.

Salidas → gráfica **“Crecimiento del saldo”** por año: A, B, aportado (punteada), valor real de A (punteada). KPI: VF A, intereses ganados, TEA, poder adquisitivo final, ventaja A − B, años para duplicar. Ejecutar avanza año por año.

### 03 · Cantidad económica de pedido — `eoq.js`

| Parámetro | Clave | Rango | Paso | Defecto | Unidad |
|---|---|---|---|---|---|
| Demanda anual | `D` | 100 – 10,000 | 50 | 1,200 | u/año |
| Costo por pedido | `S` | 5 – 500 | 5 | 50 | $ |
| Costo de mantener | `H` | 0.25 – 20 | 0.25 | 2 | $/u·año |
| Tiempo de entrega | `L` | 0 – 30 | 1 | 5 | días |
| Lote a comparar | `Qc` | 20 – 1,000 | 5 | 300 | u |

Modelo (año de 365 días): `Q* = √(2DS/H)`, `CT(Q) = DS/Q + HQ/2`, `N = D/Q*`, `T = 365·Q*/D`, `ROP = (D/365)·L`, sobrecosto `= CT(Qc)/CT(Q*) − 1`. Diente de sierra diario para `Qc`: `inv(t) = Qc − ((D/365)·t mod Qc)`.

KaTeX: `Q^* = \sqrt{\frac{2DS}{H}}`, `CT(Q) = \frac{D}{Q}S + \frac{Q}{2}H`, `ROP = \frac{D}{365}L`.

Salidas → **“Costos anuales según el tamaño del lote”** (mantener, pedir, total; eje X de 0 a max(3Q*, 1.2Qc); eje Y hasta 2.2·CT*; marcas en Q* y Qc). **“Inventario durante el año”** (diente de sierra de 0 a 365 + línea ROP; avanza con Ejecutar). KPI: Q*, CT*, N, T, ROP, sobrecosto.

### 04 · Punto de reorden con demanda variable — `reorder-point.js` (+ `inventory.js`)

| Parámetro | Clave | Rango | Paso | Defecto | Unidad |
|---|---|---|---|---|---|
| Demanda diaria promedio | `dMean` | 5 – 60 | 1 | 20 | u/día |
| Desviación estándar diaria | `dSd` | 0 – 20 | 0.5 | 8 | u/día |
| Tiempo de entrega | `L` | 1 – 15 | 1 | 4 | días |
| Nivel de servicio | `service` | 50 – 99.5 | 0.5 | 90 | % |
| Cantidad por pedido | `Q` | 20 – 600 | 10 | 140 | u |
| Horizonte | `days` | 30 – 365 | 5 | 180 | días |
| Semilla | `seed` | entero ≥ 1 | 1 | 42 | — |

Modelo: `z = Φ⁻¹(NS)` (Acklam), `SS = z·σd·√L`, `ROP = d̄·L + SS`. Demanda `D_t = max(0, round(d̄ + σd·N(0,1)))` con `normal(mulberry32(seed))` (Box-Muller consume 2 números por muestra). Simulación diaria con **ventas perdidas**: (1) llegan pedidos con `at === t`; (2) se atiende la demanda; (3) `IP = disponible + en tránsito`; si `IP ≤ ROP` se pide `Q` que llega en `t + L`. Inventario inicial `round(ROP + Q)`.

KaTeX: `SS = z\,\sigma_d\sqrt{L}`, `ROP = \bar d\,L + SS`, `z = \Phi^{-1}(NS)`.

Salidas → **“Inventario disponible por día”** (escalonada + ROP + SS), **“Demanda diaria simulada”** (+ media). KPI: z, SS, ROP, tasa de surtido `1 − perdidas/demanda`, días con faltante, inventario promedio, pedidos emitidos. Los KPI se recalculan con la serie hasta el día actual mientras corre.

### 05 · Sistemas de revisión (continua vs. periódica) — `review-systems.js` (+ `inventory.js`)

Mismos parámetros que 04 más **periodo de revisión** `T` (1 – 30, paso 1, defecto 7 días).

Modelo: Continua (Q, ROP) igual que 04. Periódica (T, S): `SS = z·σd·√(T+L)`, `S = d̄(T+L) + SS`; en los días con `t mod T === 0` se pide `max(0, round(S − IP))`; inventario inicial `round(S)`. **Ambas políticas reciben la misma serie de demanda.**

KaTeX: `S = \bar d\,(T+L) + z\,\sigma_d\sqrt{T+L}`, `q_t = S - IP_t`.

Salidas → **“Inventario disponible: continua vs. periódica”** (dos escalonadas) y **tabla comparativa** (regla, horizonte protegido, SS, pedidos, inventario promedio, unidades perdidas, tasa de surtido). KPI: ROP, S, inventario extra de la periódica, faltantes.

### 06 · Efecto látigo — `bullwhip.js`

| Parámetro | Clave | Rango | Paso | Defecto | Unidad |
|---|---|---|---|---|---|
| Tiempo de reposición | `L` | 1 – 8 | 1 | 2 | periodos |
| Periodos del promedio móvil | `p` | 1 – 16 | 1 | 4 | periodos |
| Demanda promedio del cliente | `dMean` | 20 – 300 | 5 | 100 | u |
| Desviación del cliente | `dSd` | 1 – 40 | 1 | 10 | u |
| Periodos simulados | `periods` | 40 – 300 | 10 | 100 | — |
| Sin pedidos negativos | `clip` | booleano | — | true | — |
| Semilla | `seed` | entero ≥ 1 | 1 | 42 | — |

Modelo (sin redondeo): `D_t = μ + σ·N(0,1)`. Para cada eslabón k = 1..4 con entrada `x` (k = 1: D; luego los pedidos del eslabón anterior): `F_t = promedio(x_{t−p+1..t})` (con los disponibles al inicio), `S_t = L·F_t`, `q_t = x_t + (S_t − S_{t−1})` (`S_{−1} = S_0`), `q_t = max(0, q_t)` si `clip`. Amplificación `Var(q_k)/Var(D)` con varianza muestral (n−1) descartando `min(20, ⌊periods/4⌋)` periodos de calentamiento. Referencia teórica por eslabón (Chen et al., 2000): `1 + 2L/p + 2L²/p²`; acumulada `(·)^k`.

KaTeX: `S_t = L\,\hat F_t`, `q_t = D_t + (S_t - S_{t-1})`, `\frac{Var(q)}{Var(D)} \ge 1 + \frac{2L}{p} + \frac{2L^2}{p^2}`.

Salidas → **“Pedidos por eslabón”** (cliente + 4 eslabones), **barras de amplificación** (ancho ∝ `ln(1+ratio)`), KPI: amplificación del minorista, cota teórica, amplificación en la fábrica, desviación de la fábrica.

### 07 · Beer Game (versión simplificada) — `beer-game.js`

| Parámetro | Clave | Rango | Paso | Defecto | Unidad |
|---|---|---|---|---|---|
| Corrección del inventario | `alpha` | 0 – 1 | 0.05 | 0.30 | — |
| Atención a la línea de suministro | `beta` | 0 – 1 | 0.05 | 0.15 | — |
| Suavizamiento del pronóstico | `theta` | 0.05 – 1 | 0.05 | 0.25 | — |
| Inventario deseado | `target` | 0 – 40 | 1 | 12 | cajas |
| Ruido de la demanda | `noise` | 0 – 3 | 0.5 | 1 | cajas |
| Semanas | `weeks` | 20 – 52 | 1 | 36 | semanas |
| Semilla | `seed` | entero ≥ 1 | 1 | 42 | — |

Constantes: envío `shipDelay = 2` semanas, pedido `orderDelay = 1` semana (la fábrica produce con retraso de 2), inventario inicial 12, tuberías iniciales llenas con 4, demanda base 4 → 8 desde la semana 5 (`stepWeek = 4`, índice 0), costo 0.5 por caja en inventario y 1 por caja pendiente por semana.

Semana w: demanda `max(0, round(base + noise·N(0,1)))`. **Fase 1** (roles 0→3): recibir la cabeza de su tubería de envío; tomar el pedido entrante (rol 0 = demanda; otros = cabeza de su tubería de pedidos); enviar `min(inv, pendientes + entrante)`, el resto queda pendiente; lo enviado entra a la cola de envío del rol de abajo. **Fase 2** (roles 0→3): `Ê = θ·entrante + (1−θ)·Ê`; `O = max(0, round(Ê + α(S* − (inv − pend) − β·enPedido)))`; en modo jugador el rol 0 usa el pedido tecleado; el pedido entra a la tubería de pedidos del rol de arriba (la fábrica, a su propia tubería de producción); se acumula el costo. `enPedido` = pedido acumulado − recibido.

KaTeX: `\hat E_t = \theta D_t + (1-\theta)\hat E_{t-1}`, `O_t = \max\left(0,\ \hat E_t + \alpha\,(S^* - S_t - \beta\,SL_t)\right)`.

Salidas → **cadena animada** (inventario, pendientes, último pedido y costo de cada rol en la semana actual), **“Pedidos semanales por eslabón”**, **“Inventario neto”**. KPI: costo total, costo del minorista, `Var(pedidos fábrica)/Var(demanda)`, pico de pedidos de la fábrica. Modo **Jugar como minorista**: cada clic en “Enviar pedido” avanza una semana; Ejecutar y Pausar quedan deshabilitados; Reiniciar borra los pedidos del jugador.

### 08 · Teoría de colas y cuellos de botella — `queues.js`

| Parámetro | Clave | Rango | Paso | Defecto | Unidad |
|---|---|---|---|---|---|
| Tasa de llegadas | `lambda` | 0.5 – 20 | 0.1 | 4 | clientes/h |
| Tasa de servicio por servidor | `mu` | 0.5 – 20 | 0.1 | 5 | clientes/h |
| Servidores | `c` | 1 – 6 | 1 | 1 | — |
| Horas simuladas | `hours` | 8 – 500 | 4 | 100 | h |
| Llegadas a la línea | `lam2` | 0.5 – 10 | 0.1 | 3.5 | u/h |
| Capacidad estación 1, 2, 3 | `mu1`, `mu2`, `mu3` | 0.5 – 12 | 0.1 | 6, 4, 5 | u/h |
| Semilla | `seed` | entero ≥ 1 | 1 | 42 | — |

Modelo analítico M/M/c: `a = λ/μ`, `ρ = a/c`; si `ρ ≥ 1` → inestable (L, Lq, W, Wq = ∞, Pw = 1). Si no: `P0 = [Σ_{k<c} a^k/k! + a^c/(c!(1−ρ))]⁻¹`, `Pw = a^c/(c!(1−ρ))·P0` (Erlang C), `Lq = Pw·ρ/(1−ρ)`, `Wq = Lq/λ`, `W = Wq + 1/μ`, `L = λW`. Simulación por eventos discretos: llegadas `expo(λ)`, servicio `expo(μ)`, FIFO, `c` servidores; L simulado = promedio ponderado en el tiempo; serie muestreada en 200 intervalos. Línea en serie (red de Jackson): cada estación M/M/1 con la misma λ; capacidad `min μ_i`; throughput `min(λ, capacidad)`; cuello de botella = mayor utilización; WIP `Σ L_i`; tiempo de ciclo `Σ W_i`.

KaTeX: `\rho = \frac{\lambda}{c\mu}`, `L = \frac{\rho}{1-\rho}`, `L_q = \frac{\rho^2}{1-\rho}`, `W = \frac{1}{\mu-\lambda}`, `L = \lambda W`.

Salidas → **carril de cola animado** (servidores ocupados/libres y clientes en fila en la hora actual, máximo 14 círculos + “+n”), **“Clientes en el sistema”** (escalonada + L teórico punteado), **tarjetas de estación** con barra de utilización y etiqueta “Cuello de botella”. KPI de la cola (8) y de la línea (4).

## 5. Casos de prueba (`tests/*.test.js`, `node --test`)

Tolerancia por defecto `1e-6` relativa para fórmulas cerradas; los valores con semilla deben coincidir **exactamente** (o a 1e-9) si se porta el algoritmo de referencia sin cambios.

| # | Módulo | Entrada | Resultado esperado |
|---|---|---|---|
| T1 | random | `mulberry32(42)` tres llamadas | 0.6011037519, 0.4482905590, 0.8524657935 |
| T2 | stats | `invNorm(0.95)`, `invNorm(0.90)`, `invNorm(0.99)` | 1.644854, 1.281552, 2.326348 (±1e-6) |
| T3 | supply-demand | a=100, b=2, c=−20, d=2, t=0 | P* = 30, Q* = 40, EC = 400, EP = 400 |
| T4 | supply-demand | igual que T3 con t=10 | P* = 35, Ps = 25, Q* = 30, recaudación 300, pérdida irrecuperable 50 |
| T5 | supply-demand | igual que T3 con Pmax = 20 | escasez = 40 |
| T6 | supply-demand | defaults (d = 1.5) | P* = 34.2857, Q* = 31.4286; telaraña converge; d = b = 2 con P0 = 40 oscila 40, 20, 40, 20… |
| T7 | compound | VP=1000, r=10%, m=1, n=10 | VF = 2,593.74 |
| T8 | compound | VP=1000, r=10%, continua, n=10 | VF = 2,718.28 |
| T9 | compound | VP=10,000, r=8%, m=12, n=10, PMT=0 | VF = 22,196.40 |
| T10 | compound | defaults (PMT=100, rB=5%, π=4%) | VF A = 40,491.01; VF B = 31,998.32; TEA = 8.300%; real = 27,354.27; duplica en 8.69 años |
| T11 | eoq | D=1,200, S=50, H=2 | **Q* ≈ 244.9** (244.94897), CT* = 489.90, N = 4.899, T = 74.5 días |
| T12 | eoq | igual con L=5, Qc=300 | ROP = 16.44; sobrecosto = 2.06% |
| T13 | eoq | propiedad | `CT(1.25·Q*)/CT(Q*) = 1.025` para cualquier D, S, H |
| T14 | inventory | `demandSeries({dMean:20, dSd:5, days:5, seed:42})` | 15, 19, 11, 14, 17 |
| T15 | reorder-point | dMean=20, dSd=5, L=4, NS=95% | z = 1.6449, SS = 16.45, ROP = 96.45 |
| T16 | reorder-point | defaults (σd = 8, NS 90%, seed 42, 180 días) | ROP = 100.50; 26 pedidos; 8 unidades perdidas; 1 día con faltante; surtido 99.78%; inventario promedio 91.48 |
| T17 | review-systems | defaults + T = 7 | periódica: S = 254.00, SS = 34.00, 26 pedidos, 0 perdidas, inventario promedio 114.45 (> continua 91.48) |
| T18 | bullwhip | L=2, p=4 | cota teórica = 2.5 |
| T19 | bullwhip | defaults (seed 42, 100 periodos, clip) | ratios ≈ 2.603, 7.871, 25.975, 75.020; **estrictamente crecientes** |
| T20 | bullwhip | seed 7, 5,000 periodos, sin clip | ratio del minorista en 2.5 ± 0.1 |
| T21 | beer-game | defaults (**semilla 42**) | Var(pedidos)/Var(demanda) por rol ≈ 6.32, 23.74, 52.04, **74.26**: amplificación medible > 1 y creciente; costo total 3,623.5 |
| T22 | beer-game | igual con β = 1 | ratio de la fábrica ≈ 4.82 (< 74.26) y costo total 1,818.5: atender la línea de suministro reduce el látigo |
| T23 | beer-game | determinismo | dos corridas con la misma semilla producen arreglos idénticos; semillas distintas producen demandas distintas |
| T24 | queues | M/M/1, **λ = 4, μ = 5** | **ρ = 0.8, L = 4**, Lq = 3.2, W = 1 h, Wq = 0.8 h, Pw = 0.8 |
| T25 | queues | M/M/2, λ = 4, μ = 5 | ρ = 0.4, P0 = 0.428571, Pw = 0.228571, Lq = 0.152381, L = 0.952381 |
| T26 | queues | M/M/3, λ = 10, μ = 4 | Pw = 0.702247, Lq = 3.511236, L = 6.011236 |
| T27 | queues | λ = 5, μ = 5, c = 1 | inestable (L = ∞) |
| T28 | queues | ley de Little | `L === λ·W` en todo caso estable |
| T29 | queues | simQueue λ=4, μ=5, c=1, seed 42, 5,000 h | L simulado = 3.948 (dentro de ±5% de 4) |
| T30 | queues | serialLine λ=3.5, μ=(6, 4, 5) | cuello de botella = estación 2 (ρ = 0.875); capacidad 4; WIP 10.733; tiempo de ciclo 3.067 h |

## 6. Tokens de diseño, breakpoints y estados de UI

Tipografías (Google Fonts, autoalojar en `vendor/` o usar `css2?family=…`): **Space Grotesk** 500/600/700 (títulos), **Inter** 400/500/600 (texto), **IBM Plex Mono** 400/500 (números, rutas, KPI). Fórmulas con KaTeX.

```css
:root {
  --color-bg: #F5F6F3;        --color-surface: #FFFFFF;   --color-ink: #16191D;
  --color-muted: #4F5761;     --color-line: #DCDED8;      --color-line-soft: #E6E8E2;
  --color-accent: #1F4FB8;    --color-accent-hover: #163B8A; --color-accent-soft: #EEF2FB;
  --color-accent-2: #C2410C;  --color-series-3: #0F766E;  --color-series-4: #6B3FA0;
  --color-ref: #6B7280;       --color-ok: #1E7A46;        --color-warn: #B86A00;
  --color-danger: #B42318;
  --font-display: 'Space Grotesk', Inter, system-ui, sans-serif;
  --font-body: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --font-mono: 'IBM Plex Mono', ui-monospace, Menlo, Consolas, monospace;
  --fs-h1: clamp(28px, 3.2vw, 40px); --fs-body: 16px; --fs-small: 13px;
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px;
  --space-5: 20px; --space-6: 24px; --space-7: 32px; --space-8: 48px;
  --radius-sm: 6px; --radius-md: 8px; --radius-lg: 12px;
  --target-min: 44px; --content-max: 1400px;
  --chart-h: clamp(200px, 32vw, 300px);
}
```

Orden de series en gráficas: 1 `--color-accent` (azul), 2 `--color-series-3` (verde azulado) o `--color-accent-2` (naranja) según el mockup, 3 naranja, 4 `--color-series-4` (morado), referencia `--color-ref` punteada.

| Breakpoint | Ancho | Comportamiento |
|---|---|---|
| Móvil | < 640 px | Una columna; navegación de simulaciones como fila de chips desplazable; botones secundarios del toolbar solo con icono (con `aria-label`); fórmulas pueden partir línea; gráficas a 200–240 px de alto. |
| Tableta | 640 – 1023 px | Chips de navegación arriba; parámetros y resultados apilados (container query `@container (max-width: 860px)` sobre `<main>`); tarjetas de explicación en 2 columnas. |
| Escritorio | ≥ 1024 px | Barra lateral 230–260 px; panel de parámetros 280–340 px junto a resultados; contenido máximo 1400 px. |

Estados de UI (`ui/sim-controller.js`, ver `Tokens.dc.html`):

| Estado | Chip | Ejecutar | Pausar | Reiniciar | Comportamiento |
|---|---|---|---|---|---|
| Completada (inicial) | verde “Completada · Día N de N” | activo | deshabilitado | activo | Resultado completo visible al cargar. |
| Corriendo | azul “Corriendo · Día t de N” | deshabilitado | activo | activo | El reloj avanza ~90 pasos por corrida (≈ 60 ms por paso) con `requestAnimationFrame`; gráficas y KPI muestran hasta t. |
| En pausa | ámbar “En pausa · Día t de N” | activo (continúa) | deshabilitado | activo | Reloj congelado. |
| Reiniciada | gris “Reiniciada · Día 0 de N” | activo | deshabilitado | activo | Gráficas vacías con ejes; Ejecutar empieza en 0. |

Cambiar un parámetro recalcula de inmediato (sin perder el estado del reloj). “Valores por defecto” restaura `PARAMS.default` y deja el estado en Completada. El chip tiene `role="status"` y `aria-live="polite"`.

## 7. Persistencia y enlaces

- **URL**: `#/ruta?clave=valor&…` con solo los parámetros distintos del valor por defecto (incluye `seed`). Al cargar, los valores se validan contra `PARAMS` y se recortan al rango. Actualizar el hash con `history.replaceState` (sin llenar el historial) con un retraso de 300 ms tras el último cambio.
- **Compartir**: copia `location.href` al portapapeles (`navigator.clipboard.writeText`) y muestra un aviso “Enlace copiado” (`role="status"`).
- **Guardar**: `localStorage['simulab:v1:escenarios']` = arreglo `{id, ruta, nombre, params, fecha}`; máximo 50. Envolver lecturas y escrituras en `try/catch`.

## 8. Accesibilidad

- Cada slider es `<input type="range">` con `<label for>` visible, `<output for>` con el valor formateado y unidad, `aria-describedby` hacia su texto de ayuda y `aria-valuetext` (ej. “$50”, “8.00 %”). Objetivos táctiles de 44 px.
- Botones reales (`<button>`); los de solo icono llevan `aria-label`. Modo del Beer Game con `aria-pressed`. Toolbar con `role="toolbar"`.
- Contraste mínimo 4.5:1 en texto (los colores de la sección 6 ya cumplen sobre blanco y sobre `--color-bg`); el texto blanco sobre `--color-accent` es 7.1:1. Las series se distinguen también por guiones, no solo por color. Foco visible de 3 px.
- **Alternativa textual de gráficas**: el `<canvas>` lleva `role="img"` y un `aria-label` dinámico con la conclusión (ej. “El costo total es mínimo en Q* = 244.9 unidades…”, ver los textos en los artboards); debajo, `<details>` “Ver datos de la gráfica como tabla” con `<table>`, `<caption>` y `<th scope>`.
- Animaciones SVG: `aria-hidden` en lo decorativo y un texto equivalente (ej. “4 clientes en el sistema: 1 en servicio y 3 en fila”). Respetar `prefers-reduced-motion`: sin interpolación entre pasos.
- `lang="es"` en `<html>`; `<title>` cambia con la ruta; al navegar, mover el foco al `<h1>` de la sección.

## 9. Despliegue (Cloudflare Workers con Static Assets)

`wrangler.jsonc`:

```jsonc
{
  "name": "simulab",
  "compatibility_date": "2026-11-01",
  "assets": {
    "directory": "./public",
    "not_found_handling": "404-page"
  }
}
```

Sin `main`: es un Worker **solo de assets**, sin script. Como las rutas son con hash, no hacen falta reglas de SPA (agrega `public/404.html` sencillo).

`package.json`:

```json
{
  "name": "simulab",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test tests/", "deploy": "wrangler deploy" },
  "devDependencies": { "wrangler": "^4.34.0" }
}
```

`.node-version`: `24`

**Workers Builds** (Cloudflare Dashboard → Workers & Pages → Create → Import a repository → GitHub):

| Campo | Valor |
|---|---|
| Rama de producción | `main` |
| Directorio raíz | `/` |
| Comando de build | *(vacío)* |
| Comando de deploy | `npx wrangler deploy` |
| Variables | ninguna |

Despliegue manual alternativo: `npm install && npx wrangler login && npx wrangler deploy`. Resultado: `https://simulab.<subdominio>.workers.dev`. Plan gratuito.

## 10. Criterios de aceptación

Generales (aplican a todas las rutas):

- [ ] `public/` se sirve tal cual con `npx wrangler dev` y no hay ningún paso de build; no hay `node_modules` en `public/`.
- [ ] `npm test` pasa los casos T1–T30.
- [ ] Ninguna llamada a `Math.random` en `js/` (`grep -r "Math.random" public/js` vacío).
- [ ] Navegar entre las 9 rutas por hash funciona con atrás/adelante; recargar en `#/eoq?D=2400` abre EOQ con D = 2,400.
- [ ] A 390 px, 834 px y 1440 px no hay desbordamiento horizontal de página (solo tablas dentro de su caja).
- [ ] Cada simulación muestra las 4 tarjetas de explicación y el bloque de fórmulas renderizado por KaTeX.
- [ ] Ejecutar / Pausar / Reiniciar siguen la tabla de estados de la sección 6.
- [ ] Guardar y Compartir funcionan; un enlace compartido reproduce las mismas gráficas y KPI.
- [ ] Lighthouse Accesibilidad ≥ 95; todos los sliders se operan con teclado.

Por sección:

1. **Oferta y demanda**: con valores por defecto, P* = $34.29 y Q* = 31.4; t = 10 (con d = 2) eleva el precio al consumidor a $35 y muestra pérdida irrecuperable $50; Pmax = 20 (con d = 2) muestra escasez 40 en un KPI ámbar; d = b produce una telaraña que no converge (“Oscila”).
2. **Interés compuesto**: defaults muestran VF A = $40,491.01 y TEA = 8.300%; cambiar a capitalización continua sube el VF; inflación 0 hace que la línea real coincida con A.
3. **EOQ**: defaults muestran Q* = 244.9 y CT = $489.90; la marca Q* está en el mínimo de la curva total; Qc = 300 muestra +2.1%; el diente de sierra tiene 4 picos completos en el año con Qc = 300.
4. **Punto de reorden**: defaults (semilla 42) muestran ROP = 100.5, 1 día con faltante y surtido 99.78%; con σd = 0 no hay faltantes y SS = 0; cambiar la semilla cambia la serie y volver a 42 la restaura.
5. **Revisión**: con defaults la periódica tiene más inventario promedio que la continua (114.45 vs 91.48) y la tabla muestra SS 20.5 vs 34.0; con T = 1 ambas se parecen.
6. **Efecto látigo**: con semilla 42 las barras crecen de minorista a fábrica; con p = 16 y L = 1 la fábrica baja de ×4; desmarcar “sin negativos” permite valores bajo cero.
7. **Beer Game**: con semilla 42 los pedidos de la fábrica tienen un pico muy superior a 8 cajas y la amplificación de la fábrica es ×74 aprox.; con β = 1 baja a menos de ×5; en modo jugador cada “Enviar pedido” avanza una semana y al llegar a la semana final se deshabilita.
8. **Colas**: λ = 4, μ = 5, c = 1 muestra ρ = 0.800, L = 4.00, W = 60 min; λ ≥ cμ muestra “Inestable” en ámbar; pasar a c = 2 reduce Wq a 2.3 min; la estación 2 aparece marcada como cuello de botella con μ = (6, 4, 5).

## 11. Notas del diseño para la implementación

- Los mockups dibujan las gráficas con SVG; en la app se usan instancias de **Chart.js** con los mismos colores, dashes, títulos de ejes y leyendas. Reutilizar la instancia y actualizar `data` + `chart.update('none')` en cada paso.
- La cadena del Beer Game y el carril de la cola se dibujan en **SVG** propio: en el mockup son tarjetas estáticas por semana; en la app las cajas y los clientes se interpolan entre pasos con `requestAnimationFrame`.
- Los textos explicativos, etiquetas, ayudas y `aria-label` de las gráficas en los artboards son los definitivos.
