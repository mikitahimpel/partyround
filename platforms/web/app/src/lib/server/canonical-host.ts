// Hostnames that serve the site only to send visitors to its canonical name. Alchemy attaches
// them to the Worker as plain aliases; the redirect lives here because a zone redirect rule would
// need a deploy token with Rulesets rights.
const REDIRECTED_HOSTS: Readonly<Record<string, string>> = {
  "www.partyround.day": "partyround.day",
};

/** The canonical URL for a request on a redirected hostname, or undefined to serve it. */
export const canonicalUrlOf = (url: URL): URL | undefined => {
  const canonicalHost = REDIRECTED_HOSTS[url.hostname];
  if (canonicalHost === undefined) return undefined;
  const canonical = new URL(url);
  canonical.protocol = "https:";
  canonical.hostname = canonicalHost;
  canonical.port = "";
  return canonical;
};
