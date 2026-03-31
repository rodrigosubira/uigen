# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

UIGen is an AI-powered React component generator with live preview. Users describe components in a chat interface, and an LLM generates React code that renders in a sandboxed iframe preview. The app works without an API key using a mock provider that returns static components.

## Commands

- `npm run setup` — install deps, generate Prisma client, run migrations (first-time setup)
- `npm run dev` — start dev server with Turbopack (requires `node-compat.cjs` shim via NODE_OPTIONS)
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm test` — run all tests (vitest, jsdom environment)
- `npx vitest run src/lib/__tests__/file-system.test.ts` — run a single test file
- `npx prisma migrate dev` — apply pending migrations
- `npm run db:reset` — reset database (destructive)

## Architecture

### Two File Systems

The app has **two distinct file systems**: the real project source code (Next.js app) and a **virtual in-memory file system** (`VirtualFileSystem` in `src/lib/file-system.ts`) that holds user-generated React components. The virtual FS never writes to disk — it exists entirely in memory on the client and is serialized to the database as JSON for persistence.

### Request Flow

1. User sends a chat message → `ChatContext` (`src/lib/contexts/chat-context.tsx`) calls `/api/chat` via Vercel AI SDK's `useChat`
2. The API route (`src/app/api/chat/route.ts`) reconstructs a `VirtualFileSystem` from the serialized files sent in the request body
3. `streamText` runs with two tools: `str_replace_editor` (create/edit/view files) and `file_manager` (rename/delete)
4. Tool calls stream back to the client where `FileSystemContext` (`src/lib/contexts/file-system-context.tsx`) applies them to the client-side VirtualFileSystem via `handleToolCall`
5. `PreviewFrame` watches for file changes via `refreshTrigger`, transforms JSX with Babel standalone, builds an import map with blob URLs, and renders everything in a sandboxed iframe

### AI Tools (LLM-facing)

- **`str_replace_editor`** (`src/lib/tools/str-replace.ts`) — create files, view files, string replace, insert at line. Mirrors Anthropic's text editor tool pattern.
- **`file_manager`** (`src/lib/tools/file-manager.ts`) — rename/delete files and directories.

Both tools operate on the `VirtualFileSystem` instance and are executed server-side during streaming, then replayed client-side via `onToolCall`.

### Preview Pipeline

`src/lib/transform/jsx-transformer.ts` handles the entire preview compilation:
- Transforms JSX/TSX files using Babel standalone (in-browser)
- Creates blob URLs for each transformed file
- Builds an ES module import map with `@/` alias resolution and extension-less imports
- Third-party packages resolve to `esm.sh` CDN URLs
- Missing imports get placeholder modules to avoid hard crashes
- CSS files are collected and injected as `<style>` tags

### Mock Provider

When `ANTHROPIC_API_KEY` is not set, `src/lib/provider.ts` uses `MockLanguageModel` — a full `LanguageModelV1` implementation that returns hardcoded counter/form/card components with simulated streaming. It limits to 4 steps vs 40 for the real provider.

### Auth & Data

- JWT-based auth using `jose` (not NextAuth), stored in httpOnly cookies. See `src/lib/auth.ts`.
- Server Actions in `src/actions/` handle sign up, sign in, project CRUD.
- Anonymous users can use the app without auth; work is tracked client-side via `anon-work-tracker.ts`.
- Prisma with SQLite. The Prisma client is generated to `src/generated/prisma`. The database schema is defined in `prisma/schema.prisma` — reference it anytime you need to understand the structure of data stored in the database.
- Projects store messages and virtual FS state as JSON strings in the `data` and `messages` columns.

### Key Conventions

- Path alias: `@/*` maps to `./src/*`
- UI components use shadcn/ui (Radix + Tailwind CSS v4) in `src/components/ui/`
- The generation system prompt is in `src/lib/prompts/generation.tsx` — it instructs the LLM to always create `/App.jsx` as the entry point and use `@/` imports
- Dev server requires the `node-compat.cjs` shim loaded via `NODE_OPTIONS='--require ./node-compat.cjs'`
