# Deployment & Custom Domain (`docs/DEPLOYMENT.md`)

## Automatic CI/CD Pipeline

`.github/workflows/ci-deploy.yml` runs automatically on every push to `main`, on Pull Requests, and on manual `workflow_dispatch`:

1. `npm ci`
2. `npm run typecheck`
3. `npm run lint`
4. `npm run test` (Vitest)
5. `npm run build` (Vite production bundle into `dist/`)
6. Playwright headless Chromium smoke tests against `dist/`
7. Official GitHub Actions deployment to GitHub Pages (`actions/upload-pages-artifact` + `actions/deploy-pages`) on `main` pushes and manual dispatch.

## Production URL & Custom Domain (`golden-heroes.logoshub.dev`)

- **Custom domain:** `https://golden-heroes.logoshub.dev/`
- **GitHub Pages default fallback:** `https://ruslanlizogub.github.io/golden-heroes/` (automatically redirects to the custom domain when configured).
- **Asset path safety:** `vite.config.ts` uses relative `base: process.env.VITE_BASE_PATH || './'` so all assets load cleanly both at root (`/`) on `golden-heroes.logoshub.dev` and under a repository subpath (`/golden-heroes/`).
- **Cloudflare DNS configuration:**
  - Record type: `CNAME`
  - Name: `golden-heroes` (full: `golden-heroes.logoshub.dev`)
  - Target: `ruslanlizogub.github.io`
  - Proxy status: **DNS only** (allows GitHub Pages Let's Encrypt HTTPS certificate provisioning and renewal)
  - Repository file: `public/CNAME` containing `golden-heroes.logoshub.dev`.
