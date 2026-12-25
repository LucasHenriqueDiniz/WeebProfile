# Login de produção: o que é, o que falta e como trocar

Atualizado em 24/12/2026. As partes 1 a 5 são para o Lucas; a 6 é para quem mexe no código.

**Em uma frase:** o site usa a versão de testes do serviço de login, que alguns navegadores bloqueiam. A versão de verdade já está pronta, em `weebprofile.lucashdo.com`; falta a troca.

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

## 3. O que já está pronto

Tudo o que dependia só do Lucas ficou pronto em 24/12/2026: o endereço `weebprofile.lucashdo.com`, o ambiente de produção no Clerk, os registros do domínio, os botões do GitHub e do Google com credenciais próprias, e a chave do servidor na Cloudflare. Nenhuma chave passa por conversa, issue ou PR.

**Se a chave do servidor precisar ser trocada um dia:** o Clerk só mostra uma chave inteira na hora em que ela é criada. Em **Production**, [API keys](https://dashboard.clerk.com/~/api-keys) → **+ Add new key**, copie, e cole na [Cloudflare](https://dash.cloudflare.com/?to=/:account/pages/view/weebprofile-dashboard/settings/environment-variables), ambiente **Production**, no segredo `CLERK_LIVE_SECRET_KEY`. Ela só vale na publicação seguinte; o <https://weebprofile.lucashdo.com/api/health> diz se está certa. Só então apague a antiga.

## 4. A troca

Longe da meia-noite, quando os cards são refeitos, e com o Lucas por perto para entrar logo depois.

| Ordem | O quê                                                                                          | Quem   | Tempo     |
| ----- | ---------------------------------------------------------------------------------------------- | ------ | --------- |
| 1     | Conferir as duas chaves, o certificado e a contagem de contas, cards e chaves                  | agente | 3 min     |
| 2     | Criar no banco a tabela vazia que anota quem mudou de número                                   | agente | 1 min     |
| 3     | Mesclar o PR da troca. A Cloudflare monta e publica                                            | agente | 2 a 7 min |
| 4     | Entrar em `weebprofile.lucashdo.com` do jeito de sempre e ver se os cards e as chaves aparecem | Lucas  | 3 min     |
| 5     | Conferir as contagens, um card de README e o registro de erros                                 | agente | 5 min     |
| 6     | Avisar a conversa do homelab para a vigia olhar também `https://weebprofile.lucashdo.com`      | agente | 1 min     |

**Fora do ar: nada.** O site antigo responde até o novo entrar no lugar dele, e os cards não passam pelo login. O que as pessoas sentem é ter de entrar de novo uma vez.

**No passo 4, o "jeito de sempre" importa:** o mesmo GitHub, o mesmo Google ou o mesmo e-mail de antes. É por ele que o site acha a conta antiga. Com outro, nasce uma conta vazia, e a antiga continua guardada.

## 5. Como voltar

1. **O site, 1 minuto:** [Cloudflare → weebprofile-dashboard → Deployments](https://dash.cloudflare.com/?to=/:account/pages/view/weebprofile-dashboard), na versão de antes da troca, **⋯ → Rollback**. O login volta a ser o de testes, no endereço antigo. Depois, um agente reverte o PR.
2. **Os donos dos cards, 1 minuto, um agente:** quem já tinha entrado volta para o número antigo com um comando pronto (parte 6). O que a pessoa fez depois da troca vai junto.
3. **O que não volta sozinho:** quem criou conta **pela primeira vez** depois da troca não consegue entrar enquanto o site estiver na versão antiga. Os cards dessa pessoa continuam no ar e guardados.

O que está na parte 3 não precisa ser desfeito: fica pronto para a próxima tentativa.

---

## 6. Detalhe técnico

Tudo o que muda está no PR da troca, que só entra com o "pode trocar".

**A virada é uma linha:** `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` no `[vars]` do `weeb-dashboard/wrangler.toml`, de `pk_test_` para `pk_live_`. A chave pública é o endereço da instância em base64 (`clerk.weebprofile.lucashdo.com$`), então ela já está no PR; confira com a do painel do Clerk antes de mesclar. O resto do código decide por ela:

- **Dois segredos, dois nomes:** com a `pk_live_`, as Functions usam `CLERK_LIVE_SECRET_KEY`; com a `pk_test_`, `CLERK_SECRET_KEY`. Por isso a chave nova pode ser cadastrada dias antes, e o Rollback não pede troca de segredo.
- **O build** passa a ler a chave só do `wrangler.toml` quando roda na Cloudflare. A `VITE_CLERK_PUBLISHABLE_KEY` cadastrada em produção, com a `pk_test_`, deixa de valer e pode ser apagada depois.
- **Contas:** `functions/api/_shared/old-account.ts`, chamado na primeira requisição logada de quem ainda não tem linha em `profiles`. Compara conta do GitHub ou do Google e e-mail verificados nas duas instâncias, move `svgs`, `plugin_secrets`, `templates`, `template_likes` e `profiles` numa transação e anota em `account_moves`. O `id` do card não muda, e a cifra das chaves não depende do dono.
- **Sessão só do site:** `authorizedParties` com o endereço novo, como o Clerk recomenda para produção.
- **Até a troca, os dois endereços mostram o mesmo site**, com o login de testes. Para o Google, o oficial é o antigo: está no `<link rel="canonical">` de `/plugins` e `/templates`, no cabeçalho `Link` de `/` e `/templates/<id>` (`public/_headers`), no sitemap e no robots. O PR da troca passa tudo para o novo de uma vez, e um teste reprova se um deles ficar para trás.
- **Regra de cache, desde 24/12:** em `lucashdo.com` existe a Cache Rule "WeebProfile: sem cache na borda", só para `http.host eq "weebprofile.lucashdo.com"`, com **Bypass cache** e **Browser TTL: Respect origin**. Com ela, o endereço novo entrega os mesmos cabeçalhos do antigo. Sem ela, o domínio troca o `no-cache` de `/svg/<id>.svg` por 4 horas, e um card copiado de lá demora a atualizar no README e não anima de novo ao recarregar. **Para voltar:** [Cloudflare → lucashdo.com → Caching → Cache Rules](https://dash.cloudflare.com/?to=/:account/lucashdo.com/caching/cache-rules), desligar a regra 2.
- **DMARC:** o Clerk sugere um TXT `_dmarc.weebprofile`. Não precisa: sem ele vale o de `lucashdo.com`, que já é `p=none`.
- **Endereço antigo:** um script no `index.html` leva as páginas para o novo. `/svg/*` e `/api/*` são Functions, não páginas, e seguem respondendo em `pages.dev`. O cron continua chamando por lá.

**Conferir antes de mesclar, sem ver segredo nenhum:**

```bash
# As duas chaves, por dentro do site no ar: "login" é a de hoje, "nextLogin" a que vai entrar
curl -s https://weebprofile.lucashdo.com/api/health
# Instância de produção no ar, com GitHub e Google ligados
curl -s "https://clerk.weebprofile.lucashdo.com/v1/environment?_clerk_js_version=5" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['display_config']['instance_environment_type'], [k for k,v in d['user_settings']['social'].items() if v['enabled']])"
# A regra de cache: num card que existe, tem que vir "no-cache, s-maxage=60", e não "max-age=14400"
curl -sI "https://weebprofile.lucashdo.com/svg/<id>.svg" | grep -i '^cache-control'
# A tabela nova, antes do merge, de weeb-dashboard/
pnpm exec wrangler d1 migrations apply weebprofile-db --remote
```

Depois da troca, o `/api/health` mostra as mesmas chaves como `login` (a de produção) e `oldLogin` (a de testes, onde o site procura as contas antigas). As duas precisam dizer "ok".

**Ensaiado em 24/12**, no banco das prévias e só com pessoas inventadas: a ida com o SQL do código, repetida duas vezes sem mudar nada, e a volta com o `undo-login-move.sql`, que devolveu cada linha ao dono de antes.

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
