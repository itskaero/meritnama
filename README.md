# meritNAMA

The public information page: one static file (`index.html`), served by GitHub Pages. A join request opens an email to the team.

## Where meritNAMA is (status)

The page shows two things, in the header pill and a small dialog:

- **Public, meritnama.online**: checked live from each visitor's browser (`https://meritnama.online/api/health`). It shows "Open" only when that answers. The app must allow this page to read it: set `PUBLIC_SITE_ORIGIN=https://itskaero.github.io` in the app's settings when it goes public.
- **Private, over Tailscale**: the browser can't see inside, so the page shows the team's last check from `status.json` (fresh if under 30 minutes old), or just "Members only".

To update the private check:

```sh
MN_HEALTH_URL=<private health address> node tools/status.mjs   # check and write status.json
git add status.json && git commit -m "Status" && git push
```

The private address is never stored here.
