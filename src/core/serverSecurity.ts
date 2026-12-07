export function isTrustedLocalWebSocketOrigin(
  origin: string,
  host: string | undefined,
  port: number
): boolean {
  if (!host || ![`localhost:${port}`, `127.0.0.1:${port}`].includes(host)) {
    return false;
  }

  return origin === `http://${host}`;
}
