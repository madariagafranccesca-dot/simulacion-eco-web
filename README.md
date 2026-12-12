# SimulacionEcoWeb

Aplicación web estática con **8 simulaciones interactivas** de economía y operaciones: oferta y demanda,
interés compuesto, EOQ, punto de reorden, sistemas de revisión, efecto látigo, Beer Game y colas.

- Sin compilación: lo que está en `public/` es exactamente lo que se sirve.
- HTML + CSS nativo + módulos ES; Alpine.js 3.17.6, Chart.js 4.5.1 y KaTeX 0.19.1 copiados en `public/vendor/`.
- Simulaciones reproducibles: toda aleatoriedad sale de un PRNG con semilla (mulberry32).
- Rutas con hash (`#/eoq?D=2400`); escenarios en `localStorage`.

La especificación completa está en [`docs/README-handoff.md`](docs/README-handoff.md) y la implementación de
referencia de los modelos en [`docs/sims-reference.js`](docs/sims-reference.js).

## Estructura

```
public/            ← único directorio publicado
  index.html       ← shell + plantilla común de cada simulación (#tpl-sim)
  css/             ← tokens.css, base.css, components.css
  js/lib/          ← random, stats, format, params (puros)
  js/sims/         ← modelos puros: run(params) + PARAMS
  js/views/        ← texto, KPI, gráficas y fórmulas de cada pantalla
  js/ui/           ← chart, formula, sim-controller, persist, sim-component, anim/
  vendor/          ← librerías de terceros (ver VERSIONS.md)
tests/             ← node --test (casos T1–T30 y pureza)
```

## Desarrollo

```bash
npm install        # solo instala wrangler (para servir y desplegar)
npm test           # node --test
npx wrangler dev   # sirve public/ en http://localhost:8787
```

Cualquier servidor estático sirve igual (`python3 -m http.server --directory public`).

## Despliegue

Cloudflare Workers con Static Assets (Worker solo de assets, sin script). Ver `wrangler.jsonc`.
Con Workers Builds conectado a GitHub: rama `main`, directorio raíz `/`, comando de build vacío y comando de
deploy `npx wrangler deploy`. Manual: `npx wrangler login && npx wrangler deploy`.
