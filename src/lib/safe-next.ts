/** Where to go after signing in. Only paths on this site are followed. */
export function safeNext(value: string | null | undefined): string {
  return value && /^\/(?![/\\])/.test(value) ? value : "/account";
}
