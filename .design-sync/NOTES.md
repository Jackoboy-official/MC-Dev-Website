# design-sync notes — mcdev-store

Repo-specific gotchas so a future re-sync doesn't rediscover them.

## Shape & scope
- **mcdev-store is a Next.js app, not a packaged component library** — no `dist/`, no Storybook, no library exports. Runs as the **package shape in synth-entry mode** (`[NO_DIST]` is expected, not an error — it synthesizes an entry from `components/ui`).
- Scope is deliberately **`components/ui/*` only** (the token-driven primitives). `cfg.srcDir = "components/ui"` restricts synth-entry discovery to those files. Broadening scope to `app/**` or storefront/marketplace components is NOT safe — they depend on Firebase, the auth context, and server-component data that can't render in Claude Design's sandbox.
- 7 components discovered from 6 files (Badge.tsx exports both `Badge` and `TierBadge`).

## Build setup (required each run)
- **Package self-resolution**: npm won't self-install `mcdev-store` into its own `node_modules`, so the converter can't find `node_modules/mcdev-store/package.json`. Fix = a directory **junction** `node_modules/mcdev-store` → repo root. Recreate on a fresh clone:
  `New-Item -ItemType Junction -Path node_modules\mcdev-store -Target .` (PowerShell). It's gitignored via the `node_modules` rule.
- **next/link & next/image**: Button and SectionHeading import `next/link`; they're aliased to tiny shims (`.design-sync/shims/next-*.tsx`) via `cfg.tsconfig = .design-sync/tsconfig.ds.json` (extends the repo tsconfig, adds those two path aliases, baseUrl = repo root). Without this the bundle pulls Next runtime and previews break.
- **Tailwind v4 CSS**: utilities are generated on demand, so there's no static stylesheet to point `cssEntry` at. Regenerate before building:
  `npx @tailwindcss/cli@4 -i app/globals.css -o .design-sync/build/compiled.css`
  then rebuild the self-contained `cfg.cssEntry` file `.design-sync/build/ds.css` = remote Google-fonts `@import` + `--font-bricolage/hanken/space-mono` var mapping + the **inlined** contents of compiled.css (do NOT `@import "./compiled.css"` — the converter appends cssEntry into `_ds_bundle.css` but does not copy local `@import` targets, so the utilities would go missing). Rebuild helper is captured in git history of this file's sibling scripts.
- **Fonts** (`--font-bricolage` etc.) are normally injected by `next/font` at runtime, so the bundle has no `@font-face`. We load Bricolage Grotesque / Hanken Grotesk / Space Mono from Google Fonts via the remote `@import` at the top of `ds.css` and map the vars. Shows as `[FONT_REMOTE]` in validate (informational, non-blocking).

## Render check
- No Playwright/Chromium installed, but the machine has **Chrome**. Install Playwright without a browser (`PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i -D playwright` in `.ds-sync/`) and point validate/capture at system Chrome:
  `DS_CHROMIUM_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe" node .ds-sync/package-validate.mjs ./ds-bundle`

## Previews
- Every `components/ui` component uses `text-ink` (light) for the dark `#101010` bg, so each authored preview (`.design-sync/previews/*.tsx`) wraps its content in a dark `#101010` frame — otherwise light text is invisible on the card's default light background.
- EmptyState takes a lucide `icon` prop; its preview passes a small inline SVG (size/strokeWidth API) to avoid a lucide dependency in the preview.

## Known render warns
- `[RENDER_BLANK]` on Badge/Button fires only on the *floor card* (default-prop render is tiny). Resolved by the authored previews — not a standing warn.
- `[FONT_REMOTE]` for the three brand families is expected (fonts served remotely by design).

## Re-sync risks
- **Tailwind CSS is a manual pre-step** — if `components/ui` gains new utility classes, `compiled.css`/`ds.css` must be regenerated or the new classes render unstyled. There is no automatic Tailwind compile in the converter.
- **`.d.ts` contracts are hand-written** in `cfg.dtsPropsFor` (synth-entry can't extract the inline destructured prop types). If a component's props change in source, update `dtsPropsFor` to match — it won't auto-update.
- The junction and the Google-fonts remote dependency are environmental; a fresh clone / offline run needs both re-established.
