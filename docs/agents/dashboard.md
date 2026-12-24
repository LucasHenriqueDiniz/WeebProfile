## Dashboard (weeb-dashboard)

- Framework: **Vite SPA** + **TanStack Router** (não é mais Next.js)
- State: **Zustand** (`stores/wizard-store.ts` — estado do wizard, `stores/svg-store.ts` — SVG gerado)
- UI: **shadcn/ui** + Tailwind CSS
- i18n: **react-i18next** (`i18n/`) — textos da interface em `public/locales/{lang}/translation.json` (a cópia que o site serve; `messages/{lang}.json` era uma segunda cópia que divergiu e foi removida), textos dos plugins em `messages/plugins/{plugin}/{lang}.json` (escritos pelo `generate-metadata`, que põe chave nova em pt e es com o texto em inglês, para traduzir à mão; os campos dos itens de uma lista `object-array` entram em `config.<opção>.items`). `i18n/locales.test.ts` confere que os três idiomas têm as mesmas chaves e os mesmos placeholders
- Auth: **Clerk** (`@clerk/react` no frontend, `@clerk/backend` nas Pages Functions)
- DB: **Drizzle ORM** sobre **Cloudflare D1** (SQLite)
- Storage de SVGs: **Cloudflare R2** (bucket `weebprofile-svgs`, binding `SVGS_BUCKET`)
- API: **Cloudflare Pages Functions** (`functions/api/**`)
- Deploy: **Cloudflare Pages**, pela integração git. À mão: `pnpm run deploy` (= `wrangler pages deploy dist`)
- Brand/design system: ver [`weeb-dashboard/BRAND.md`](../../weeb-dashboard/BRAND.md)

**Carregamento entre páginas:** o roteador segura a página de antes até a próxima ter código, textos e dados (`loader` de cada rota em `src/router.tsx`, que chama `lib/loading/ready.ts`). Quando entra e quando sai a tela de carregamento é decidido em um lugar só, `lib/loading/page-loader.ts`; o desenho é `components/loading/PageLoader` com a forma da página em `PageShape`. Uma página que ainda não pode ser desenhada devolve `<PageWaiting />`, nunca `null` nem um spinner próprio. `index.html` pinta as barras antes de qualquer script (`#boot`).

As Pages Functions chamam o `svg-generator` pelo service binding `SVG_GENERATOR` via `functions/api/_shared/svg-generation.ts` (`generateSvgViaService`), que inclui retry com backoff exponencial e traduz os erros do gerador. O código de erro de D1 (`D1_UNREACHABLE`) fica numa constante lá; o teste de `svgs/[id]/generate` cobre o contrato.

**Bindings/config Cloudflare:** definidos em `weeb-dashboard/wrangler.toml` ([[d1_databases]], [[r2_buckets]], [vars]). Secrets (`CLERK_SECRET_KEY`, `CRON_SECRET`, `SECRETS_ENCRYPTION_KEY`) são configurados via `wrangler pages secret put <KEY>` — não ficam no `wrangler.toml`.

---

## Variáveis de ambiente

### svg-generator

Não usa `.env` — é um Cloudflare Worker, configurado via `svg-generator/wrangler.toml` ([[d1_databases]] binding `DB`, mesmo banco do dashboard). Ver `.env.example` para detalhes de dev local.

### weeb-dashboard (.env.local)

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...   # lida pelas Pages Functions
CLERK_SECRET_KEY=sk_test_...
R2_PUBLIC_URL=https://pub-xxxx.r2.dev
SVG_GENERATOR_URL=http://localhost:3001
CRON_SECRET=...
```

O `SVG_GENERATOR_URL` aponta para a porta 3001, mas o `wrangler dev` do gerador sobe na 8787: suba com `pnpm --filter @weeb/svg-generator dev --port 3001`.

O `NEXT_PUBLIC_` do nome é resto do Next.js, mas a variável está viva: as Functions leem ela, e o valor de produção está no `[vars]` do `wrangler.toml`.

A SPA recebe a mesma chave como `VITE_CLERK_PUBLISHABLE_KEY` no build. O `vite.config.ts` tira ela do `[vars]` do `wrangler.toml` quando a variável não vem do ambiente, então nenhum build precisa dela. Antes ela só existia no ambiente de produção do Pages, e todo deploy de preview saía com o login desligado.

D1 e R2 não são variáveis de ambiente — são bindings configurados em `wrangler.toml`.

Copiar de `.env.example` e preencher. **Nunca commitar valores reais.**
