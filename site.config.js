/*
 * Public-site configuration. The ONLY place the application entry point is set.
 *
 * appUrl        Where "Sign in" / "Open MeritNama" send people. Today this is the
 *               legacy in-repo app (app.html). When the private meritNAMA-app is
 *               deployed, set it to that origin, e.g. "https://app.example.org/".
 * appHealthUrl  Optional. Public, unauthenticated health endpoint of the private
 *               app (GET, returns {"status":"ok"}). When set and unreachable, the
 *               landing page shows an availability notice instead of an error.
 *               Leave empty while appUrl points at the static legacy app.
 * legacySessionRedirect
 *               Keep the old behaviour of sending a signed-in legacy user
 *               (localStorage session) straight to appUrl. Turn off once the
 *               private app owns authentication.
 * homepageContentUrl
 *               Read-only Firestore REST document with admin-edited hero subhead and
 *               snapshot figures (edited in admin.html → Homepage). Empty disables.
 *
 * statusUrl    The new site's public status (GET, JSON), read by the status band every 30 s.
 *               It answers this page only when the server's PUBLIC_SITE_ORIGIN is this site.
 * statusHistoryUrl
 *               status.json on the status-data branch, written every 10 minutes by
 *               .github/workflows/status.yml: 90 days of checks and the incidents.
 *
 * film         Optional campaign film shown instead of the showcase: { src, src720, poster, label }.
 *               Remove it (or set null) to bring the showcase film back.
 *
 * buildProgress 0–100. How much of the rebuild is done; drives the beam,
 *               the status card and the ring on index.html.
 * newSiteUrl    The new site's address, used by the "meritnama.online" links.
 * buildLog      Optional list of {what, why, status: "done"|"doing"|"next"}
 *               to replace the build items shown on index.html.
 *
 * Never put secrets, API keys or internal hostnames in this file — it is public.
 */
window.MERITNAMA_CONFIG = {
  appUrl: "app.html",
  appHealthUrl: "",
  legacySessionRedirect: true,
  homepageContentUrl:
    "https://firestore.googleapis.com/v1/projects/mortality-review/databases/(default)/documents/notifications/homepage_content",
  contactEmail: "itskaero@gmail.com",
  buildProgress: 65,
  newSiteUrl: "https://meritnama.online/",
  statusUrl: "https://meritnama.online/api/status",
  statusHistoryUrl: "https://raw.githubusercontent.com/itskaero/meritnama/status-data/status.json",
  // Induction 22 campaign (free trial 30 Nov 8 am – 1 Dec 2 pm). Delete this block to restore the showcase.
  film: {
    src: "assets/video/induction22-1080.mp4",
    src720: "assets/video/induction22-720.mp4",
    poster: "assets/video/induction22-poster.jpg",
    label: "meritNAMA for induction 22, a 37 second film: the candidates list, the degree marks meritNAMA fills in, the house job marks it corrects, the estimated list both ways, and the free trial."
  }
};
