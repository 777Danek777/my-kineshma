const loopbackHosts = ["127.0.0.1", "localhost", "[::1]"];

export function appOrigins(origin: URL): string[] {
  // Local aliases are allowed only for a local installation, on the same
  // protocol and port. Public installations keep one exact HTTPS origin.
  if (!loopbackHosts.includes(origin.hostname)) return [origin.origin];
  return loopbackHosts.map((hostname) => {
    const alias = new URL(origin.origin);
    alias.hostname = hostname;
    return alias.origin;
  });
}
