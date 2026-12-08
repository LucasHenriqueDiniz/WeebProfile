## Padrões de código

### Componentes React de plugin

- Recebem sempre `{ config, data, style, size }` como props
- `style: 'default' | 'terminal'` controla o visual
- `size: 'half' | 'full'` controla largura (415px vs 830px)
- Usar variáveis CSS de tema, nunca cores hardcoded
- Cada seção é um componente separado em `components/`

### TypeScript

- Tipagem estrita; sem `any` exceto onde o padrão do plugin exige (ex: `(config as any).style`)
- `EssentialPluginConfig` é `Record<string, string>` — acesso por chave dinâmica é esperado
- Rodar `pnpm typecheck` antes de commitar

### Dados mock

- Todo plugin tem `services/mock-data.ts` com dados estáticos realistas
- `fetchData(config, dev=true)` deve retornar mock sem fazer chamadas externas
- `previewMode=true` sinaliza para não converter imagens em base64 (performance)
