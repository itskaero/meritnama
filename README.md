# meritNAMA

The public information page: one static file (`index.html`), served by GitHub Pages. A join request opens an email to the team.

## Is meritNAMA working?

Each visitor's device asks `https://meritnama.online/api/health` live and the page shows one big answer: **Online** (green), **Slow** (amber) or **Offline** (red). The app allows this page to read the answer through its `PUBLIC_SITE_ORIGIN=https://itskaero.github.io` setting.
