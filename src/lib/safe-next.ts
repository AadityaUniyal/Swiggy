// Where to go after sign-in. Only same-site paths: "//host" and "/\host" would
// leave the site, so they fall back to the app.
export function safeNext(n: string | null | undefined, fallback = "/app") {
  return n && /^\/(?![/\\])[\w\-./?=&%]*$/.test(n) ? n : fallback;
}
