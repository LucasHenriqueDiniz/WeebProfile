/**
 * The Clerk publishable key a build uses, out of the text of wrangler.toml. It is public by design:
 * it ships in the bundle.
 *
 * Production signs in with an instance that only answers on its own domain; previews and local dev
 * keep the test instance, which answers anywhere. The Functions read the same two values.
 */
export function publishableKeyFrom(toml: string, production: boolean): string | undefined {
  const section = production ? "[vars]" : "[env.preview.vars]"
  const lines = toml.split("\n")
  const start = lines.indexOf(section)
  if (start < 0) return undefined
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((line) => line.startsWith("["))
  const text = (end < 0 ? rest : rest.slice(0, end)).join("\n")
  return text.match(/^NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY\s*=\s*"(pk_[^"]+)"/m)?.[1]
}
