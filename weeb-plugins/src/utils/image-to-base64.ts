/**
 * Embeds the exact bytes fetched from a HTTPS image as a data URI. This is the
 * only image pipeline used by production plugins: no decode, resize, re-encode
 * or format conversion happens here.
 */
const ACCEPTED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const
export type AcceptedMimeType = (typeof ACCEPTED_MIME_TYPES)[number]

const JPEG_MAGIC = [0xff, 0xd8, 0xff]
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

function bytesStartWith(bytes: Uint8Array, signature: number[]): boolean {
  return bytes.length >= signature.length && signature.every((byte, index) => bytes[index] === byte)
}

function isWebp(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  )
}

/** Whether the bytes start the way an image of that MIME type does. */
export function matchesMagicBytes(bytes: Uint8Array, mime: AcceptedMimeType): boolean {
  if (mime === "image/jpeg") return bytesStartWith(bytes, JPEG_MAGIC)
  if (mime === "image/png") return bytesStartWith(bytes, PNG_MAGIC)
  return isWebp(bytes)
}

export class InvalidImageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "InvalidImageError"
  }
}

export class ImageTooLargeError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "ImageTooLargeError"
  }
}

export interface DirectImageOptions {
  maxBytes?: number
  allowedMimeTypes?: readonly string[]
  timeout?: number
  /**
   * Called with the URL the request actually landed on, after redirects. Throw
   * to reject the response. Needed when the URL comes from the user (the
   * websites plugin), where a public host could redirect into a private one.
   */
  validateFinalUrl?: (finalUrl: string) => void
}

export interface DirectImageResult {
  dataUri: string
  mime: string
  byteLength: number
}

function encodeBase64(bytes: Uint8Array): string {
  const toBase64 = (bytes as Uint8Array & { toBase64?: () => string }).toBase64
  if (typeof toBase64 === "function") return toBase64.call(bytes)
  // A browser from before 2025 has neither.
  if (typeof Buffer === "undefined") {
    let binary = ""
    for (const byte of bytes) binary += String.fromCharCode(byte)
    return btoa(binary)
  }
  return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("base64")
}

/**
 * Some image servers refuse a request without a User-Agent, and a Worker sends none. A browser
 * sends its own, and with one of ours Safari and Firefox ask the server for permission first,
 * which it refuses: every example avatar came out as "No Image" there (issue #226).
 */
function requestHeaders(): Record<string, string> {
  return typeof document === "undefined" ? { "User-Agent": "WeebProfile/1.0" } : {}
}

export async function urlToDataUriDirect(url: string, options: DirectImageOptions = {}): Promise<DirectImageResult> {
  const { maxBytes, allowedMimeTypes = ACCEPTED_MIME_TYPES, timeout = 15_000, validateFinalUrl } = options
  if (!url.startsWith("https://")) throw new InvalidImageError("Only https:// image URLs are allowed")

  // The timer covers the body too. It used to be cleared as soon as the headers
  // arrived, so a server that sent them and then trickled the bytes held the
  // generation for as long as it kept the connection open.
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeout)
  try {
    let response: Response
    try {
      response = await fetch(url, { signal: controller.signal, headers: requestHeaders() })
    } catch (error) {
      throw new InvalidImageError(isAbort(error) ? "Image request timed out" : "Image request failed")
    }
    if (!response.ok) throw new InvalidImageError(`HTTP ${response.status}`)

    if (validateFinalUrl && response.url && response.url !== url) {
      try {
        validateFinalUrl(response.url)
      } catch (error) {
        throw new InvalidImageError(error instanceof Error ? error.message : "Redirected to a disallowed URL")
      }
    }

    const headerMime = (response.headers.get("content-type") || "").split(";", 1)[0]!.trim().toLowerCase()
    // MAL CDN legitimately returns the non-standard but common image/jpg alias.
    const mime = headerMime === "image/jpg" ? "image/jpeg" : headerMime
    if (!allowedMimeTypes.includes(mime)) throw new InvalidImageError(`Unsupported MIME type: ${mime || "(missing)"}`)
    const contentLength = Number(response.headers.get("content-length"))
    if (maxBytes !== undefined && Number.isFinite(contentLength) && contentLength > maxBytes) {
      throw new ImageTooLargeError(`Image exceeds maxBytes (${contentLength} > ${maxBytes})`)
    }

    let bytes: Uint8Array
    try {
      bytes = await readBody(response, maxBytes)
    } catch (error) {
      if (error instanceof ImageTooLargeError) throw error
      throw new InvalidImageError(isAbort(error) ? "Image request timed out" : "Image body could not be read")
    }
    if (!matchesMagicBytes(bytes, mime as AcceptedMimeType))
      throw new InvalidImageError(`Content-Type ${mime} does not match image bytes`)

    return { dataUri: `data:${mime};base64,${encodeBase64(bytes)}`, mime, byteLength: bytes.byteLength }
  } finally {
    clearTimeout(timeoutId)
  }
}

function isAbort(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError"
}

/**
 * The body, stopping as soon as it passes maxBytes. Without a content-length the old
 * check ran only after arrayBuffer() had already held the whole body in memory.
 */
async function readBody(response: Response, maxBytes: number | undefined): Promise<Uint8Array> {
  const body = response.body as ReadableStream<Uint8Array> | null
  if (!body || typeof body.getReader !== "function") {
    const bytes = new Uint8Array(await response.arrayBuffer())
    if (maxBytes !== undefined && bytes.byteLength > maxBytes)
      throw new ImageTooLargeError(`Image exceeds maxBytes (${bytes.byteLength} > ${maxBytes})`)
    return bytes
  }

  const reader = body.getReader()
  const chunks: Uint8Array[] = []
  let received = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value) continue
      received += value.byteLength
      if (maxBytes !== undefined && received > maxBytes) {
        throw new ImageTooLargeError(`Image exceeds maxBytes (more than ${maxBytes} bytes)`)
      }
      chunks.push(value)
    }
  } finally {
    await reader.cancel().catch(() => undefined)
  }

  const bytes = new Uint8Array(received)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return bytes
}

/**
 * Converte, e registra o motivo quando não dá.
 *
 * Todos os plugins tinham a própria cópia de `try { ... } catch { return null }`,
 * silenciosa. O resultado: uma imagem que falhou fica visualmente idêntica a uma
 * que nunca existiu, e não há o que investigar depois. Foi o que aconteceu com os
 * favoritos do MyAnimeList -- dois personagens sem imagem e nenhum registro do
 * porquê.
 *
 * Devolver `null` continua sendo o comportamento certo: um SVG servido em Gist não
 * carrega URL externa, então cair de volta para a URL original deixaria uma imagem
 * quebrada em vez de nenhuma. O que muda é que agora sobra rastro.
 *
 * A query string sai do log de propósito: URL de CDN é pública, mas algumas
 * carregam token de assinatura, e log não é lugar para isso.
 */
export async function embedImageOrNull(
  url: string | null | undefined,
  options: DirectImageOptions & { context?: string } = {}
): Promise<string | null> {
  if (!url) return null

  const { context, ...direct } = options
  try {
    return (await urlToDataUriDirect(url, direct)).dataUri
  } catch (error) {
    const semQuery = url.split("?")[0]
    const motivo = error instanceof Error ? error.message : String(error)
    console.warn(`[image] falhou${context ? ` em ${context}` : ""}: ${motivo} — ${semQuery}`)
    return null
  }
}
