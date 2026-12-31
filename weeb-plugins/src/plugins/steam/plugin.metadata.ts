/**
 * Metadata do Plugin Steam
 *
 * This file defines all sections, configurations and options for the Steam plugin.
 * É usado para gerar automaticamente o metadata.ts centralizado.
 *
 * DO NOT edit metadata.ts manually - it is generated automatically from this file.
 */

export const steamPluginMetadata = {
  displayName: "Steam",
  description: "Show your Steam gaming statistics",
  category: "gaming" as const,
  icon: "Gamepad2",
  requiredFields: [],
  // No apiKey. The Steam Web API key identifies the caller, not the account being
  // read -- any valid key can fetch any public profile -- so the generator uses its
  // own (see svg-generator/src/db/app-credentials.ts) instead of asking each user
  // for a credential that also administers their game server tokens.
  essentialConfigKeys: ["steamId"],
  essentialConfigKeysMetadata: [
    {
      key: "steamId",
      label: "Steam profile",
      // Campo de texto, não botão de conexão. Aqui existiu um "Entrar com Steam"
      // (OpenID 2.0) cujo único resultado era o SteamID64 -- identificador público,
      // sem token nem escopo. Cinco arquivos, cookie de state e selo cifrado para
      // obter um número que a pessoa pode colar. O atrito real era só que a URL de
      // vanity não mostra o número; o servidor agora resolve isso (ver
      // weeb-dashboard/functions/api/_shared/steam-id.ts).
      type: "text" as const,
      placeholder: "steamcommunity.com/id/seu-perfil",
      description: "Paste your Steam profile URL (or the 17-digit SteamID64)",
      docKey: "steam.steamId",
    },
  ],
  sections: [
    {
      id: "statistics",
      name: "Statistics",
      description: "General statistics from Steam",
      configOptions: [
        {
          key: "statistics_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "statistics_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Statistics",
        },
        {
          key: "statistics_show_featured",
          label: "Show featured game",
          type: "boolean" as const,
          defaultValue: true,
          description: "Show the 'Destaque recente' card with the most played game in the last 2 weeks",
        },
      ],
    },
    {
      id: "recent_games",
      name: "Recent Games",
      description: "Games played in the last 2 weeks",
      configOptions: [
        {
          key: "recent_games_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "recent_games_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Recent Games",
        },
        {
          key: "recent_games_max",
          label: "Maximum games",
          type: "number" as const,
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 games",
          tooltip: "Maximum number of recent games to display. Games are ordered by most recently played.",
        },
        {
          key: "recent_games_style",
          label: "Display style",
          type: "select" as const,
          defaultValue: "list",
          description: "Choose how games are displayed",
          options: [
            { value: "list", label: "List" },
            { value: "compact", label: "Compact Grid (5 per row)" },
          ],
        },
      ],
    },
    {
      id: "top_games",
      name: "Top Games",
      description: "Most played games by total playtime",
      configOptions: [
        {
          key: "top_games_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "top_games_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Top Games",
        },
        {
          key: "top_games_max",
          label: "Maximum games",
          type: "number" as const,
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 games",
          tooltip: "Maximum number of top games to display. Games are ordered by total playtime (most played first).",
        },
        {
          key: "top_games_style",
          label: "Display style",
          type: "select" as const,
          defaultValue: "list",
          description: "Choose how games are displayed",
          options: [
            { value: "list", label: "List" },
            { value: "compact", label: "Compact Grid (5 per row)" },
          ],
        },
      ],
    },
    {
      id: "custom",
      name: "Custom",
      description: "Your own drawing, filled with your data on every update",
      configOptions: [
        {
          key: "custom_design",
          label: "Drawing",
          type: "select" as const,
          defaultValue: "podium",
          options: [
            { value: "podium", label: "Podium" },
            { value: "arcade", label: "Arcade" },
            { value: "own", label: "My own drawing" },
          ],
        },
        {
          key: "custom_svg",
          label: "Your drawing",
          type: "drawing" as const,
          description: "An SVG where the names of your data, in double braces, become your numbers.",
        },
        {
          key: "custom_svg_narrow",
          label: "Your drawing for phones",
          type: "drawing" as const,
          description: "Shown in a README on a narrow screen",
        },
        {
          key: "custom_fields",
          label: "Settings of the drawing",
          type: "drawing-fields" as const,
        },
      ],
    },
  ],
  exampleConfig: {
    enabled: true,
    sections: ["statistics", "recent_games", "top_games"],
  },
}
