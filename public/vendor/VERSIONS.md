# Librerías de terceros (copiadas sin modificar)

Se sirven desde `public/vendor/`; no se usa ningún CDN en producción.
Origen: paquetes publicados en el registro de npm (`npm pack`).

| Librería | Versión exacta | Archivo(s) | Paquete npm | Licencia |
|---|---|---|---|---|
| Alpine.js | 3.17.6 | `alpinejs-3.17.6/cdn.min.js` | `alpinejs@3.17.6` (`dist/cdn.min.js`) | MIT |
| Chart.js | 4.5.1 | `chartjs-4.5.1/chart.umd.min.js` | `chart.js@4.5.1` (`dist/chart.umd.min.js`) | MIT |
| KaTeX | 0.19.1 | `katex-0.19.1/katex.min.js`, `katex.min.css`, `fonts/*.woff2` | `katex@0.19.1` (`dist/`) | MIT |
| Inter | 5.3.2 (Fontsource) | `fonts/inter-latin-{400,500,600}-normal.woff2` | `@fontsource/inter@5.3.2` | SIL OFL 1.1 |
| Space Grotesk | 5.3.1 (Fontsource) | `fonts/space-grotesk-latin-{500,600,700}-normal.woff2` | `@fontsource/space-grotesk@5.3.1` | SIL OFL 1.1 |
| IBM Plex Mono | 5.3.2 (Fontsource) | `fonts/ibm-plex-mono-latin-{400,500}-normal.woff2` | `@fontsource/ibm-plex-mono@5.3.2` | SIL OFL 1.1 |

Notas:

- Alpine 3.17.6 es el último parche de la serie 3.17 publicado al momento de la copia. La carpeta usa la
  versión exacta (`alpinejs-3.17.6`) en lugar de `alpinejs-3.17.x`.
- De KaTeX solo se copian las fuentes `.woff2`: `katex.min.css` las declara primero y todos los
  navegadores modernos las soportan, así que nunca se piden los `.woff`/`.ttf`.
- De las tipografías solo se copia el subconjunto `latin` (cubre á, é, í, ó, ú, ñ, ü, ¿, ¡).
