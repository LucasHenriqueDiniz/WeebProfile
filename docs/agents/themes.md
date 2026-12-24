## Temas e estilos

**Dois estilos visuais:** `default` e `terminal`

**Temas built-in** (em `weeb-plugins/src/themes/themes.ts`):

- Default: `default`, `purple`, `pink`, `cyan`, `orange`, `blue`, `green`, `red`
- Terminal: `default`, `dracula`, `monokai`

**Variáveis CSS de tema** — prefixo `--default-color-*` ou `--terminal-color-*`. Cada plugin herda essas variáveis; não usar cores hardcoded.

**Cinzas do estilo default** (medidos contra as páginas do GitHub, `#ffffff` e `#0d1117`; `theme-utils.test.ts` cobra os oito temas):

| Texto      | Fixo, base                  | Branco / escuro | Fixo em página escura      | Escuro      | `auto` claro               | Branco | `auto` escuro | Escuro |
| ---------- | --------------------------- | --------------- | -------------------------- | ----------- | -------------------------- | ------ | ------------- | ------ |
| principal  | `#717e8a`                   | 4,16 / 4,55     | `#9fa9b5`                  | 7,95        | `#5d6772`                  | 5,76   | `#9fa9b5`     | 7,95   |
| secundário | `rgba(112, 125, 137, 0.97)` | 3,99 / 4,29     | `#6e7781`, claro `#8c959f` | 4,16 / 6,23 | `rgba(96, 104, 113, 0.94)` | 4,94   | `#8b949e`     | 6,15   |

O card é transparente, então no modo fixo a cor da base pode cair nos dois fundos. O contraste de uma cor opaca no branco vezes o contraste dela no escuro dá sempre 18,9: nenhuma passa de 4,35 nos dois, e nenhuma é mais fraca que outra nos dois. Por isso o secundário da base é translúcido, puxando para o fundo que estiver embaixo; trocá-lo por uma cor opaca inverte a hierarquia num dos temas do GitHub.

**`auto` claro em página escura:** no Safari a variante clara pode cair no GitHub escuro (medição na seção do modo `auto`). Por isso o texto dela não é o quase preto do GitHub: o principal dá 3,29 no escuro (3,03 sobre `bg-default-muted/10`) e o secundário 3,10, contra 1,20 do `#1f2328` que ela tinha até 23/12/2026. O teste exige 4,5 no branco e na superfície, 3,0 no escuro e o secundário mais fraco nos dois. O quase preto ficou em `lightSurfaceText`, para o texto em cima da superfície clara do tema.

**Fixo em página escura:** o card fixo leva também um `@media (prefers-color-scheme: dark)` que troca só o texto pelos cinzas que os cards tinham até 12/2026 (`fixedDarkPageText` em `themes.ts`, `buildDarkPageCss` em `theme-utils.ts`). Destaque e superfície não mudam. A base continua inline no container, e quem não entende a regra, ou erra o tema da página, mostra a base, que lê nos dois fundos. Tema custom e terminal não levam a regra. Ela usa `!important` (só isso ganha de declaração inline) dentro de `:where` (peso zero, para o CSS próprio do autor continuar ganhando): CSS próprio que pinta um fundo claro no card tem que fixar também o texto, com `--default-color-default: … !important`.

Medido em 22/12/2026, card fixo dentro de `<img>`, sistema e página em temas iguais e diferentes (10 cargas por combinação no WebKit, WKWebView do macOS 26.5; Chrome 159 e Firefox 150 respondem sempre igual):

| Sistema | Página                | Chrome 159, Firefox 150 | WebKit                  |
| ------- | --------------------- | ----------------------- | ----------------------- |
| claro   | clara ou sem declarar | base                    | base (20/20)            |
| claro   | escura                | texto da página escura  | base (10/10)            |
| escuro  | escura                | texto da página escura  | base 8, página escura 2 |
| escuro  | clara                 | base                    | base 7, página escura 3 |
| escuro  | branca, sem declarar  | texto da página escura  | base 7, página escura 3 |

O erro que pesa é o texto da página escura no branco (2,38), que era o de todo card até 12/2026: no Safari pede sistema escuro com página clara; no Chrome e no Firefox, uma página branca que não declara `color-scheme` (o GitHub declara).

**O tema da página, no painel:** o `<img>` responde pelo `color-scheme` da página, então o `globals.css` declara o do tema do site em `:root` e `.dark`; sem isso, a galeria no tema claro com o sistema escuro mostrava o texto do escuro. O preview do editor não é `<img>`: o `PreviewSvgContainer` passa o tema do site em `colorVariant`.

**Texto sobre a superfície do tema:** a superfície do modo fixo é opaca e clara em qualquer página, e ali os cinzas da base caem para 3,5 e os da página escura para 2,2. Bloco que pinta a superfície e tem texto dentro usa a classe `default-on-surface` (cards do `github_repo`, tiles do Code Habits), não `bg-default-surface`: ela pinta o fundo e troca o texto pelos cinzas do GitHub (`lightSurfaceText`, aplicado por `withSurfaceText` em `themes/theme-utils.ts`). CSS próprio que mude `--default-color-default` no container não alcança esse texto: ali valem `--default-surface-text`, `-muted` e `-muted-light`. Em cima de `bg-default-muted/10` (etiquetas), use `text-default-text`: o secundário cai para 3,6 no branco. Classe com opacidade, como `bg-default-surface/60`, não existe no CSS e não pinta nada.

**Custom themes:** usuário pode sobrescrever qualquer variável `--default-color-*` via `customThemeColors: Record<string, string>` no wizard do dashboard. O worker e o preview só aceitam cor simples (`sanitizeCustomThemeColors`). Até 11/2026 o worker descartava o campo e o SVG gerado saía no tema base, embora o preview mostrasse as cores.

O card salva só as cores que a pessoa escolheu. O resto vem de `customThemeBase`: o tema default, com o secundário em hexadecimal, porque o campo de cor do editor não aceita transparência.

**`ui_config` é regravado inteiro ao salvar.** O que o editor não carregar some do D1 no próximo save: o editor de perfil não carregava `customThemeColors`, e o de repositório não carregava nada do `ui_config`. Os dois wizards salvam com `buildStyleUiConfig` e os dois editores carregam com `readStyleUiConfig` (`lib/config/svg-config-helpers.ts`). Campo novo de estilo entra nas duas funções; `svg-config-helpers.test.ts` faz a ida e volta.

### Modo de cor `auto` (claro/escuro)

Um SVG só, claro no GitHub claro e escuro no GitHub escuro. Liga com `ui_config.colorMode = "auto"` (sem coluna nova; o `theme` continua sendo a paleta) e vale para os dois estilos.

- **Como sai no SVG:** o `PluginStyles` não põe as variáveis inline (declaração inline ganha de qualquer regra, media query inclusa). Emite um `<style>` com a paleta clara na regra base e a escura dentro de `@media (prefers-color-scheme: dark)`, escopado por `data-theme-scope` (`buildAutoThemeCss` em `themes/theme-utils.ts`).
- **Paletas:** `defaultLightThemes` e `defaultDarkThemes` (as duas variantes de cada tema default; o modo fixo é uma terceira, `defaultThemes`, mais o texto de `fixedDarkPageText`) e `terminalLightThemes` (contraparte clara de cada terminal), em `themes.ts`. Variável de tema nova precisa existir em todas; `theme-utils.test.ts` confere. As faixas zebradas do `TerminalGrid` usam `--terminal-color-stripe` (preto a 25% no escuro, 4% no claro); preto a 25% fixo deixava o texto cinza em 1,9:1 na variante clara. O mesmo teste exige 4,5:1 de todo texto do terminal claro, no fundo e na faixa.
- **`customThemeColors` no auto:** valem todas na variante clara. A escura herda só `--default-color-highlight`; superfície e texto vêm da paleta escura, senão uma superfície branca customizada desfaria o modo escuro.
- **Estilo default é transparente:** no auto mudam texto, destaque e superfícies; o fundo é o da página.
- **Preview do dashboard:** mostra uma variante por vez, sobre a página clara ou escura do GitHub, com um botão para trocar (`GithubPageToggle`, em `components/preview/GithubPage.tsx`). A variante é forçada por `colorVariant`, sem media query, então não depende do tema de quem está vendo.

**Comportamento medido (15/11/2026, Playwright 1.60 headless, SVG servido como `image/svg+xml` dentro de `<img>`, contexto novo e URL única por combinação):** Chromium e Firefox avaliam `prefers-color-scheme` dentro do SVG pelo `color-scheme` da página que embute. WebKit não: ignora a página. Variante que o terminal auto desenhou:

| SO \ `color-scheme` da página | Chromium 151 / Firefox 150                     | WebKit 26.4                                          |
| ----------------------------- | ---------------------------------------------- | ---------------------------------------------------- |
| claro                         | `light` → claro, `dark` → escuro, sem → claro  | claro nas 3 (18/18 em 3 rodadas, terminal e dracula) |
| escuro                        | `light` → claro, `dark` → escuro, sem → escuro | oscila entre rodadas: 8/18 escuro                    |

Chromium e Firefox: 12/12 cada (terminal default e dracula; claro = #f6f8fa / #ffffff, escuro = #161b22 / #0d1117 no default). Terminal sem `auto` (controle): escuro nas 6, nos três browsers.

**No GitHub real** (README de perfil, deslogado, onde o tema do GitHub segue o SO; o GitHub põe `color-scheme: dark` no `<html>` no tema escuro). Corpo do terminal auto:

| Browser      | GitHub claro             | GitHub escuro                                                       |
| ------------ | ------------------------ | ------------------------------------------------------------------- |
| Chromium 151 | claro (repo e camo)      | escuro (repo e camo)                                                |
| Firefox 150  | claro (repo e camo)      | escuro (repo e camo)                                                |
| WebKit 26.4  | claro (9/9 em 3 rodadas) | **claro em 7/9**: escuro só 2/3 pelo arquivo do repo, 0/6 pelo camo |

Conclusão: no Safari um card auto pode sair claro sobre o GitHub escuro. Isso é medido no WebKit do Playwright com tema emulado, não no Safari de verdade. E com o SO claro ele ignora uma página escura (18/18 claro), então quem escolheu no GitHub um tema diferente do SO também vê a variante errada.

**Fallback com duas URLs (medido, mesmo README):** `<picture><source media="(prefers-color-scheme: dark)" srcset="…escuro.svg"><img src="…claro.svg"></picture>`. O sanitizer do GitHub mantém e embrulha em `<themed-picture>`. Acertou nos três browsers, nos dois temas: WebKit escuro 3/3, claro 3/3. O `media` do `<source>` é avaliado no documento do GitHub. Não medido: se ele segue o tema escolhido no GitHub quando difere do SO (só dá para medir logado, mudando o tema da conta). O dashboard ainda não serve as duas variantes fixas de um card auto, e o snippet (`lib/utils/markdown.ts`) não usa `<picture>`.

- **`<themed-picture>` é inline** nos três browsers, então dois cards de 50% lado a lado cabem numa linha, desde que os tags estejam colados. Par clonado no DOM do GitHub, com `<img align="top" width="50%">`: com tags colados, 1 linha em 390/768/1034/1280/1440 px, igual ao par de `<img>` puro. Com quebra de linha ou indentação dentro do `<picture>`: 2 linhas em todas as larguras. Foi clone no DOM, não um README publicado.

**CSS de plugin:** cada plugin pode ter CSS específico em `styles` no objeto do plugin. O `svg-generator` injeta automaticamente via `PluginStyles.tsx`.
