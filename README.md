# meritNAMA

The public information page: one static file (`index.html`), served by GitHub Pages. It has no address of the members-only site; a join request opens an email to the team.

## Site status

The page shows the members' site status from `status.json`. Because the members' site is private, GitHub cannot check it, so the status is updated from the team's side:

```sh
MN_HEALTH_URL=<health address> node tools/status.mjs   # check the site and write status.json
node tools/status.mjs maintenance "Back by 10 pm"      # or set it by hand
git add status.json && git commit -m "Status" && git push
```

States: `up`, `degraded`, `down`, `maintenance`. The health address is never stored here.
