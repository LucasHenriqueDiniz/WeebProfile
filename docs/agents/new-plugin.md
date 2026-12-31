## Como adicionar um novo plugin

### 1. Criar a estrutura de arquivos

`pnpm --filter @weeb/weeb-plugins create-plugin <nome>` gera a estrutura abaixo, registra no `PluginManager` e roda o `generate-metadata` (detalhes em `weeb-plugins/scripts/templates/plugin-template/README.md`).

**Nome:** snake_case minúsculo começando por letra (`github_repo`), regra em `weeb-plugins/src/plugins/shared/plugin-name.ts`. O nome é a chave do plugin no D1 (`plugin_secrets.plugin`), nos `plugins_config` salvos e em `messages/plugins/`, então renomear depois é migração de dados. O script recusa outro formato e o `plugin-name.test.ts` reprova plugin registrado fora dele (exceção histórica: `16personalities`).

```
weeb-plugins/src/plugins/{nome}/
├── index.tsx              # Implementação da interface Plugin
├── plugin.metadata.ts     # Metadados (seções, campos, opções de config)
├── types.ts               # Tipos TypeScript específicos
├── components/
│   ├── Render{Nome}.tsx   # Componente raiz que recebe { config, data, style, size }
│   └── {Secao}.tsx        # Um componente por seção
├── services/
│   ├── fetchData.ts       # Busca dados reais da API
│   └── mock-data.ts       # Dados fake para modo dev/preview
└── previews/              # SVGs de preview (gerados automaticamente)
```

### 2. Implementar `index.tsx`

O template já traz o objeto `Plugin` pronto para preencher; `steam/index.tsx` é a referência.

- `essentialConfigKeys`: as chaves guardadas em `plugin_secrets` (D1). Iguais às do `plugin.metadata.ts`; se divergirem, o `pnpm validate` só avisa, não reprova.
- `fetchData(config, dev, essentialConfig, previewMode)`: com `dev`, devolve o mock sem chamada externa. Se a API falhar, lançar erro com o nome do provedor e o status, nunca devolver o mock: o gerador trataria como sucesso e o card bom do usuário seria trocado.
- `render(config, data)`: `style` e `size` vêm do config.

### 3. Implementar `plugin.metadata.ts`

Ver `steam/plugin.metadata.ts` como referência canônica. Campos obrigatórios:

- `displayName`, `description`, `category` (uma de `PLUGIN_CATEGORIES` em `weeb-plugins/src/plugins/categories.ts`: `coding`, `music`, `anime`, `gaming`, `profile`, `fitness`, `languages`, `repository`; categoria nova precisa de rótulo em `landing.plugins.categories` e `wizard.plugins.categories`, cobrado por `lib/landing/landing-plugins.test.ts`)
- `icon` (nome de ícone do `lucide-react`)
- `requiredFields` — campos que vão para a config pública (ex: `["username"]`)
- `essentialConfigKeys` — segredos armazenados em `plugin_secrets` (D1) (ex: `["apiKey"]`)
- `essentialConfigKeysMetadata` — descrição de cada segredo para o dashboard
- `sections[]` — cada seção com `id`, `name`, `description`, `configOptions[]`

### 4. Conferir o registro

O `create-plugin` já registra em `weeb-plugins/src/plugins/manager.ts` e exporta em `weeb-plugins/src/plugins/index.ts`. Só mexer à mão se o plugin não veio do script.

### 5. Implementar `calculateHeight()`

A altura do SVG é calculada **estaticamente** somando o `calculateHeight()` de cada seção habilitada (sem browser). A função é obrigatória na interface `Plugin`, e o `0` que o template traz faz o `calculate-height.test.ts` falhar até ser trocado. Se o plugin tiver seções com altura variável (listas, grids), garanta que `calculateHeight()` reflita o layout real renderizado.

**O header do terminal (32px, `TERMINAL_HEADER_HEIGHT`) não entra no `calculateHeight()`.** Ele é desenhado uma vez por SVG, acima de todos os plugins, e o `generateSvg` soma os 32px uma vez quando o estilo é terminal e o header está visível. Até 11/2026, 53 seções terminais tinham o header embutido na própria altura (o `audit:heights` media com o header desenhado): um card com três seções do Stack Overflow saía com 96px de terminal vazio com o header desligado, que é o padrão. Outras não contavam, e um card do Dev.to com o header ligado perdia os últimos 8px. O `audit:heights` mede sem o header, então ele compara exatamente o que a seção desenha.

Para medir: `pnpm --filter @weeb/svg-generator audit:heights -- --plugin=<nome> --variants --engine=all`. O `--variants` passa por cada opção que muda a altura (boolean invertido, cada valor de select, número no mínimo e no máximo), o `--engine=all` mede em Chrome, Firefox e WebKit e compara com o mais alto, e `--data-variants=<módulo>` troca o mock (mais itens, sem imagem). O teste da seção copia as linhas do `--json` para um `section-heights.test.ts` que chama `wrongHeights` (`plugins/shared/measured-heights.ts`). Linha de texto em terminal precisa de `line-height` fixo: só com `sm-text` (font-size) o Firefox desenhava 17px onde o Chrome desenha 16. A auditoria de 18/11/2026, seção por seção, antes e depois, está em [`docs/section-heights-audit.md`](../section-heights-audit.md).

**Seção Custom (opcional):** deixa a pessoa desenhar o card com um SVG próprio e as variáveis do plugin. O passo a passo está em [`docs/custom-section.md`](../custom-section.md#adding-it-to-another-plugin).

### 6. Regenerar o metadata centralizado

```bash
pnpm --filter @weeb/weeb-plugins run generate-metadata
```

Rodar de novo a cada mudança no `plugin.metadata.ts` e traduzir as chaves novas de `pt.json` e `es.json` em `weeb-dashboard/messages/plugins/{nome}/`. `metadata.ts` é **auto-gerado** — nunca editar manualmente.

### 7. Arquivos fora da pasta do plugin

O script não mexe nestes:

- `weeb-dashboard/lib/plugin-icons.ts`: ícone do plugin (`plugin-icons.test.ts` reprova sem ele)
- `weeb-dashboard/public/locales/{en,pt,es}/translation.json`: descrição em `landing.plugins.descriptions`
- `weeb-dashboard/lib/landing/landing-plugins.ts`: posição no grid da landing (opcional, sem ela o plugin aparece no fim) e `NOT_A_PLATFORM`, se não for uma plataforma própria
- `weeb-plugins/src/plugins/upstream-failure.test.ts` e `upstream-timeouts.test.ts`: um caso do plugin, se ele chama API externa
- `svg-generator/src/db/app-credentials.ts`: só se a credencial for da aplicação, como Steam, Battle.net e Riot
- `README.md`: linha na tabela de plugins
- Previews e `docs/plugins.md`: `pnpm generate-previews` (exige o gerador na porta 3001, ver `.claude/commands/generate-previews.md`) e depois `pnpm generate-plugins-doc`
