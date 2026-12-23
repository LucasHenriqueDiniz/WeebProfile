-- One-off data change: the public template "Anime & Music" used Last.fm, which since
-- 2026-12-01 only answers keys of a paid account (#145). It uses ListenBrainz now, which
-- is free. Cards already made from the template have their own copy and do not change.
--
-- The UPDATE matches the old values too, so running it again, or after someone edited the
-- template, changes nothing. To undo it, swap the values of SET and WHERE.
--
-- Run from weeb-dashboard/:
--   pnpm exec wrangler d1 execute weebprofile-db --remote --file scripts/sql/2026-12-23-music-template-listenbrainz.sql

UPDATE templates
SET description = 'Combine estatísticas de anime do MyAnimeList com as faixas mais ouvidas no ListenBrainz.',
    plugins_order = 'myanimelist,listenbrainz',
    plugins_config = '{"myanimelist":{"enabled":true,"sections":["statistics"]},"listenbrainz":{"enabled":true,"sections":["top_tracks"]}}'
WHERE id = 'eac59bb5481ce60dc57bf2090ef24c3b'
  AND description = 'Combine estatísticas de anime do MyAnimeList com as faixas mais ouvidas no Last.fm.'
  AND plugins_order = 'myanimelist,lastfm'
  AND plugins_config = '{"myanimelist":{"enabled":true,"sections":["statistics"]},"lastfm":{"enabled":true,"sections":["top_tracks"]}}';
