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

```typescript
import type { Plugin } from '../shared/types/plugin'
import type { PluginConfig, PluginData } from '../../types/index'
import type { EssentialPluginConfig } from '../shared/types/base'
import type { MinhaConfig, MeusDados } from './types'
import { RenderMeuPlugin } from './components/RenderMeuPlugin'
import { fetchMeuPlugin } from './services/fetchData'

export const meuPlugin: Plugin<PluginConfig & MinhaConfig, PluginData & MeusDados> = {
  name: 'meuplugin',                         // snake_case, único
  essentialConfigKeys: ['apiKey'],           // chaves armazenadas em plugin_secrets (D1)
  config: { enabled: false, sections: [] } as PluginConfig & MinhaConfig,

  fetchData: async (config, dev = false, essentialConfig?: EssentialPluginConfig, previewMode = false) => {
    return await fetchMeuPlugin(config, dev, essentialConfig?.apiKey, previewMode)
  },

  render: (config, data) => {
    const style = ((config as any).style || 'default') as 'default' | 'terminal'
    const size  = ((config as any).size  || 'half')    as 'half'    | 'full'
    return <RenderMeuPlugin config={config} data={data} style={style} size={size} />
  },
}
```

### 3. Implementar `plugin.metadata.ts`

Ver `steam/plugin.metadata.ts` como referência canônica. Campos obrigatórios:

- `displayName`, `description`, `category` (uma de `PLUGIN_CATEGORIES` em `weeb-plugins/src/plugins/categories.ts`: `coding`, `music`, `anime`, `gaming`, `profile`, `fitness`, `languages`, `repository`; categoria nova precisa de rótulo em `landing.plugins.categories` e `wizard.plugins.categories`, cobrado por `lib/landing/landing-plugins.test.ts`)
- `icon` (nome de ícone do `lucide-react`)
- `requiredFields` — campos que vão para a config pública (ex: `["username"]`)
- `essentialConfigKeys` — segredos armazenados em `plugin_secrets` (D1) (ex: `["apiKey"]`)
- `essentialConfigKeysMetadata` — descrição de cada segredo para o dashboard
- `sections[]` — cada seção com `id`, `name`, `description`, `configOptions[]`

### 4. Registrar no `PluginManager`

Arquivo: `weeb-plugins/src/plugins/manager.ts`

```typescript
import { meuPlugin } from "./meuplugin/index"

// No construtor:
this.register(meuPlugin)
```

### 5. Implementar `calculateHeight()` (se aplicável)

A altura do SVG é calculada **estaticamente** somando o `calculateHeight()` de cada seção habilitada (sem browser/Playwright). Se o plugin tiver seções com altura variável (listas, grids), garanta que `calculateHeight()` reflita o layout real renderizado.

**O header do terminal (32px, `TERMINAL_HEADER_HEIGHT`) não entra no `calculateHeight()`.** Ele é desenhado uma vez por SVG, acima de todos os plugins, e o `generateSvg` soma os 32px uma vez quando o estilo é terminal e o header está visível. Até 11/2026, 53 seções terminais tinham o header embutido na própria altura (o `audit:heights` media com o header desenhado): um card com três seções do Stack Overflow saía com 96px de terminal vazio com o header desligado, que é o padrão. Outras não contavam, e um card do Dev.to com o header ligado perdia os últimos 8px. O `audit:heights` mede sem o header, então ele compara exatamente o que a seção desenha.

Para medir: `pnpm --filter @weeb/svg-generator audit:heights -- --plugin=<nome> --variants --engine=all`. O `--variants` passa por cada opção que muda a altura (boolean invertido, cada valor de select, número no mínimo e no máximo), o `--engine=all` mede em Chrome, Firefox e WebKit e compara com o mais alto, e `--data-variants=<módulo>` troca o mock (mais itens, sem imagem). O teste da seção copia as linhas do `--json` para um `section-heights.test.ts` que chama `wrongHeights` (`plugins/shared/measured-heights.ts`). Linha de texto em terminal precisa de `line-height` fixo: só com `sm-text` (font-size) o Firefox desenhava 17px onde o Chrome desenha 16. A auditoria de 18/11/2026, seção por seção, antes e depois, está em [`docs/section-heights-audit.md`](../section-heights-audit.md).

### 6. Regenerar o metadata centralizado

```bash
pnpm --filter @weeb/weeb-plugins run generate-metadata
```

`metadata.ts` é **auto-gerado** — nunca editar manualmente.
