# WeebProfile - Dashboard

O site do WeebProfile: a SPA onde o usuário monta os cards (Vite + TanStack Router) e a API
em Cloudflare Pages Functions. Comandos e regras do monorepo inteiro: [`AGENTS.md`](../AGENTS.md).

## 🚀 Setup

1. **Instalar dependências:**

```bash
pnpm install   # na raiz do monorepo: o pnpm instala todos os pacotes
```

2. **Configurar variáveis de ambiente:**

```bash
cp .env.example .env.local
```

Preencha as variáveis no `.env.local`:

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` - chave pública do Clerk, lida pelas Functions. O build do Vite usa a do `[vars]` do `wrangler.toml` se `VITE_CLERK_PUBLISHABLE_KEY` não estiver definida
- `CLERK_SECRET_KEY` - autenticação server-side
- `R2_PUBLIC_URL` - URL pública do bucket de SVGs
- `SVG_GENERATOR_URL` - só para dev local; em produção o acesso é por service binding

> D1 e R2 **não são variáveis de ambiente** — são bindings no `wrangler.toml`.
> Segredos de produção vão por `wrangler pages secret put`, nunca no arquivo.

3. **Banco de dados (Cloudflare D1, SQLite):**

```bash
pnpm db:generate                                                # gera migration Drizzle
pnpm exec wrangler d1 migrations apply weebprofile-db --local   # aplica no D1 local
```

> As migrations reais vivem em `drizzle/`. Não existe `db:push` — isso era do
> tempo do Postgres. Em produção (`--remote`) elas **não** rodam no deploy: aplicar à
> mão antes do merge que depende delas (ver "Pontos de atenção" no `AGENTS.md`).

4. **Rodar em desenvolvimento:**

```bash
pnpm dev         # só a SPA (Vite); não serve /api
pnpm build && pnpm dev:pages   # SPA + Functions + D1/R2 locais (wrangler pages dev dist, sem --d1)
```

## 📁 Estrutura

```
weeb-dashboard/
├── src/                    # SPA (Vite + TanStack Router)
│   ├── routes/            # Rotas
│   └── router.tsx         # Definição das rotas
├── functions/api/         # Cloudflare Pages Functions (o backend)
│   ├── _shared/           # auth, db, storage, validation, secrets, crypto
│   └── cron/              # regeneração agendada
├── lib/db/                # Drizzle ORM (schema)
├── drizzle/               # Migrations SQLite (as reais)
├── components/            # Componentes React
├── stores/                # Zustand
└── wrangler.toml          # Bindings D1/R2, service binding, vars
```

## Stack

- **Vite + TanStack Router** — SPA, não Next.js (a doc dizia Next até 08/2026)
- **Cloudflare Pages Functions** — backend, em `functions/api/`
- **Clerk** — autenticação
- **Drizzle ORM sobre Cloudflare D1** (SQLite)
- **Cloudflare R2** — armazenamento dos SVGs
- **Tailwind CSS** + shadcn/ui
- **react-i18next** — pt, en, es

## 📝 Scripts

- `pnpm dev` - SPA no Vite dev server
- `pnpm dev:pages` - `wrangler pages dev dist`: SPA já buildada + Functions, D1 e R2 locais
- `pnpm build` - builda o `@weeb/weeb-plugins` e depois a SPA
- `pnpm typecheck` / `pnpm lint` / `pnpm test` - tipos (SPA e Functions), ESLint, Vitest
- `pnpm db:generate` - gera migration Drizzle a partir de `lib/db/schema.ts`
- `pnpm run deploy` - deploy manual (o normal é a integração git do Cloudflare Pages)
- `pnpm logs:errors` - últimos 30 registros do `error_log` em produção (só leitura)
