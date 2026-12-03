# Deployment — public website

The public site is static and has no build step. Any static host works; production
uses GitHub Pages.

## GitHub Pages

Workflow: `.github/workflows/render-firebase-config.yml` (runs on push to `main`).

1. Renders `firebase-config.js` and `firebase-messaging-sw.js` from repository secrets
   (needed by the public resource pages that talk to Firebase).
2. Runs `build_candidate_auth_index.py` for the public access-request flow.
3. Copies **only the new public site** to `_site/`: the landing, policy pages,
   public resource pages, their scripts, the four published data files they need,
   and `assets/`. The legacy app (`app.html`, `simulation.html`, `candidate.html`,
   `admin.html`, `js/sim-*`, Firebase functions and the candidate datasets) is
   deliberately not copied, so it is not reachable on the live site.
4. Strips CNIC/phone fields from the published data and fails if any remain.
5. Deploys `_site/` to Pages.

To add a new public page, add it to the copy list in that workflow.

### Base paths

The site is served from `https://itskaero.github.io/meritnama/`. Every asset and
link on the public pages is **relative** (`assets/…`, `privacy.html`, `./`), so the
same files work at a sub-path, at a custom domain root, or opened from disk. Do not
introduce root-absolute paths (`/assets/…`).

## Pointing at the private app

Edit `site.config.js`:

```js
appUrl: "https://app.example.org/",
appHealthUrl: "https://app.example.org/api/health",
legacySessionRedirect: false,
```

In the app's `.env`, set `PUBLIC_SITE_ORIGIN=https://itskaero.github.io` so the
health probe is allowed cross-origin. If the app is only reachable over a VPN, leave
`appHealthUrl` empty — the probe would fail for every public visitor.

## Local preview

```bash
python3 -m http.server 8000
# open http://localhost:8000/index.html?home
```

`?home` skips the legacy "already signed in" redirect.

The private application's deployment (Docker Compose on a NAS) is documented in the
private repository: `meritNAMA-app/docs/DEPLOYMENT.md`.
