import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import type { D1Database } from "@cloudflare/workers-types"
import { PluginManager } from "@weeb/weeb-plugins/plugins"
import { animationTimeline } from "@weeb/weeb-plugins/templates"
import worker, { type Env } from "./worker"
import { PLUGIN_ERROR_HEIGHT } from "./components/PluginError"

/**
 * O `POST /` é o serviço inteiro: tudo o que o dashboard consome passa por aqui.
 * Os testes o invocam direto -- o handler é `fetch(request, env)` e `D1Database` é
 * interface, então workerd só acrescentaria validar o texto de um SELECT.
 */

function db(rows: Array<{ plugin: string; key: string; value: string }> | Error = []): D1Database {
  return {
    prepare: () => ({
      bind: () => ({
        all: async () => {
          if (rows instanceof Error) throw rows
          return { results: rows }
        },
      }),
    }),
  } as unknown as D1Database
}

function env(overrides: Partial<Env> = {}): Env {
  return { DB: db(), SECRETS_ENCRYPTION_KEY: "k", ...overrides } as Env
}

async function post(body: unknown, e: Env = env()) {
  const request = new Request("https://gen/", { method: "POST", body: JSON.stringify(body) })
  const response = await worker.fetch(request, e)
  // O corpo só pode ser lido uma vez; devolvemos as duas formas para o teste
  // poder tanto inspecionar campos quanto varrer o texto inteiro atrás de segredo.
  const text = await response.text()
  return { response, text, body: JSON.parse(text) as any }
}

/** Chaves AES-256 de teste e a cifra no formato que o dashboard grava: "v1." + iv + "." + ct. */
const TEST_KEY = btoa(String.fromCharCode(...new Uint8Array(32).map((_, i) => i)))
const OTHER_KEY = btoa(String.fromCharCode(...new Uint8Array(32).map((_, i) => 255 - i)))
async function encryptForTest(plaintext: string, keyB64 = TEST_KEY): Promise<string> {
  const raw = Uint8Array.from(atob(keyB64), (c) => c.charCodeAt(0))
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(plaintext))
  )
  const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
  return `v1.${b64(iv)}.${b64(ct)}`
}

/** Config mínima que gera de verdade, sem rede: dev usa os dados mock do plugin. */
const validRequest = (extra: Record<string, unknown> = {}) => ({
  style: "default",
  size: "half",
  dev: true,
  plugins: { devto: { enabled: true, sections: ["profile"], username: "someone" } },
  ...extra,
})

/** Os spies do console, para os testes lerem as linhas que o log estruturado escreveu. */
const consoleSpies = {} as Record<"log" | "warn" | "error", ReturnType<typeof vi.spyOn>>

beforeEach(() => {
  // Silencia o log estruturado e os console.log herdados da validação/render.
  consoleSpies.log = vi.spyOn(console, "log").mockImplementation(() => {})
  consoleSpies.warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  consoleSpies.error = vi.spyOn(console, "error").mockImplementation(() => {})
  // dev: true still embeds the mock's images, and those are real CDN URLs (Steam,
  // dev.to, GitHub): 12 of these tests made 57 requests, and one timed out in CI on
  // a slow Steam CDN. No test here asserts on image bytes; a failed embed is null.
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("no network in worker tests"))
})

afterEach(() => vi.restoreAllMocks())

describe("POST / — geração", () => {
  it("gera um SVG e devolve as dimensões junto", async () => {
    const { response, body } = await post(validRequest())

    expect(response.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.svg.startsWith("<svg")).toBe(true)
    expect(body.height).toBeGreaterThan(0)
  })

  // The caller sizes the embed with the width/height in the JSON. If the SVG's own
  // attributes say otherwise, the card comes out cropped or padded.
  it("faz o SVG declarar as mesmas dimensões que o JSON informa", async () => {
    const { body } = await post(validRequest())

    expect(body.svg).toContain(`width="${body.width}"`)
    expect(body.svg).toContain(`height="${body.height}"`)
  })

  it("usa 415px em half e 830px em full", async () => {
    expect((await post(validRequest())).body.width).toBe(415)
    expect((await post(validRequest({ size: "full" }))).body.width).toBe(830)
  })

  // Sempre presentes, não atrás de `debug`: cron e regenerate manual decidem com
  // base nisso se publicam o SVG ou preservam o anterior.
  it("informa degradação de plugin mesmo sem debug pedido", async () => {
    const { body } = await post(validRequest())

    expect(body).toHaveProperty("pluginErrors")
    expect(body.hasErrors).toBe(false)
  })

  it("renderiza vários plugins na ordem pedida", async () => {
    const { body } = await post(
      validRequest({
        plugins: {
          devto: { enabled: true, sections: ["profile"], username: "a" },
          codewars: { enabled: true, sections: ["profile"], username: "b" },
        },
        pluginsOrder: ["codewars", "devto"],
      })
    )

    // Só o corpo: o bloco <style> no topo cita todo plugin registrado, em ordem
    // própria, então procurar o nome no SVG inteiro acharia o CSS, não a render.
    const rendered = body.svg.slice(body.svg.indexOf("</style>"))
    expect(body.success).toBe(true)
    expect(rendered.indexOf('id="codewars-plugin"')).toBeGreaterThan(-1)
    expect(rendered.indexOf('id="codewars-plugin"')).toBeLessThan(rendered.indexOf('id="devto-plugin"'))
  })
})

describe("POST / — rejeição de entrada", () => {
  it("rejeita corpo que não é JSON", async () => {
    const request = new Request("https://gen/", { method: "POST", body: "isto não é json" })
    const response = await worker.fetch(request, env())

    expect(response.status).toBe(400)
    expect(((await response.json()) as any).error).toMatch(/Invalid JSON/)
  })

  it("exige style e size", async () => {
    expect((await post({ plugins: {} })).response.status).toBe(400)
    expect((await post({ style: "default", plugins: {} })).response.status).toBe(400)
  })

  it("recusa gerar um SVG sem nenhum plugin ligado", async () => {
    const { response, body } = await post(validRequest({ plugins: {} }))

    expect(response.status).toBe(400)
    expect(body.error).toMatch(/at least one plugin/i)
  })

  it("recusa plugin ligado sem nenhuma seção", async () => {
    const { response } = await post(validRequest({ plugins: { devto: { enabled: true, sections: [] } } }))

    expect(response.status).toBe(400)
  })

  // Sem isto o plugin falharia lá adiante com erro de API de terceiro, e o usuário
  // não teria como saber que o que faltava era a configuração dele.
  it("nomeia o que falta em vez de deixar o plugin falhar depois", async () => {
    const { response, body } = await post(
      validRequest({ plugins: { github: { enabled: true, sections: ["profile"] } } })
    )

    expect(response.status).toBe(400)
    expect(body.code).toBe("MISSING_REQUIRED_SECRETS")
    expect(body.missing[0].pluginName).toBe("github")
    expect(body.missing[0].missingSecrets.map((s: any) => s.key)).toEqual(["pat"])
    expect(body.missing[0].missingFields.map((f: any) => f.field)).toEqual(["username"])
  })
})

describe("POST / — segredos", () => {
  const SEGREDO = "ghp_valor_que_nunca_pode_sair_daqui"

  // AGENTS.md: essentialConfig/plugin_secrets nunca podem ser serializados numa
  // resposta HTTP. `debug` e `mock` são as duas portas que devolvem a config.
  it("não devolve o valor do segredo nem com debug ligado", async () => {
    const { text } = await post(
      validRequest({
        debug: true,
        essentialConfigs: { github: { pat: SEGREDO } },
        plugins: { github: { enabled: true, sections: ["profile"], username: "someone" } },
      })
    )

    expect(text).not.toContain(SEGREDO)
  })

  it("não devolve o valor do segredo nem com mock ligado", async () => {
    const { text } = await post(
      validRequest({
        mock: true,
        essentialConfigs: { steam: { steamid: SEGREDO } },
        plugins: { steam: { enabled: true, sections: ["profile"] } },
      })
    )

    expect(text).not.toContain(SEGREDO)
  })

  it("busca os segredos do usuário no D1 quando vem userId", async () => {
    const spy = vi.fn(async () => ({ results: [] }))
    const fakeDb = { prepare: () => ({ bind: () => ({ all: spy }) }) } as unknown as D1Database

    await post(validRequest({ userId: "user_1" }), env({ DB: fakeDb }))

    expect(spy).toHaveBeenCalled()
  })

  // D1 fora do ar não é "usuário sem segredos". Sem esta distinção o gerador
  // acusaria segredo faltando que nunca chegou a ser consultado.
  it("responde 503 D1_UNREACHABLE quando o banco falha", async () => {
    const { response, body } = await post(
      validRequest({ userId: "user_1" }),
      env({ DB: db(new Error("D1_ERROR: connection lost")) })
    )

    expect(response.status).toBe(503)
    expect(body.code).toBe("D1_UNREACHABLE")
  })

  it("responde 503 em vez de ler plugin_secrets sem chave de decifragem", async () => {
    const { response, body } = await post(
      validRequest({ userId: "user_1" }),
      env({ SECRETS_ENCRYPTION_KEY: undefined as never })
    )

    expect(response.status).toBe(503)
    // Era D1_UNREACHABLE: apontava para o banco quando o que falta é a chave.
    expect(body.code).toBe("SECRETS_UNREADABLE")
  })

  // Uma linha que não decifra, de um plugin que nem está no card, derrubava a geração
  // inteira com 503 -- todos os cards do usuário paravam.
  it("gera normalmente quando só um segredo, de outro plugin, não decifra", async () => {
    const { response, body } = await post(
      validRequest({ userId: "user_1" }),
      env({
        DB: db([
          { plugin: "steam", key: "apikey", value: "v1.corrompido.xx" },
          { plugin: "lastfm", key: "apikey", value: await encryptForTest("ok") },
        ]),
        SECRETS_ENCRYPTION_KEY: TEST_KEY,
      })
    )

    expect(response.status).toBe(200)
    expect(body.success).toBe(true)
    const warned = consoleSpies.warn.mock.calls
      .map(([line]) => String(line))
      .filter((line) => line.startsWith("{"))
      .map((line) => JSON.parse(line))
    expect(warned).toContainEqual(
      expect.objectContaining({ event: "secrets.undecryptable", plugin: "steam", name: "apikey" })
    )
    expect(JSON.stringify(warned)).not.toContain("corrompido")
  })

  it("responde SECRETS_UNREADABLE quando nenhum segredo decifra (chave errada)", async () => {
    const { response, body } = await post(
      validRequest({ userId: "user_1" }),
      env({
        DB: db([{ plugin: "steam", key: "apikey", value: await encryptForTest("ok") }]),
        SECRETS_ENCRYPTION_KEY: OTHER_KEY,
      })
    )

    expect(response.status).toBe(503)
    expect(body.code).toBe("SECRETS_UNREADABLE")
  })

  it("não devolve detalhe do erro do D1 contendo o userId", async () => {
    const { text } = await post(
      validRequest({ userId: "user_clerk_abc123" }),
      env({ DB: db(new Error("D1_ERROR: connection lost")) })
    )

    expect(text).not.toContain("user_clerk_abc123")
  })

  // Credencial da aplicação, não do usuário: vale mesmo sem userId, e é isso que
  // permite ao plugin Steam funcionar sem pedir chave a ninguém.
  it("injeta a STEAM_API_KEY da aplicação sem exigir userId", async () => {
    const { response } = await post(
      validRequest({
        plugins: { steam: { enabled: true, sections: ["profile"] } },
        essentialConfigs: { steam: { steamid: "76561198000000000" } },
      }),
      env({ STEAM_API_KEY: "chave_da_aplicacao" })
    )

    // Sem a injeção o Steam cairia na validação de segredo obrigatório.
    expect(response.status).toBe(200)
  })
})

describe("POST / — preview público", () => {
  const TOKEN = "github_pat_preview_que_nunca_pode_sair_daqui"
  const github = { github: { enabled: true, sections: ["profile"], username: "someone" } }

  /** The Authorization headers the plugins sent, read from the fetch spy. */
  function authorizationsSent(): string[] {
    const spy = globalThis.fetch as unknown as ReturnType<typeof vi.fn>
    return spy.mock.calls.map(([input, init]) => {
      const headers = new Headers((init as RequestInit | undefined)?.headers ?? (input as Request).headers)
      return headers.get("authorization") ?? ""
    })
  }

  it("não lê segredo de usuário no D1 mesmo com userId no corpo", async () => {
    const spy = vi.fn(async () => ({ results: [] }))
    const fakeDb = { prepare: () => ({ bind: () => ({ all: spy }) }) } as unknown as D1Database

    await post(validRequest({ preview: true, userId: "user_1" }), env({ DB: fakeDb }))

    expect(spy).not.toHaveBeenCalled()
  })

  it("ignora essentialConfigs vindos no corpo", async () => {
    const { response, body } = await post(
      validRequest({ preview: true, plugins: github, essentialConfigs: { github: { pat: "ghp_do_corpo" } } })
    )

    expect(response.status).toBe(400)
    expect(body.code).toBe("MISSING_REQUIRED_SECRETS")
  })

  it("usa o GITHUB_PREVIEW_TOKEN no GitHub e não o devolve", async () => {
    const { response, text } = await post(
      validRequest({ preview: true, debug: true, plugins: github }),
      env({ GITHUB_PREVIEW_TOKEN: TOKEN })
    )

    expect(response.status).toBe(200)
    expect(authorizationsSent().some((value) => value.includes(TOKEN))).toBe(true)
    expect(text).not.toContain(TOKEN)
  })

  it("nunca empresta o token de preview a uma geração normal", async () => {
    const { response, body } = await post(validRequest({ plugins: github }), env({ GITHUB_PREVIEW_TOKEN: TOKEN }))

    expect(response.status).toBe(400)
    expect(body.code).toBe("MISSING_REQUIRED_SECRETS")
    expect(authorizationsSent().some((value) => value.includes(TOKEN))).toBe(false)
  })

  it("leva o SteamID64 da config pública para o plugin Steam", async () => {
    const { response } = await post(
      validRequest({
        preview: true,
        plugins: { steam: { enabled: true, sections: ["statistics"], steamId: "76561197960287930" } },
      }),
      env({ STEAM_API_KEY: "chave_da_aplicacao" })
    )

    expect(response.status).toBe(200)
  })

  it("não aceita outra coisa como SteamID64", async () => {
    const { response, body } = await post(
      validRequest({
        preview: true,
        plugins: { steam: { enabled: true, sections: ["statistics"], steamId: "not-an-id" } },
      }),
      env({ STEAM_API_KEY: "chave_da_aplicacao" })
    )

    expect(response.status).toBe(400)
    expect(body.code).toBe("MISSING_REQUIRED_SECRETS")
  })

  it("não devolve debug nem usa dados mock", async () => {
    const { body } = await post(validRequest({ preview: true, dev: true, mock: true, debug: true }))

    expect(body.debug).toBeUndefined()
    // dev forçado a false: o Dev.to foi chamado de verdade (e o fetch falso recusou).
    const spy = globalThis.fetch as unknown as ReturnType<typeof vi.fn>
    expect(spy.mock.calls.some(([input]) => String((input as Request).url ?? input).includes("dev.to/api"))).toBe(true)
  })
})

describe("POST / — saneamento de entrada", () => {
  it("remove markup do terminalHeaderText e limita o tamanho", async () => {
    const { body } = await post(
      validRequest({
        style: "terminal",
        terminalHeaderText: "<script>alerta</script>" + "a".repeat(100),
      })
    )

    expect(body.svg).not.toContain("<script>")
  })

  it("não deixa o customCss abrir elemento no SVG, que o navegador lê como XML", async () => {
    const customCss = `a::before{content:"<3 & more"} <script>alert(document.domain)</script>`
    const { body } = await post(validRequest({ customCss }))

    expect(body.svg).not.toMatch(/<script/i)
    // Escapado, não removido: o parser XML devolve ao navegador o mesmo CSS escrito.
    expect(body.svg).toContain(`a::before{content:"&lt;3 &amp; more"} &lt;script>`)
  })

  it("aceita fontFamily longa sem quebrar a geração", async () => {
    const { response } = await post(validRequest({ fontFamily: "x".repeat(200) }))

    expect(response.status).toBe(200)
  })
})

/** Characters outside XML 1.0's `Char`, or a reference to one: any of them and the SVG does not open. */
function forbiddenInXml(svg: string): string[] {
  const allowed = (cp: number) =>
    [0x9, 0xa, 0xd].includes(cp) ||
    (cp >= 0x20 && cp <= 0xd7ff) ||
    (cp >= 0xe000 && cp <= 0xfffd) ||
    (cp >= 0x10000 && cp <= 0x10ffff)
  const references = [...svg.matchAll(/&#(x?)([0-9a-f]+);/gi)].map((m) => parseInt(m[2]!, m[1] ? 16 : 10))
  return [...Array.from(svg, (char) => char.codePointAt(0)!), ...references]
    .filter((cp) => !allowed(cp))
    .map((cp) => cp.toString(16))
}

describe("POST / — caracteres que o XML proíbe", () => {
  // Pasted from a PDF, or cut in the middle of an emoji: control characters, half a
  // surrogate pair and the two noncharacters. The browser refused the whole card.
  const DIRTY = "Lucas\u0002 \u0000d\u001Fe\uFFFEv\uFFFF \uD83D fim"
  const CLEAN = "Lucas dev  fim"
  const about = { about: { enabled: true, sections: ["neofetch"], neofetch_title: DIRTY } }

  it.each(["default", "terminal"])("tira os caracteres do card %s e mantém o texto", async (style) => {
    const { body } = await post(validRequest({ style, plugins: about }))

    expect(forbiddenInXml(body.svg)).toEqual([])
    expect(body.svg).toContain(CLEAN)
  })

  it("tira também do customCss e da mensagem de um plugin que falhou", async () => {
    vi.spyOn(PluginManager.getInstance().get("devto")!, "fetchData").mockRejectedValue(new Error(DIRTY))
    const { body } = await post(validRequest({ customCss: `a::before{content:"${DIRTY}"}` }))

    expect(forbiddenInXml(body.svg)).toEqual([])
    expect(body.svg.split(CLEAN)).toHaveLength(3)
  })

  it("tira das peças por site e da prévia pública", async () => {
    vi.spyOn(PluginManager.getInstance().get("websites")!, "fetchData").mockResolvedValue({
      websites: [
        {
          url: "https://site.example/",
          domain: "site.example",
          title: DIRTY,
          description: DIRTY,
          thumbnail: null,
          favicon: null,
        },
      ],
    } as never)
    const websites = { websites: { enabled: true, sections: ["websites"] } }

    const card = await post(validRequest({ plugins: websites, tiles: true }))
    expect(card.body.tiles).toHaveLength(1)
    for (const { svg } of [card.body, ...card.body.tiles]) {
      expect(svg).toContain(CLEAN)
      expect(forbiddenInXml(svg)).toEqual([])
    }

    const preview = await post(validRequest({ dev: false, preview: true, plugins: websites }))
    expect(preview.body.svg).toContain(CLEAN)
    expect(forbiddenInXml(preview.body.svg)).toEqual([])
  })

  it("não mexe em emoji nem no texto de uma entidade", async () => {
    const title = "👨‍👩‍👧 é 日本 𝒲 &#x2; &amp;"
    const { body } = await post(validRequest({ plugins: { about: { ...about.about, neofetch_title: title } } }))

    expect(body.svg).toContain("👨‍👩‍👧 é 日本 𝒲 &amp;#x2; &amp;amp;")
  })
})

describe("rotas", () => {
  it("responde GET /test para checagem de vida", async () => {
    const response = await worker.fetch(new Request("https://gen/test"), env())

    expect(response.status).toBe(200)
    expect(await response.text()).toMatch(/running/i)
  })

  it("rejeita GET na raiz", async () => {
    const response = await worker.fetch(new Request("https://gen/"), env())

    expect(response.status).toBe(405)
  })

  it("responde ao preflight CORS", async () => {
    const response = await worker.fetch(new Request("https://gen/", { method: "OPTIONS" }), env())

    expect(response.status).toBe(200)
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*")
  })
})

describe("scheduled() — cron", () => {
  /** ctx.waitUntil devolve a promessa para o teste poder esperar o trabalho real. */
  function ctx() {
    const pending: Promise<unknown>[] = []
    return { ctx: { waitUntil: (p: Promise<unknown>) => pending.push(p) } as never, pending }
  }

  async function run(e: Env) {
    const { ctx: c, pending } = ctx()
    await worker.scheduled({} as never, e, c)
    await Promise.all(pending)
  }

  /**
   * Uma Response nova por chamada. Reaproveitar o mesmo objeto faz a segunda
   * leitura lançar "Body has already been read", o que aqui seria indistinguível
   * do dashboard fora do ar -- o loop encerraria cedo e o teste mentiria.
   */
  const respondingWith = (processed: number) =>
    vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(JSON.stringify({ processed })) as never)

  /** O cron exige as duas configs; os testes de loop abaixo só variam a resposta. */
  const cronEnv = (extra: Partial<Env> = {}) => env({ CRON_SECRET: "s", DASHBOARD_URL: "https://dash", ...extra })

  it("não chama o dashboard sem CRON_SECRET configurado", async () => {
    const spy = vi.spyOn(globalThis, "fetch")

    await run(env({ DASHBOARD_URL: "https://dash" }))

    expect(spy).not.toHaveBeenCalled()
  })

  // Sem default embutido: um domínio hardcoded sobreviveria a uma troca de domínio e
  // faria o cron seguir apontando para o endereço antigo, sem nada no log.
  it("não adivinha o dashboard quando DASHBOARD_URL não está configurada", async () => {
    const spy = vi.spyOn(globalThis, "fetch")

    await run(env({ CRON_SECRET: "s" }))

    expect(spy).not.toHaveBeenCalled()
  })

  it("autentica a chamada ao dashboard com o CRON_SECRET", async () => {
    const spy = respondingWith(0)

    await run(env({ CRON_SECRET: "segredo", DASHBOARD_URL: "https://dash" }))

    const init = spy.mock.calls[0]![1] as RequestInit
    expect(String(spy.mock.calls[0]![0])).toBe("https://dash/api/cron/generate-svgs")
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer segredo")
  })

  // O endpoint gera no máximo 50 por chamada. Um lote cheio significa que pode
  // haver mais na fila, então o cron insiste; um lote parcial encerra.
  it("insiste enquanto vier lote cheio e para no primeiro parcial", async () => {
    let call = 0
    const spy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response(JSON.stringify({ processed: ++call < 3 ? 50 : 7 })) as never)

    await run(cronEnv())

    expect(spy).toHaveBeenCalledTimes(3)
  })

  it("para depois de 20 lotes cheios em vez de girar sem fim", async () => {
    const spy = respondingWith(50)

    await run(cronEnv())

    expect(spy).toHaveBeenCalledTimes(20)
  })

  it("desiste no primeiro erro de rede em vez de repetir 20 vezes", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"))

    await run(cronEnv())

    expect(spy).toHaveBeenCalledTimes(1)
  })

  /** As linhas JSON que o log estruturado escreveu no console[level]. */
  const lines = (level: "log" | "warn" | "error") =>
    consoleSpies[level].mock.calls.map(([line]) => JSON.parse(String(line)) as Record<string, unknown>)

  // Antes, um 401 ou 500 virava "processed: 0" num log de info, e o cron parecia
  // ocioso enquanto falhava toda noite.
  it.each([401, 500])("registra erro com o status quando o dashboard responde %i, e para", async (status) => {
    const spy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => Response.json({ error: "Internal server error" }, { status }) as never)

    await run(cronEnv())

    expect(spy).toHaveBeenCalledTimes(1)
    expect(lines("error")).toContainEqual(
      expect.objectContaining({ event: "cron.batch_rejected", status, reason: "Internal server error" })
    )
    expect(lines("log").find((l) => l.event === "cron.batch")).toBeUndefined()
  })

  it("registra cada SVG que falhou no lote, que o svgs.last_error não guarda como histórico", async () => {
    const errors = ["svg-1: Steam API request failed: HTTP 403", "svg-2: Codewars API request failed: HTTP 429"]
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () => Response.json({ processed: 3, results: { success: 1, failed: 2, errors } }) as never
    )

    await run(cronEnv())

    const failed = lines("warn").filter((l) => l.event === "cron.svg_failed")
    expect(failed.map((l) => l.reason)).toEqual(errors)
    expect(lines("log")).toContainEqual(
      expect.objectContaining({ event: "cron.complete", totalProcessed: 3, totalFailed: 2 })
    )
  })
})

describe("POST / — requests concorrentes no mesmo isolate", () => {
  // O PluginManager é um singleton por isolate, e o Worker atende vários requests ao
  // mesmo tempo. O renderer guardava os plugins ativos nele e relia depois do await
  // do fetchData: se outro request chegasse nesse meio-tempo, o primeiro renderizava
  // com a lista do segundo. O plugin sumia do card sem erro (hasErrors=false), e a
  // altura, calculada com a config do próprio request, deixava o espaço em branco.
  it("gera em cada request o mesmo SVG que ele geraria sozinho", async () => {
    const devto = validRequest()
    const codewars = validRequest({
      plugins: { codewars: { enabled: true, sections: ["rank_honor"], username: "someone" } },
    })
    const devtoAlone = (await post(devto)).body.svg
    const codewarsAlone = (await post(codewars)).body.svg
    // Two failed generations would also compare equal (undefined === undefined).
    expect(devtoAlone).toMatch(/^<svg/)
    expect(codewarsAlone).toMatch(/^<svg/)

    // Segura o fetchData do devto até o request do codewars terminar inteiro.
    const plugin = PluginManager.getInstance().get("devto")!
    const fetchData = plugin.fetchData
    let release!: () => void
    const gate = new Promise<void>((resolve) => (release = resolve))
    vi.spyOn(plugin, "fetchData").mockImplementation(async (...args) => {
      await gate
      return fetchData(...args)
    })

    const first = post(devto)
    const second = await post(codewars)
    release()

    expect((await first).body.svg).toBe(devtoAlone)
    expect(second.body.svg).toBe(codewarsAlone)
  })
})

describe("POST / — um plugin cujo componente quebra", () => {
  // plugin.render() só monta o elemento; os componentes rodam no renderToString, fora
  // do try do renderer. Um PAT revogado deixa o GitHub sem `user`, o Profile lê
  // `data.createdAt`, e o card inteiro virava 500 -- os outros plugins junto.
  const githubWithoutUser = () =>
    vi.spyOn(PluginManager.getInstance().get("github")!, "fetchData").mockResolvedValue({} as never)

  const request = validRequest({
    plugins: {
      github: { enabled: true, sections: ["profile"], username: "octocat" },
      devto: { enabled: true, sections: ["profile"], username: "someone" },
    },
    essentialConfigs: { github: { pat: "ghp_test" } },
  })

  it("mantém os outros plugins e responde 200", async () => {
    githubWithoutUser()
    const { response, body } = await post(request)

    expect(response.status).toBe(200)
    expect(body.svg).toContain("weebprofile") // the devto section, from its mock
  })

  // Same rule as a failed fetch: the dashboard must not publish this card over the
  // last good one, and it only knows not to through hasErrors.
  it("informa a falha em pluginErrors, para o dashboard não publicar", async () => {
    githubWithoutUser()
    const { body } = await post(request)

    expect(body.hasErrors).toBe(true)
    expect(body.pluginErrors.github).toMatch(/createdAt/)
    expect(body.pluginErrors.devto).toBeUndefined()
  })
})

describe("POST / — plugin que devolve o erro como dado", () => {
  // AniList e Dev.to devolvem `_error` em vez de lançar, e desenhavam a própria caixa de
  // erro. O card saía com hasErrors=false e era publicado por cima do último bom.
  it("conta como falha do plugin, para o dashboard não publicar", async () => {
    vi.spyOn(PluginManager.getInstance().get("devto")!, "fetchData").mockResolvedValue({
      _error: 'Dev.to user "someone" not found.',
    } as never)

    const { response, body } = await post(validRequest())

    expect(response.status).toBe(200)
    expect(body.hasErrors).toBe(true)
    expect(body.pluginErrors.devto).toBe('Dev.to user "someone" not found.')
  })
})

describe("POST / — URL do 16personalities", () => {
  // Sem dev: o 16personalities não usa rede, então o caminho é o de produção.
  const personality = (personality_url: string) =>
    post({
      style: "default",
      size: "half",
      plugins: { "16personalities": { enabled: true, sections: ["personality"], personality_url } },
    })

  // O renderer tinha uma regex própria, mais estreita que a do fetchData, e trocava
  // estes cards por uma caixa "Configuration Required".
  it("desenha o tipo para os formatos que o fetchData lê", async () => {
    for (const [url, type] of [
      ["https://www.16personalities.com/intj-personality", "INTJ"],
      ["https://www.16personalities.com/br/personalidade-isfp", "ISFP"],
      ["https://www.16personalities.com/br/resultados/entp", "ENTP"],
    ] as const) {
      const { body } = await personality(url)
      expect(body.hasErrors, url).toBe(false)
      expect(body.svg, url).toContain(type)
      expect(body.svg, url).not.toContain("Configuration Required")
    }
  })

  // Era um sucesso de 227px com uma caixinha no topo e o resto em branco, publicado
  // por cima do último card bom.
  it("conta URL sem tipo como falha, com a caixa de erro do gerador", async () => {
    const { body } = await personality("https://example.com/not-a-result")

    expect(body.hasErrors).toBe(true)
    expect(body.pluginErrors["16personalities"]).toMatch(/could not read a personality type/i)
    expect(body.height).toBe(PLUGIN_ERROR_HEIGHT + 24)
  })
})

describe("POST / — Dev.to sem dev, com a rede simulada só na borda", () => {
  // Os outros testes de geração usam dev: true, que troca o fetchData pelo mock. Aqui o
  // caminho é o de produção (requisição à API, parse, embed do avatar, render, altura),
  // e só o fetch responde de mentira.
  const AVATAR = "https://media2.dev.to/dynamic/image/someone.png"
  const PNG = Uint8Array.from(
    atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="),
    (c) => c.charCodeAt(0)
  )
  const profile = () =>
    Response.json({ username: "someone", name: "Some One", summary: "Writes about Workers", profile_image: AVATAR })
  const articles = () =>
    Response.json([
      {
        id: 1,
        title: "Rendering SVG at the edge",
        url: "https://dev.to/someone/rendering-svg-at-the-edge",
        public_reactions_count: 42,
        comments_count: 3,
        reading_time_minutes: 5,
        published_at: "2026-10-01T12:00:00Z",
        readable_publish_date: "Oct 1",
        tag_list: ["cloudflare", "react"],
      },
    ])
  const avatar = () => new Response(PNG, { headers: { "content-type": "image/png" } })

  /** Responde cada URL que o plugin pede; qualquer outra é um erro do teste. */
  function network(routes: { profile?: () => Response; articles?: () => Response; avatar?: () => Response } = {}) {
    return vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = input instanceof Request ? input.url : String(input)
      if (url.startsWith("https://dev.to/api/users/by_username?")) return (routes.profile ?? profile)()
      if (url.startsWith("https://dev.to/api/articles?")) return (routes.articles ?? articles)()
      if (url === AVATAR) return (routes.avatar ?? avatar)()
      throw new Error(`request the test did not expect: ${url}`)
    })
  }

  const request = {
    style: "default",
    size: "half",
    plugins: { devto: { enabled: true, sections: ["profile", "recent_articles", "top_tags"], username: "some one" } },
  }

  it("monta o card com os dados da API e o avatar embutido", async () => {
    const spy = network()

    const { response, body } = await post(request)

    expect(response.status).toBe(200)
    expect(body.hasErrors).toBe(false)
    expect(body.svg).toContain("Some One")
    expect(body.svg).toContain("Rendering SVG at the edge")
    expect(body.svg).toContain("cloudflare")
    expect(body.svg).toContain(`data:image/png;base64,${btoa(String.fromCharCode(...PNG))}`)
    const urls = spy.mock.calls.map(([input]) => String(input))
    expect(urls).toContain("https://dev.to/api/users/by_username?url=some%20one")
    expect(urls.some((u) => u.startsWith("https://dev.to/api/articles?username=some%20one&"))).toBe(true)
  })

  // An SVG shown as an image cannot load external URLs; the bad avatar is dropped, the rest stays.
  it("deixa de fora um avatar que não é imagem, sem derrubar o card", async () => {
    network({ avatar: () => new Response("<html>login</html>", { headers: { "content-type": "text/html" } }) })

    const { body } = await post(request)

    expect(body.hasErrors).toBe(false)
    expect(body.svg).toContain("Some One")
    expect(body.svg).not.toContain("data:image/png")
    expect(body.svg).not.toContain(AVATAR)
  })

  it("conta usuário inexistente na API como falha do plugin", async () => {
    network({ profile: () => new Response("not found", { status: 404 }) })

    const { body } = await post(request)

    expect(body.hasErrors).toBe(true)
    expect(body.pluginErrors.devto).toBe('Dev.to user "some one" not found.')
    expect(body.height).toBe(PLUGIN_ERROR_HEIGHT + 24)
  })
})

describe("POST / — altura de um plugin que falhou", () => {
  // calculateTotalHeight pula plugin sem dados, então a caixa de erro era desenhada em
  // 0px: invisível no SVG.
  it("reserva a altura da caixa de erro", async () => {
    vi.spyOn(PluginManager.getInstance().get("devto")!, "fetchData").mockRejectedValue(new Error("upstream down"))
    const alone = (await post(validRequest())).body

    expect(alone.hasErrors).toBe(true)
    expect(alone.height).toBe(PLUGIN_ERROR_HEIGHT + 24)
  })

  it("soma a caixa à altura dos plugins que deram certo", async () => {
    const codewars = { codewars: { enabled: true, sections: ["rank_honor"], username: "someone" } }
    const healthy = (await post(validRequest({ plugins: codewars }))).body

    vi.spyOn(PluginManager.getInstance().get("devto")!, "fetchData").mockRejectedValue(new Error("upstream down"))
    const mixed = (
      await post(
        validRequest({
          plugins: { ...codewars, devto: { enabled: true, sections: ["profile"], username: "someone" } },
        })
      )
    ).body

    expect(mixed.height).toBe(healthy.height + PLUGIN_ERROR_HEIGHT)
  })
})

describe("POST / — auto color mode", () => {
  /** The opening tag of the theme container PluginStyles draws. */
  const container = (svg: string, style: "default" | "terminal") =>
    svg.match(new RegExp(`<div class="${style}-container"[^>]*>`))?.[0] ?? ""

  /** The <style> element carrying the auto palettes, if any. */
  const autoStyle = (svg: string) => svg.match(/<style>\[data-theme-scope=[^<]*<\/style>/)?.[0] ?? ""

  it("ships the light palette and overrides it inside the dark media query, terminal style", async () => {
    const { body } = await post(validRequest({ style: "terminal", theme: "default", colorMode: "auto" }))
    const css = autoStyle(body.svg)
    const dark = css.slice(css.indexOf("@media (prefers-color-scheme: dark)"))

    expect(css).toContain("--terminal-color-background: #ffffff;")
    expect(dark).toContain("--terminal-color-background: #0d1117;")
  })

  it("ships the light palette and overrides it inside the dark media query, default style", async () => {
    const { body } = await post(validRequest({ style: "default", theme: "purple", colorMode: "auto" }))
    const css = autoStyle(body.svg)
    const dark = css.slice(css.indexOf("@media (prefers-color-scheme: dark)"))

    expect(css).toContain("--default-color-surface: #f7f2ff;")
    expect(dark).toContain("--default-color-surface: #212233;")
  })

  // An inline declaration beats any stylesheet rule, media query included: with the
  // variables inline the dark override would never apply.
  it("keeps the theme variables out of the container's inline style", async () => {
    const { body } = await post(validRequest({ style: "terminal", colorMode: "auto" }))
    const tag = container(body.svg, "terminal")

    expect(tag).toContain('data-color-mode="auto"')
    expect(tag).not.toMatch(/--terminal-color-[a-z-]+:/)
    expect(tag).toContain("background-color:var(--terminal-color-background)")
  })

  it("leaves a card without colorMode exactly as before: inline variables, no media query", async () => {
    const { body } = await post(validRequest({ style: "terminal" }))

    expect(container(body.svg, "terminal")).toContain("--terminal-color-background:#0d1117")
    expect(autoStyle(body.svg)).toBe("")
  })

  it("ships the dark page's text of a fixed card, default style, with the theme inline", async () => {
    const { body } = await post(validRequest({ style: "default", theme: "purple" }))
    const [css] = body.svg.match(/<style>@media \(prefers-color-scheme: dark\)[^<]*<\/style>/) ?? [""]

    expect(css).toContain("--default-color-default: #9fa9b5 !important;")
    expect(container(body.svg, "default")).toContain("--default-color-default:#717e8a")
  })

  it("draws the custom theme's colors, which the request used to drop", async () => {
    const { body } = await post(
      validRequest({ theme: "custom", customThemeColors: { "--default-color-highlight": "#e11d48" } })
    )

    expect(container(body.svg, "default")).toContain("--default-color-highlight:#e11d48")
  })

  it("drops a custom color that could break out of its declaration", async () => {
    const { body } = await post(
      validRequest({
        theme: "custom",
        colorMode: "auto",
        customThemeColors: { "--default-color-highlight": "red;} *{display:none" },
      })
    )

    expect(body.svg).not.toContain("display:none")
  })
})

describe("POST / — opt-in animations", () => {
  const card = (extra: Record<string, unknown> = {}) =>
    validRequest({
      essentialConfigs: { github: { pat: "x" } },
      plugins: {
        devto: { enabled: true, sections: ["profile", "recent_articles"], username: "someone" },
        github: { enabled: true, sections: ["profile", "favorite_languages"], username: "someone" },
      },
      pluginsOrder: ["devto", "github"],
      ...extra,
    })

  // Off by default, and off adds nothing: a card from before this feature is unchanged.
  it("leaves the card untouched unless the request asks for them", async () => {
    const { body: absent } = await post(card())
    const { body: off } = await post(card({ animations: false }))
    expect(absent.svg).toBe(off.svg)
    expect(absent.svg).not.toContain("weeb-")
  })

  // No height check here: the height comes from calculateHeight(), which never sees the
  // markup, so on and off could not differ. The rendered height was measured in a
  // browser instead (docs/animations.md).
  it.each(["default", "terminal"])("animates the %s style", async (style) => {
    const { response, body: on } = await post(card({ style, animations: true }))
    expect(response.status).toBe(200)
    expect(on.svg).toContain(`${style}-container weeb-anim`)
    // One timeline across plugins: github's sections start after devto's two.
    expect(on.svg).toContain("--weeb-base:0")
    expect(on.svg).toContain("--weeb-base:2")
    expect(on.svg).toMatch(/--weeb-step:0\.\d+s/)
  })

  // The SVG is parsed as XML: a raw "<number>" from @property would open an element
  // and break the whole image.
  it("escapes the stylesheet for the XML parser", async () => {
    const { body } = await post(card({ animations: true }))
    expect(body.svg).toContain('syntax: "&lt;number>"')
    expect(body.svg).not.toContain("<number>")
  })

  it("does not animate on anything but a literal true", async () => {
    const { body } = await post(card({ animations: "yes" }))
    expect(body.svg).not.toContain("weeb-anim")
  })
})

describe("POST / — About intro picture", () => {
  // The wizard keeps an uploaded picture in the card as a data URI: the generator embeds
  // it as it is, with no request, since the image has no address to fetch.
  it("embeds an uploaded picture without fetching anything", async () => {
    const png = `data:image/png;base64,${Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2]).toString("base64")}`
    const fetchSpy = vi.spyOn(globalThis, "fetch")
    const about = {
      about: { enabled: true, sections: ["neofetch"], neofetch_title: "me@home", neofetch_image: png },
    }

    const { response, body } = await post(validRequest({ dev: false, style: "terminal", plugins: about }))

    expect(response.status).toBe(200)
    expect(body.svg).toContain(`src="${png}"`)
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})

describe("POST / — tiles, one SVG per site", () => {
  const websites = { websites: { enabled: true, sections: ["websites"], websites_max: 3 } }

  it("answers a tile per site, each an SVG of its declared size linking its site", async () => {
    const { response, body } = await post(validRequest({ plugins: websites, tiles: true }))

    expect(response.status).toBe(200)
    expect(body.svg.startsWith("<svg")).toBe(true)
    expect(body.tiles).toHaveLength(3)
    for (const tile of body.tiles) {
      expect(tile.href).toMatch(/^https:\/\//)
      expect(tile.svg.startsWith("<svg")).toBe(true)
      expect(tile.svg).toContain(`width="${tile.width}"`)
      expect(tile.svg).toContain(`height="${tile.height}"`)
      expect(tile.svg).toContain(`<a href="${tile.href}" target="_top"`)
    }
    expect(new Set(body.tiles.map((tile: any) => `${tile.width}x${tile.height}`)).size).toBe(1)
  })

  // The tiles leave a transparent margin, the gap between them in the README. The
  // terminal style paints its background on the whole container, which filled it.
  it("keeps the terminal style's background off the tile's margin", async () => {
    const { body } = await post(validRequest({ style: "terminal", plugins: websites, tiles: true }))
    expect(body.tiles[0].svg).toContain(
      "#svg-main .terminal-container{background-color:transparent !important;border-radius:0 !important}"
    )
    expect(body.svg).not.toContain("background-color:transparent !important")
  })

  it("answers the card's phone version whenever tiles were asked, null when it has none", async () => {
    expect((await post(validRequest({ plugins: websites, tiles: true }))).body.narrow).toBeNull()
    expect("narrow" in (await post(validRequest({ plugins: websites }))).body).toBe(false)

    const drawings = {
      github: {
        enabled: true,
        username: "preview",
        sections: ["custom"],
        sectionConfigs: { custom: { custom_design: "city" } },
      },
    }
    const essentialConfigs = { github: { pat: "not-a-real-token" } }
    const full = await post(validRequest({ size: "full", plugins: drawings, tiles: true, essentialConfigs }))
    expect(full.body.narrow).toMatch(/^<svg [^>]*width="415"/)
  })

  it("marks the websites' tiles as a grid, the snippet's three to a row", async () => {
    const { body } = await post(validRequest({ plugins: websites, tiles: true }))
    expect(body.tiles.map((tile: any) => tile.layout)).toEqual(["grid", "grid", "grid"])
  })

  // Each tile is an image of its own in the README. With animations on, each waits for
  // its place in the row, so the row comes in one tile after the other, and what is
  // inside the tile cascades from there.
  it.each(["default", "terminal"] as const)("staggers the %s tiles along the row with animations on", async (style) => {
    const { body } = await post(validRequest({ style, plugins: websites, tiles: true, animations: true }))
    const step = Math.round(animationTimeline(style, [3]).step * 1000)

    const starts = body.tiles.map((tile: any) =>
      Number(/class="weeb-tile" style="--weeb-at:(\d+)ms"/.exec(tile.svg)?.[1])
    )
    expect(starts).toEqual([0, step, 2 * step])
    for (const tile of body.tiles) {
      expect(tile.svg).toMatch(/class="[^"]*weeb-anim[^"]*"/)
      expect(tile.svg).toContain("weeb-seq")
      expect(tile.svg).toContain(".weeb-tile {")
    }
  })

  it("adds no animation markup to the tiles with animations off", async () => {
    const { body } = await post(validRequest({ plugins: websites, tiles: true }))
    for (const tile of body.tiles) expect(tile.svg).not.toMatch(/weeb-(tile|anim|seq)/)
  })

  // The About plugin's link badges: each at its own width, laid inline in a README like
  // the hand-made buttons they replace, an email included.
  it("answers a link badge per link, inline, at its own width and 36px tall", async () => {
    const about = {
      about: {
        enabled: true,
        sections: ["links"],
        links_items: [
          { url: "lucashdo.com" },
          { url: "https://www.linkedin.com/in/someone/" },
          { url: "someone@example.com" },
        ],
      },
    }
    const { response, body } = await post(validRequest({ style: "terminal", plugins: about, tiles: true }))

    expect(response.status).toBe(200)
    expect(body.tiles.map((tile: any) => [tile.href, tile.title, tile.layout, tile.width, tile.height])).toEqual([
      ["https://lucashdo.com/", "lucashdo.com", "inline", 153, 36],
      ["https://www.linkedin.com/in/someone/", "LinkedIn", "inline", 122, 36],
      ["mailto:someone@example.com", "Email", "inline", 98, 36],
    ])
    for (const tile of body.tiles) {
      expect(tile.svg).toContain(`width="${tile.width}"`)
      expect(tile.svg).toContain(`<a href="${tile.href}" target="_top"`)
    }
  })

  // A class with no rule in the tile's CSS does nothing, and `border` alone draws nothing
  // (no preflight, so no border-style). The default tile had both: no border and no
  // background, so its text sat on GitHub's own page color.
  it.each(["default", "terminal"])("draws the %s tile's border and surface with rules that exist", async (style) => {
    const { body } = await post(validRequest({ style, plugins: websites, tiles: true }))
    const svg: string = body.tiles[0].svg
    const card = /<a href="[^"]*" target="_top"[^>]*class="([^"]*)"/.exec(svg)![1]!.split(" ")
    const hasRule = (name: string) => {
      // As the stylesheet writes it: bg-default-muted/10 is .bg-default-muted\/10
      const selector = `#svg-main .${name.replace(/[/[\].:%#]/g, (c) => `\\${c}`)}`
      return svg.includes(`${selector} {`) || svg.includes(`${selector}{`)
    }

    expect(card).toContain("border-solid")
    expect(card.filter((name) => !hasRule(name))).toEqual([])
  })

  it("answers no tiles unless they are asked for", async () => {
    expect((await post(validRequest({ plugins: websites }))).body.tiles).toBeUndefined()
  })

  it("answers an empty list for a card whose plugins draw no tiles", async () => {
    expect((await post(validRequest({ tiles: true }))).body.tiles).toEqual([])
  })

  it("draws no tiles for a public preview, which nothing stores", async () => {
    const { response, body } = await post({ ...validRequest({ plugins: websites, tiles: true }), preview: true })
    expect(response.status).toBe(200)
    expect(body.tiles).toBeUndefined()
  })

  // Without the key the dashboard keeps the tiles it has; with an empty list it would
  // delete them, and a README would lose every site over a drawing bug.
  it("keeps the card and leaves the tiles out when drawing them throws", async () => {
    // `tiles` is optional on Plugin, which spyOn cannot take; the websites plugin has it.
    const plugin = PluginManager.getInstance().get("websites") as unknown as { tiles: () => unknown[] }
    vi.spyOn(plugin, "tiles").mockImplementation(() => {
      throw new Error("tile broke")
    })

    const { response, body } = await post(validRequest({ plugins: websites, tiles: true }))

    expect(response.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.hasErrors).toBe(false)
    expect(body.tiles).toBeUndefined()
  })
})
