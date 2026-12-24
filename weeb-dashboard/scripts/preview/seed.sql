-- What the previews' database starts with. Everything here is invented: nothing is copied from
-- production, and nobody has these accounts. Running it again puts these rows back as they are
-- here and leaves the rest alone.
--
-- Run from weeb-dashboard/:
--   pnpm exec wrangler d1 execute weebprofile-db-preview --env preview --remote --file scripts/preview/seed.sql

INSERT OR REPLACE INTO templates
  (id, user_id, name, description, style, size, theme, plugins_order, plugins_config, ui_config, is_public, created_at)
VALUES
  (
    'preview-template-code', 'preview-example', 'Exemplo: código',
    'Modelo inventado, só das prévias: perfil, repositórios e calendário do GitHub.',
    'default', 'full', 'purple', 'github',
    '{"github":{"enabled":true,"sections":["profile","top_repositories","calendar"]}}', '{}', 1, '2026-12-01T12:00:00.000Z'
  ),
  (
    'preview-template-anime', 'preview-example', 'Exemplo: anime e música',
    'Modelo inventado, só das prévias: MyAnimeList e ListenBrainz no estilo terminal.',
    'terminal', 'half', 'pink', 'myanimelist,listenbrainz',
    '{"myanimelist":{"enabled":true,"sections":["statistics"]},"listenbrainz":{"enabled":true,"sections":["top_tracks"]}}', '{}', 1, '2026-12-01T12:01:00.000Z'
  ),
  (
    'preview-template-games', 'preview-example', 'Exemplo: jogos',
    'Modelo inventado, só das prévias: Steam e Codewars.',
    'default', 'half', 'cyan', 'steam,codewars',
    '{"steam":{"enabled":true,"sections":["statistics"]},"codewars":{"enabled":true,"sections":["completed_kata"]}}', '{}', 1, '2026-12-01T12:02:00.000Z'
  );
