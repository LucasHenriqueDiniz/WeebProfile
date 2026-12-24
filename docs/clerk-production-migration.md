# Login de produção: o que é, o que falta e como trocar

Atualizado em 24/12/2026. As partes 1 a 5 são para o Lucas; a 6 é para quem mexe no código.

**Em uma frase:** o site usa a versão de testes do serviço de login, que alguns navegadores bloqueiam, e falta ligar a versão de verdade no endereço `weebprofile.lucashdo.com`.

---

## 1. O que é cada coisa

- **Clerk** é o serviço que cuida do login: a tela de entrar, a senha, o botão do GitHub e o do Google. Ele guarda **quem é a pessoa**.
- **D1** é o banco de dados do site, na Cloudflare. Ele guarda **o que é da pessoa**: cards, chaves e modelos. Cada linha tem o número que o Clerk deu ao dono.
- O Clerk dá a cada projeto dois ambientes separados, um **de testes** e um **de produção**. O WeebProfile está no de testes desde o começo.

**Por que o de testes falha.** Ele guarda a sessão num endereço do Clerk, e não no nosso. O navegador vê um site gravando cookie de outro, que é o que propaganda faz, e pode bloquear. O Brave bloqueia: a pessoa entra com o GitHub e volta para a tela de login. O Safari pode fazer o mesmo.

**Por que muda o endereço.** O de produção guarda a sessão num endereço nosso, e para isso precisa de um domínio em que a gente mande. Em `pages.dev`, que é da Cloudflare, não dá. `lucashdo.com` já é seu e já está na Cloudflare.

**Custo:** zero. O plano grátis do Clerk aceita domínio próprio e 50 mil pessoas por mês ([preços](https://clerk.com/pricing)).

## 2. Como fica para cada pessoa

Em 24/12/2026 são **9 contas, 18 cards e 11 chaves**.

| O quê                         | Depois da troca                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------ |
| **Cards nos READMEs**         | Nada muda. O endereço antigo continua respondendo as imagens, para sempre                        |
| **Site no endereço antigo**   | Abre e leva sozinho para a mesma página no novo                                                  |
| **Quem já tem conta**         | Sai do login uma vez. Entra com o mesmo GitHub, Google ou e-mail e acha os mesmos cards e chaves |
| **Quem usava e-mail e senha** | Digita o mesmo e-mail e cria outra senha. O Clerk não deixa copiar a antiga                      |
| **Atualização de toda noite** | Continua igual, mesmo para quem não voltar a entrar                                              |

**Como o site sabe quem é quem.** No ambiente de produção todo mundo ganha um número novo. Na primeira entrada, o site procura no ambiente antigo a mesma conta do GitHub ou do Google, ou o mesmo e-mail, sempre já confirmado dos dois lados. Achou, passa tudo para o número novo de uma vez. Se o Clerk não responder na hora, nada se move e a pessoa tenta de novo.

## 3. O que só você faz (uns 25 minutos, em qualquer dia antes da troca)

Nada disto muda o site. **Nunca cole uma chave em conversa, issue ou PR:** elas vão direto de uma tela para a outra.

### Passo 1. Ligar o endereço novo (2 min)

1. Abra [Cloudflare → weebprofile-dashboard → Custom domains](https://dash.cloudflare.com/?to=/:account/pages/view/weebprofile-dashboard/domains).
2. **Set up a custom domain**, digite `weebprofile.lucashdo.com`, **Continue**, **Activate domain**.
3. Em alguns minutos, <https://weebprofile.lucashdo.com> abre o site.

### Passo 2. Criar o ambiente de produção no Clerk (3 min)

1. Abra o [Clerk](https://dashboard.clerk.com) e entre no projeto **WeebProfile**.
2. No topo, clique em **Development → Create production instance**.
3. Escolha **clonar** as configurações do ambiente de testes.
4. No domínio, digite `weebprofile.lucashdo.com`. Se perguntar entre **Primary** e **Secondary application**, escolha **Secondary**: assim o login fica só no WeebProfile e não toca no resto de `lucashdo.com`.

### Passo 3. Os cinco registros do domínio (6 min)

Abra lado a lado [Clerk → Domains](https://dashboard.clerk.com/~/domains) e [Cloudflare → DNS de lucashdo.com](https://dash.cloudflare.com/?to=/:account/lucashdo.com/dns/records). Para cada linha: **Add record**, tipo **CNAME**, o nome da tabela, o destino que o Clerk mostra, e a nuvem **cinza** (_DNS only_). Com a nuvem laranja o Clerk não aceita.

| Nome (na Cloudflare)          | Destino        |
| ----------------------------- | -------------- |
| `clerk.weebprofile`           | copie do Clerk |
| `accounts.weebprofile`        | copie do Clerk |
| `clkmail.weebprofile`         | copie do Clerk |
| `clk._domainkey.weebprofile`  | copie do Clerk |
| `clk2._domainkey.weebprofile` | copie do Clerk |

De volta ao Clerk, clique em **Verify** até as cinco ficarem verdes e, quando aparecer, em **Deploy certificates**. Costuma levar minutos; o limite é 48 horas.

### Passo 4. O botão do GitHub (5 min)

1. Abra [GitHub → novo OAuth App](https://github.com/settings/applications/new) e preencha:
   - **Application name:** `WeebProfile`
   - **Homepage URL:** `https://weebprofile.lucashdo.com`
   - **Redirect URI** (ou _Authorization callback URL_): `https://clerk.weebprofile.lucashdo.com/v1/oauth_callback`
2. **Register application** e depois **Generate a new client secret**. Deixe a aba aberta.
3. Em outra aba, no Clerk em **Production**, abra [SSO connections](https://dashboard.clerk.com/~/user-authentication/sso-connections) → **Add connection → For all users → GitHub**.
4. Ligue **Enable for sign-up and sign-in** e **Use custom credentials**. Confira se o endereço de retorno que ele mostra é o mesmo do item 1; se não for, vale o do Clerk.
5. Copie **Client ID** e **Client secret** do GitHub para o Clerk. **Save**.

### Passo 5. O botão do Google (7 min)

1. Abra o [Google Cloud → Google Auth Platform](https://console.cloud.google.com/auth/overview). Escolha um projeto ou crie o `WeebProfile`. Se for a primeira vez, ele pede nome do app, seu e-mail e o público: **External**. Os termos do Google são você quem aceita.
2. Em [Clients](https://console.cloud.google.com/auth/clients) → **Create client**, tipo **Web application**:
   - **Authorized JavaScript origins:** `https://weebprofile.lucashdo.com`
   - **Authorized redirect URIs:** `https://clerk.weebprofile.lucashdo.com/v1/oauth_callback`
3. Em [Audience](https://console.cloud.google.com/auth/audience), clique em **Publish app**. Sem isso só entra quem estiver numa lista de teste.
4. No Clerk em **Production**, [SSO connections](https://dashboard.clerk.com/~/user-authentication/sso-connections) → **Add connection → For all users → Google**, com as mesmas duas opções do GitHub ligadas. Copie **Client ID** e **Client secret**. **Save**.

### Passo 6. A chave do servidor (2 min)

1. No Clerk em **Production**, abra [API keys](https://dashboard.clerk.com/~/api-keys) e copie a **Secret key**, que começa com `sk_live_`.
2. Abra [Cloudflare → weebprofile-dashboard → Settings → Variables and Secrets](https://dash.cloudflare.com/?to=/:account/pages/view/weebprofile-dashboard/settings/environment-variables), ambiente **Production**.
3. **Add**, tipo **Secret**, nome `CLERK_LIVE_SECRET_KEY`, cole e salve. **Não mexa** na `CLERK_SECRET_KEY`, que já está lá: é por ela que o site acha as contas antigas.

### Passo 7. Dizer "pode trocar"

O resto é nosso.

## 4. O dia da troca

**Sugestão: segunda, 28/12/2026, de manhã**, com os passos 1 a 6 feitos no fim de semana. Longe da meia-noite, quando os cards são refeitos, e com você por perto para entrar pelo Brave.

| Ordem | O quê                                                                         | Quem   | Tempo     |
| ----- | ----------------------------------------------------------------------------- | ------ | --------- |
| 1     | Conferir domínio, certificado, GitHub, Google e o nome da chave na Cloudflare | agente | 5 min     |
| 2     | Criar no banco a tabela vazia que anota quem mudou de número                  | agente | 1 min     |
| 3     | Mesclar o PR da troca. A Cloudflare monta e publica                           | agente | 2 a 7 min |
| 4     | Entrar pelo Brave e conferir seus cards e chaves                              | Lucas  | 3 min     |
| 5     | Conferir as contagens, um card de README e o registro de erros                | agente | 10 min    |

**Fora do ar: nada.** O site antigo responde até o novo entrar no lugar dele, e os cards não passam pelo login. O que as pessoas sentem é ter de entrar de novo uma vez.

## 5. Como voltar

1. **O site, 1 minuto:** [Cloudflare → weebprofile-dashboard → Deployments](https://dash.cloudflare.com/?to=/:account/pages/view/weebprofile-dashboard), na versão de antes da troca, **⋯ → Rollback**. O login volta a ser o de testes, no endereço antigo. Depois, um agente reverte o PR.
2. **Os donos dos cards, 1 minuto, um agente:** quem já tinha entrado volta para o número antigo com um comando pronto (parte 6). O que a pessoa fez depois da troca vai junto.
3. **O que não volta sozinho:** quem criou conta **pela primeira vez** depois da troca não consegue entrar enquanto o site estiver na versão antiga. Os cards dessa pessoa continuam no ar e guardados.

Os passos 1 a 6 não precisam ser desfeitos: ficam prontos para a próxima tentativa.

---

## 6. Detalhe técnico

Tudo o que muda está no PR da troca, que só entra com o "pode trocar".

**A virada é uma linha:** `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` no `[vars]` do `weeb-dashboard/wrangler.toml`, de `pk_test_` para `pk_live_`. A chave pública é o endereço da instância em base64 (`clerk.weebprofile.lucashdo.com$`), então ela já está no PR; confira com a do painel do Clerk antes de mesclar. O resto do código decide por ela:

- **Dois segredos, dois nomes:** com a `pk_live_`, as Functions usam `CLERK_LIVE_SECRET_KEY`; com a `pk_test_`, `CLERK_SECRET_KEY`. Por isso a chave nova pode ser cadastrada dias antes, e o Rollback não pede troca de segredo.
- **O build** passa a ler a chave só do `wrangler.toml` quando roda na Cloudflare. A `VITE_CLERK_PUBLISHABLE_KEY` cadastrada em produção, com a `pk_test_`, deixa de valer e pode ser apagada depois.
- **Contas:** `functions/api/_shared/old-account.ts`, chamado na primeira requisição logada de quem ainda não tem linha em `profiles`. Compara conta do GitHub ou do Google e e-mail verificados nas duas instâncias, move `svgs`, `plugin_secrets`, `templates`, `template_likes` e `profiles` numa transação e anota em `account_moves`. O `id` do card não muda, e a cifra das chaves não depende do dono.
- **Sessão só do site:** `authorizedParties` com o endereço novo, como o Clerk recomenda para produção.
- **Endereço antigo:** um script no `index.html` leva as páginas para o novo. `/svg/*` e `/api/*` são Functions, não páginas, e seguem respondendo em `pages.dev`. O cron continua chamando por lá.

**Conferir antes de mesclar, sem ver segredo nenhum:**

```bash
# Instância de produção no ar, com GitHub e Google ligados
curl -s "https://clerk.weebprofile.lucashdo.com/v1/environment?_clerk_js_version=5" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['display_config']['instance_environment_type'], [k for k,v in d['user_settings']['social'].items() if v['enabled']])"
# Os dois segredos cadastrados (só os nomes)
cd weeb-dashboard && pnpm exec wrangler pages secret list --project-name weebprofile-dashboard
# A tabela nova, antes do merge
pnpm exec wrangler d1 migrations apply weebprofile-db --remote
```

**Contagem, antes e depois** (só leitura; os totais têm que ser iguais):

```bash
pnpm exec wrangler d1 execute weebprofile-db --remote --command "SELECT (SELECT COUNT(*) FROM profiles) contas, (SELECT COUNT(*) FROM svgs) cards, (SELECT COUNT(*) FROM plugin_secrets) chaves"
```

**Se der errado:** login que funciona com toda chamada da API em 401 é frontend e backend em instâncias diferentes. 500 em tudo é `CLERK_LIVE_SECRET_KEY` faltando ou errada; o motivo fica no `error_log` (`pnpm --filter weeb-dashboard logs:errors`).

**Voltar os donos**, depois do Rollback e nunca antes, porque a versão nova moveria tudo de novo:

```bash
pnpm exec wrangler d1 execute weebprofile-db --remote --file scripts/sql/undo-login-move.sql
```

**Prévias e dev local** continuam na instância de testes, que funciona em qualquer endereço. Ela não pode ser apagada enquanto houver conta antiga que não voltou: é nela que o site procura quem a pessoa era.

**Depois da troca, sem pressa:** pôr o endereço novo no Search Console, apagar a `VITE_CLERK_PUBLISHABLE_KEY` de produção e testar um card da Steam com conta de verdade.
