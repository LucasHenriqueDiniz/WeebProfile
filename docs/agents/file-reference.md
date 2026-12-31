## Referência rápida de arquivos importantes

| O que mudar                                | Arquivo                                                  |
| ------------------------------------------ | -------------------------------------------------------- |
| Registrar novo plugin                      | `weeb-plugins/src/plugins/manager.ts`                    |
| Metadados de plugin                        | `weeb-plugins/src/plugins/{name}/plugin.metadata.ts`     |
| Metadata centralizado (auto-gerado)        | `weeb-plugins/src/plugins/metadata.ts`                   |
| Cards de música (Last.fm e ListenBrainz)   | `weeb-plugins/src/plugins/lastfm/{components,source}`    |
| Temas visuais                              | `weeb-plugins/src/themes/themes.ts`                      |
| Lógica de geração SVG                      | `svg-generator/src/generator/svg-generator.ts`           |
| Renderização React → SVG                   | `svg-generator/src/renderer/react-renderer.tsx`          |
| Seção Custom: motor, filtro e limites      | `weeb-plugins/src/plugins/shared/custom/`                |
| Seção Custom: variáveis e desenhos prontos | `weeb-plugins/src/plugins/{name}/custom/`                |
| Card reduzido no Safari                    | `svg-generator/src/renderer/safari-scaling.ts`           |
| Acesso ao D1 (svg-generator)               | `svg-generator/src/db/essential-configs.ts`              |
| Worker entry point do gerador              | `svg-generator/src/worker.ts`                            |
| Config Cloudflare (D1 binding) do gerador  | `svg-generator/wrangler.toml`                            |
| Estado global do wizard                    | `weeb-dashboard/stores/wizard-store.ts`                  |
| Cliente do gerador (service binding)       | `weeb-dashboard/functions/api/_shared/svg-generation.ts` |
| Auth (Clerk) + tipos de binding Cloudflare | `weeb-dashboard/functions/api/_shared/auth.ts`           |
| Acesso ao D1 (Pages Functions)             | `weeb-dashboard/functions/api/_shared/db.ts`             |
| Acesso ao R2 (SVGs)                        | `weeb-dashboard/functions/api/_shared/storage.ts`        |
| Config Cloudflare (D1/R2/vars/secrets)     | `weeb-dashboard/wrangler.toml`                           |
| Redação de segredos em log/debug           | `svg-generator/src/utils/sanitize.ts`                    |
| Validação de body (zod)                    | `weeb-dashboard/functions/api/_shared/validation.ts`     |
| Design system do dashboard                 | `weeb-dashboard/BRAND.md`                                |
| Filme do topo do início (roteiro)          | `weeb-dashboard/lib/landing/film.ts`                     |
| Prévia do card numa página como o GitHub   | `weeb-dashboard/src/routes/dashboard.preview.tsx`        |
| Imagem que aparece ao colar o link do site | `weeb-dashboard/scripts/build-share-images.mjs`          |
| Título, texto e imagem de cada página      | `weeb-dashboard/lib/seo/head.ts`                         |
