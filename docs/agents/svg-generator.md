## Arquitetura do SVG Generator

**svg-generator** é um **Cloudflare Worker** (`wrangler deploy`), **sem browser/Playwright** — toda a renderização é feita com `renderToString` (react-dom/server) e a altura é calculada estaticamente por plugin.

**Fluxo de geração** (`POST /` — ver `src/worker.ts`):

```
HTTP POST /                                        # só via service binding — sem rota pública
  → getUserEssentialConfigs(env.DB, userId)       # busca segredos no D1 via binding (se userId fornecido)
  → withAppCredentials()                           # injeta credenciais da aplicação (ex: STEAM_API_KEY)
  → validateRequiredConfig()                      # valida secrets/campos obrigatórios
  → renderPlugins()                                # PluginManager → React → fetchData de cada plugin
  → calculateTotalHeight()                         # soma calculateHeight() de cada seção (sem browser)
  → createSvgContainer()                           # embala em SVG com dimensões corretas
  → renderSvgMarkup()                              # escreve o SVG (card e tiles) sem os caracteres que o XML proíbe
  → retorna { success, svg, width, height }
```

**Acesso ao D1:** binding `DB` definido em `svg-generator/wrangler.toml` (mesmo banco `weebprofile-db` do dashboard), sem REST API/credenciais separadas. Se o D1 estiver inacessível, o endpoint responde `503 { code: "D1_UNREACHABLE" }` quando `userId` é informado.

**Imagens:** `weeb-plugins/src/utils/image-to-base64.ts` embute os bytes exatos da imagem como data URI — **sem decode, resize ou recompressão**. Não usa Photon nem Sharp. Valida MIME, magic bytes e `maxBytes` antes de aceitar.

**Autenticação:** o gerador não tem rota pública (`workers_dev = false`). O dashboard chega nele pelo service binding `SVG_GENERATOR`. Cron Triggers e service bindings não dependem de rota.

**Dev local:** `pnpm dev:generator` (= `wrangler dev`, porta 8787). Os scripts de preview e o `SVG_GENERATOR_URL` do dashboard esperam a 3001: `pnpm --filter @weeb/svg-generator dev --port 3001`.

**Testes:** o bundle do Worker lê `@weeb/weeb-plugins` do `src` (paths do `tsconfig.json`), e o `svg-generator/vitest.config.ts` faz os testes lerem do mesmo lugar. Sem ele, o vitest caía no `dist` pelos `exports` do pacote, e um teste podia passar com o `src` quebrado até o próximo `pnpm build:deps`. Para exercitar o caminho de produção, gere sem `dev` e simule só o `fetch` (ver o bloco "Dev.to sem dev" em `worker.test.ts`).

### Card reduzido no Safari

No celular a coluna do README é mais estreita que qualquer card, então o `<img>` aparece menor que o `width` do SVG. O WebKit (Safari e todo navegador do iPhone) reduz o conteúdo simples do `<foreignObject>`, mas não o que ele pinta como camada: `position`, `overflow: hidden`, `opacity`, `transform`. Até 23/12/2026 o card saía cortado e com as barras em tamanho cheio por cima do texto (issue #191).

O `safariScalingCss` (`src/renderer/safari-scaling.ts`) resolve no contêiner do SVG, de uma vez para todos os plugins, estilos e tiles: o card inteiro vira uma camada que se reduz pela largura mostrada (`100vw`, que dentro de um `<img>` é a largura da imagem). Só o WebKit lê a regra, a partir do Safari 16.4: a condição é `margin-trim` com `-webkit-nbsp-mode`, que não é padrão e só ele tem. No tamanho real do card ela vale em escala 1: desligada ali por uma condição de largura, o WebKit deixava o card em branco. **Componente de plugin não precisa de cuidado especial:** pode usar `position` e `overflow` à vontade.

- **Não ponha outra camada entre o `<foreignObject>` e a `div` que leva a regra**, nem mude a altura dela por CSS que venha depois: em `%`, o WebKit mede pela altura mostrada e corta.
- **Não ponha `container-type` na raiz do SVG:** ele tira do `<img>` o tamanho do arquivo, e até 26/12/2026 o Safari mostrava todo card sem altura escrita em 2:1, cortado embaixo (issue #221).
- **Não separe o Safari por uma propriedade padrão:** até 27/12/2026 a condição era só `margin-trim`. O Chrome ganhou essa propriedade no 155, passou a ler a regra e cortava todo card mostrado maior que o tamanho dele (issue #199).
- **Para conferir:** `pnpm --filter @weeb/svg-generator audit:scaling` confere que o `<img>` sem altura fica no tamanho do arquivo, compara cada seção e cada tile reduzidos (330 e 500 px) no WebKit e no Chrome, compara o card ampliado com o mesmo card no tamanho real em cada um dos dois, e no tamanho real o WebKit com e sem a regra, no claro e no escuro. Usa o Chrome instalado na máquina, porque o Chromium do Playwright anda meses atrás. O CI roda no job "Cards in Safari" e, na falha, guarda as fotos. Com `--without-rule` dá para ver o que ele pega.
- **SVG guardado no repo** (prévias, `lib/landing/live-cards.json`, `lib/landing/wall-cards.json`, `public/template-previews`) leva a regra que tinha quando foi gerado. Mudou a regra, gere de novo.

### Deploy do gerador

Pelo **Workers Builds**, a integração git da Cloudflare para Workers (o dashboard usa a do Pages). A Cloudflare clona o repo e gera o próprio token de deploy na conta: nada de `CLOUDFLARE_API_TOKEN` no GitHub. O job de deploy que existia no CI dependia desse secret, que não estava cadastrado, e falhou nos 19 pushes na main entre 15/08 e 13/11/2026.

Configuração em Workers & Pages → `weeb-svg-generator` → Settings → Builds:

| Campo                       | Valor                                                                                                                        |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Branch de produção          | `main`                                                                                                                       |
| Diretório raiz              | `svg-generator`                                                                                                              |
| Comando de build            | `pnpm install --frozen-lockfile && pnpm -w build:deps && pnpm --filter @weeb/weeb-plugins --filter @weeb/svg-generator test` |
| Comando de deploy           | `npx wrangler deploy`                                                                                                        |
| Variáveis de build          | `SKIP_DEPENDENCY_INSTALL=1`, `PNPM_VERSION=10.24.0`, `NODE_VERSION=24.19.0`                                                  |
| Build watch paths (incluir) | `svg-generator/*`, `weeb-plugins/*`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `package.json`                                 |
| Preview builds              | desligados: o gerador das prévias é outro Worker, publicado à mão (abaixo)                                                   |

- **Testes no comando de build:** o Workers Builds não espera o CI do GitHub. Teste vermelho para o build antes do `wrangler deploy`.
- **Install explícito:** com o diretório raiz em `svg-generator/`, o lockfile e o `packageManager` ficam um nível acima. `SKIP_DEPENDENCY_INSTALL` desliga a detecção automática e o comando instala o workspace inteiro com a versão de pnpm e Node do repo (`package.json` e `.nvmrc`).
- **Secrets do Worker** (`STEAM_API_KEY`, `BATTLENET_CLIENT_ID`, `BATTLENET_CLIENT_SECRET`, `RIOT_API_KEY`, `GITHUB_PREVIEW_TOKEN`, `CRON_SECRET`, `SECRETS_ENCRYPTION_KEY`) não são tocados pelo deploy. Sem o client da Battle.net, o card do WoW Forever falha com "no Battle.net client configured"; sem a `RIOT_API_KEY`, o do League of Legends falha com "no Riot API key configured"; sem o `GITHUB_PREVIEW_TOKEN`, só o preview público do GitHub fica indisponível. O resto do gerador segue.
- **Log dos builds:** no painel do Worker e como check run no commit do GitHub.
- **Gerador das prévias:** `weeb-svg-generator-preview`, o `[env.preview]` do `wrangler.toml`, com banco, bucket e secrets próprios e sem cron. Sobe com `pnpm --filter @weeb/svg-generator deploy:preview`. Para subir junto com o de produção, o comando de deploy acima passa a ser `npx wrangler deploy && npx wrangler deploy --env preview`. Sem a própria `STEAM_API_KEY`, o client da Battle.net, a `RIOT_API_KEY` e o `GITHUB_PREVIEW_TOKEN`, só esses cards falham nas prévias.
- **Voltar uma versão:** `pnpm exec wrangler rollback <version-id>` em `svg-generator/` (`wrangler deployments list` mostra as versões).

### Plano e limites da Cloudflare

A conta está no **Workers Paid**. Os Workers da conta e o projeto Pages (produção e preview) usam o modelo de uso `standard`, sem `limits` customizado (conferido em 15/11/2026). As Pages Functions são cobradas e limitadas como Workers.

| Limite (por invocação)    | Paid (nosso)                      | Free  |
| ------------------------- | --------------------------------- | ----- |
| Subrequests               | 10.000                            | 50    |
| CPU por request HTTP      | 5 min (padrão 30 s)               | 10 ms |
| CPU no cron (`7 3 * * *`) | 15 min (intervalo de 1 h ou mais) | 10 ms |

- **Por que importa:** a seção Code Habits do GitHub sozinha faz uns 115 subrequests para um usuário ativo (events, um `compare` por push, um `getCommit` por commit até 200, uma query GraphQL de linguagens). No Free, ou num Worker que ainda esteja no modelo legado `bundled`, o teto é 50: o fetch para no `Too many subrequests` e o card sai sem estatísticas.
- **Worker novo:** conferir o `usage_model` dele antes de contar com esses limites.
