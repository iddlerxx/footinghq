<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## FootingHQ project rules

- Store money as integer cents. GST is 10%. Calculate quote totals on the server.
- Turn on Row Level Security for every table. This Supabase project has automatic API grants turned off, so every SQL change includes explicit GRANT statements.
- Put database changes in SQL files that can be pasted into the Supabase SQL Editor.
- Put secrets in `.env.local` only. Never ask for keys to be pasted into chat.
- The browser-safe Supabase key is the publishable key: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Do not use an anon key environment variable.
