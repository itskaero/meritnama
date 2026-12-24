# meritNAMA

The public information page: one static file (`index.html`), served by GitHub Pages. A join request goes to a small Cloudflare letterbox, which the members' site collects from every minute; if it can't be reached, the page offers an email instead.

## Is meritNAMA working?

There are two ways in, and the page shows each one on its own, as **Online**, **Slow** or **Offline**:

- **Private (Tailscale)**: members only. Outsiders can't reach it, so the page shows the latest check made from inside the members' network.
- **Public (meritnama.online)**: each visitor's device asks `https://meritnama.online/api/health` live. The app allows this through its `PUBLIC_SITE_ORIGIN=https://itskaero.github.io` setting.

### Status log

`.github/workflows/status-log.yml` runs every 15 minutes. It checks both ways in and stores 90 days of daily counts plus recent changes in `log.json` on the `status-log` branch, as one commit that is replaced each time. The page draws the bars and the list from it.

The private check joins Tailscale for a moment and needs three repository secrets. Without them it is skipped and the page says "Not checked":

- `TS_OAUTH_CLIENT_ID` and `TS_OAUTH_SECRET`: a Tailscale OAuth client that may create devices tagged `tag:ci`.
- `PRIVATE_HEALTH_URL`: the health address over Tailscale, e.g. `http://<tailscale address>:3010/api/health`. Kept secret, never written to the log.

GitHub pauses scheduled jobs after 60 days with no activity in the repository. If that happens, re-enable the job under Actions.
