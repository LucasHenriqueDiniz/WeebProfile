# WeebProfile — Guia para agentes de IA (Claude, GPT/Codex, etc.)

Gerador de SVGs para perfis GitHub. O usuário monta os cards no dashboard web e o sistema gera cards visuais com stats de código, anime e música, hospedados no R2 e regerados pelo cron, prontos para colar no README.

Este arquivo é a fonte única de instruções para assistentes de IA neste repositório. `CLAUDE.md` apenas importa este arquivo (`@AGENTS.md`) — não duplique conteúdo nele.

---

## Estrutura do monorepo

```
WeebProfile/
├── weeb-plugins/        # Biblioteca core de plugins (React + TypeScript)
├── svg-generator/        # Cloudflare Worker que renderiza React → SVG (sem browser)
├── weeb-dashboard/       # Frontend (Vite SPA + Cloudflare Pages Functions)
└── weeb-debug-tool/      # Ferramenta de desenvolvimento local para inspecionar plugins
```

Gerenciador de pacotes: **pnpm workspaces**. Nunca usar `npm` ou `yarn`.

As regras da casa (arquitetura, nomes, git, testes) são skills do plugin `hexagram` do Claude Code (`imgabrieldev/hexagram`), instalado em cada máquina. Onde elas diferem deste repositório, valem as instruções daqui.

---

## Comandos essenciais

```bash
# Uma vez por clone: liga o hook que tira a atribuição a IA das mensagens de commit
git config core.hooksPath .githooks

# SPA + svg-generator em paralelo (o Vite não serve /api: para as Functions, pnpm dev:pages)
pnpm dev

# Pacotes individuais
pnpm dev:dashboard       # Vite dev server (weeb-dashboard)
pnpm dev:generator       # SVG Generator (wrangler dev, porta 8787)
pnpm --filter @weeb/debug-tool dev   # Debug tool (frontend :5000, backend :5001)

# weeb-dashboard — Cloudflare Pages local (Functions + D1 + R2)
cd weeb-dashboard
pnpm dev:pages           # wrangler pages dev dist (NÃO usar --d1, ver "Pontos de atenção")
pnpm db:generate         # gera migration Drizzle (drizzle-kit generate)
pnpm exec wrangler d1 migrations apply weebprofile-db --local   # aplica no D1 local (produção: ver "Pontos de atenção")
pnpm run deploy          # deploy manual; o normal é a integração git do Pages (sem o "run", o pnpm roda o comando dele)

# Build
pnpm build               # weeb-dashboard (Vite build → Cloudflare Pages)
pnpm deploy:generator    # deploy manual do gerador (o normal é o Workers Builds, ver "Deploy do gerador" (docs/agents/svg-generator.md))

# Qualidade de código (rodar antes de commitar)
pnpm typecheck
pnpm lint
pnpm format:check
pnpm check               # os três acima + os testes (pnpm test)

# Geração de assets (rodar após alterar plugins)
pnpm --filter @weeb/weeb-plugins run generate-metadata   # Regera metadata.ts centralizado
pnpm generate-previews --force                            # Regera SVGs de preview (exige o gerador na porta 3001, ver .claude/commands/generate-previews.md)
```

---

## Segurança — regras obrigatórias

**NUNCA** expor ou logar as seguintes informações:

- `CLERK_SECRET_KEY` (autenticação do dashboard)
- `CRON_SECRET` (autentica o endpoint do cron)
- `SECRETS_ENCRYPTION_KEY` (cifra os `plugin_secrets`), `STEAM_API_KEY`, `RIOT_API_KEY` e `BATTLENET_CLIENT_ID`/`BATTLENET_CLIENT_SECRET` (credenciais da aplicação no gerador)
- Tokens e API keys de plugins dos usuários (o `pat` do GitHub, a key do LastFM etc.)
- Qualquer valor de `essentialConfig` passado aos plugins

**Como os segredos funcionam:** dados sensíveis dos usuários (API keys, tokens) ficam na tabela `plugin_secrets` do **Cloudflare D1** e nunca viajam junto com a configuração pública (`svgs.plugins_config`).

- O `weeb-dashboard` (Pages Functions) acessa o D1 via binding (`env.DB`, ver `functions/api/_shared/db.ts`).
- O `svg-generator` (Cloudflare Worker) também acessa o D1 via binding (`env.DB`, ver `svg-generator/wrangler.toml` + `src/db/essential-configs.ts`) — mesmo banco `weebprofile-db`.
- O `svg-generator` busca esses dados via `userId` em tempo de geração e os passa diretamente para `fetchData`. Nunca serializar ou retornar `essentialConfig`/`plugin_secrets` em respostas HTTP — apenas booleans de "configurado/não configurado" (ver `functions/api/profile/essential-configs.ts` e `functions/api/secrets/presence.ts`).

**Arquivos que NÃO devem ser commitados:**

- `.env` / `.env.local` (qualquer variável de ambiente real)
- Qualquer arquivo com credentials reais

Os `.env.example` (`svg-generator/` e `weeb-dashboard/`) contêm apenas placeholders — é esse o padrão.

---

## Pontos de atenção (valem para toda tarefa)

- **Migrations do D1 não rodam no deploy.** Aplicar à mão, de `weeb-dashboard/`: `pnpm exec wrangler d1 migrations apply weebprofile-db --remote`, antes do merge que depende delas. No banco das prévias, antes ainda, para o PR funcionar na prévia dele (o comando está em "Prévias", em `docs/agents/dashboard.md`). A `0004_generation_starts.sql` é exigida pela regeração manual (`POST /api/svgs/:id/generate`): sem ela essa rota responde 500 (registrado no `error_log`); o resto do dashboard não usa a tabela.
- **O svg-generator não usa browser** — a altura do SVG é calculada estaticamente somando `calculateHeight()` de cada seção. Qualquer mudança de layout que afete altura precisa atualizar essa função no plugin correspondente.
- **Prévias (um deploy por PR) têm dados próprios:** banco `weebprofile-db-preview`, bucket `weebprofile-svgs-preview`, gerador `weeb-svg-generator-preview` e chave de cifra deles, com linhas inventadas. Salvar, gerar ou excluir numa prévia não toca em produção; o `functions/preview-isolation.test.ts` reprova quem apontar de volta. Só o login (Clerk) ainda é o mesmo, até a troca de `docs/clerk-production-migration.md`. Como cuidar delas: "Prévias" em `docs/agents/dashboard.md`.
- **Dev local do dashboard com D1:** usar `pnpm dev:pages` (= `wrangler pages dev dist`, **sem** `--d1`). Passar `--d1 DB=weebprofile-db` cria um banco SQLite local **diferente** do resolvido via `wrangler.toml`, e não terá as migrations aplicadas.
- **metadata.ts é singleton:** o `PluginManager.register` recusa plugin sem entrada em `PLUGINS_METADATA`, então esquecer o `generate-metadata` faz o gerador lançar erro na inicialização. O `pnpm validate` (no CI) confere o mesmo nos dois sentidos, e o `pnpm validate-config-options` (no CI, reprova) acusa opção de config que nenhum componente lê.

### Arquivos auto-gerados

- `weeb-plugins/src/plugins/metadata.ts` — não editar, rodar `generate-metadata`
- `weeb-plugins/src/plugins/generated-types.ts` — não editar
- Previews SVG em `plugins/*/previews/`, a cópia deles em `weeb-dashboard/public/previews/` e o `weeb-dashboard/lib/config/section-previews.ts` — gerados por `generate-previews`
- `docs/plugins.md` — gerado por `pnpm generate-plugins-doc`

---

## Documentação por tema (ler sob demanda)

O detalhe de cada tema fica em `docs/agents/`. Abra o arquivo antes de mexer no tema:

- [docs/agents/new-plugin.md](docs/agents/new-plugin.md) — ler ao criar um plugin ou mudar `index.tsx`, `plugin.metadata.ts`, `calculateHeight()` ou o registro no `PluginManager`
- [docs/agents/svg-generator.md](docs/agents/svg-generator.md) — ler ao mexer em `svg-generator/` (fluxo do `POST /`, D1, imagens, testes), no deploy pelo Workers Builds ou ao contar subrequests/CPU da Cloudflare
- [docs/agents/themes.md](docs/agents/themes.md) — ler ao mexer em temas, cores, `customThemeColors`, `ui_config`, modo de cor `auto` ou CSS de plugin
- [docs/agents/dashboard.md](docs/agents/dashboard.md) — ler ao mexer em `weeb-dashboard/` (stack, i18n, service binding, bindings/secrets) ou em variáveis de ambiente / `.env.local`
- [docs/agents/code-patterns.md](docs/agents/code-patterns.md) — ler ao escrever componente React de plugin, tipos TypeScript ou `mock-data.ts`
- [docs/agents/error-logs.md](docs/agents/error-logs.md) — ler ao investigar erro em produção ou mexer em log (`log.ts`, `error_log`, `serverError`)
- [docs/agents/pitfalls.md](docs/agents/pitfalls.md) — ler ao mexer em tiles/websites, print de página, star history do `github_repo`, WakaTime, rate limit de regeração, opções de seção, `Cache-Control` do `/svg`, opção tipo `image`, imagens base64 ou `SVG_GENERATOR_URL`
- [docs/agents/file-reference.md](docs/agents/file-reference.md) — ler para achar o arquivo certo de uma mudança (tabela "o que mudar → arquivo")
- [docs/custom-section.md](docs/custom-section.md) — ler ao mexer na seção `custom` (desenho em SVG da própria pessoa): variáveis, campos, filtro, limites, desenhos prontos
- [docs/public-preview.md](docs/public-preview.md) — ler ao mexer no preview público da landing (`/api/preview`, `preview: true` no gerador)
