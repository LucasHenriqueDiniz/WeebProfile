-- Going back to the old login (docs/clerk-production-migration.md): gives everything back to the
-- Clerk ids people had before, the reverse of functions/api/_shared/old-account.ts. What they made
-- since the change goes with them. Run it after the old version of the site is live again, and not
-- while the new one is: the next visit would move everything forward.
--
-- Run from weeb-dashboard/:
--   pnpm exec wrangler d1 execute weebprofile-db --remote --file scripts/sql/undo-login-move.sql
--
-- Who had two old accounts gets it all in the one they used last.

UPDATE svgs SET user_id = (SELECT old_user_id FROM account_moves m WHERE m.new_user_id = svgs.user_id ORDER BY m.rowid LIMIT 1)
WHERE user_id IN (SELECT new_user_id FROM account_moves);

UPDATE templates SET user_id = (SELECT old_user_id FROM account_moves m WHERE m.new_user_id = templates.user_id ORDER BY m.rowid LIMIT 1)
WHERE user_id IN (SELECT new_user_id FROM account_moves);

UPDATE OR IGNORE plugin_secrets SET user_id = (SELECT old_user_id FROM account_moves m WHERE m.new_user_id = plugin_secrets.user_id ORDER BY m.rowid LIMIT 1)
WHERE user_id IN (SELECT new_user_id FROM account_moves);

UPDATE OR IGNORE template_likes SET user_id = (SELECT old_user_id FROM account_moves m WHERE m.new_user_id = template_likes.user_id ORDER BY m.rowid LIMIT 1)
WHERE user_id IN (SELECT new_user_id FROM account_moves);

UPDATE OR IGNORE profiles SET user_id = (SELECT old_user_id FROM account_moves m WHERE m.new_user_id = profiles.user_id ORDER BY m.rowid LIMIT 1)
WHERE user_id IN (SELECT new_user_id FROM account_moves);

DELETE FROM account_moves;
