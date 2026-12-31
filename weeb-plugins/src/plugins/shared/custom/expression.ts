/** The maths inside `{{ }}`: parsed to a small tree and evaluated, never run as code. */
import { textWidth } from "../../../utils/text-lines"
import { ink } from "./color"
import { MAX_EXPRESSION_CHARS, MAX_MEASURED_CHARS } from "./limits"

type Operator = "+" | "-" | "*" | "/" | "%"

const ARITY = {
  sqrt: [1, 1],
  round: [1, 1],
  floor: [1, 1],
  ceil: [1, 1],
  abs: [1, 1],
  min: [1, Infinity],
  max: [1, Infinity],
  width: [2, 2],
  fit: [3, Infinity],
  ink: [1, 1],
} as const

type FunctionName = keyof typeof ARITY

export type Expression =
  | { kind: "number"; value: number }
  | { kind: "path"; path: string }
  | { kind: "negate"; of: Expression }
  | { kind: "binary"; operator: Operator; left: Expression; right: Expression }
  | { kind: "call"; fn: FunctionName; args: Expression[] }

interface Token {
  type: "number" | "name" | "symbol"
  text: string
}

const TOKEN = /\s*(?:(\d+(?:\.\d+)?|\.\d+)|(\$?[A-Za-z_]\w*(?:\.\w+)*)|([-+*/%(),]))/y

function tokenize(source: string): Token[] | null {
  const tokens: Token[] = []
  const end = source.trimEnd().length
  TOKEN.lastIndex = 0
  while (TOKEN.lastIndex < end) {
    const match = TOKEN.exec(source)
    if (!match) return null
    const [, number, name, symbol] = match
    if (number !== undefined) tokens.push({ type: "number", text: number })
    else if (name !== undefined) tokens.push({ type: "name", text: name })
    else tokens.push({ type: "symbol", text: symbol! })
  }
  return tokens
}

class BadExpression extends Error {}

class Parser {
  private at = 0
  constructor(private readonly tokens: Token[]) {}

  parse(): Expression {
    const expression = this.sum()
    if (this.at < this.tokens.length) throw new BadExpression()
    return expression
  }

  private sum(): Expression {
    let left = this.term()
    for (let op = this.operator("+-"); op; op = this.operator("+-")) {
      left = { kind: "binary", operator: op, left, right: this.term() }
    }
    return left
  }

  private term(): Expression {
    let left = this.factor()
    for (let op = this.operator("*/%"); op; op = this.operator("*/%")) {
      left = { kind: "binary", operator: op, left, right: this.factor() }
    }
    return left
  }

  private factor(): Expression {
    const token = this.tokens[this.at++]
    if (!token) throw new BadExpression()
    if (token.type === "number") return { kind: "number", value: Number(token.text) }
    if (token.type === "name") return this.named(token.text)
    if (token.text === "-") return { kind: "negate", of: this.factor() }
    if (token.text !== "(") throw new BadExpression()
    const inner = this.sum()
    this.expect(")")
    return inner
  }

  private named(name: string): Expression {
    if (!Object.hasOwn(ARITY, name) || this.tokens[this.at]?.text !== "(") return { kind: "path", path: name }
    const fn = name as FunctionName
    this.at++
    const args = [this.sum()]
    while (this.tokens[this.at]?.text === ",") {
      this.at++
      args.push(this.sum())
    }
    this.expect(")")
    const [fewest, most] = ARITY[fn]
    if (args.length < fewest || args.length > most) throw new BadExpression()
    return { kind: "call", fn, args }
  }

  private operator(among: string): Operator | null {
    const token = this.tokens[this.at]
    if (token?.type !== "symbol" || !among.includes(token.text)) return null
    this.at++
    return token.text as Operator
  }

  private expect(symbol: string): void {
    if (this.tokens[this.at++]?.text !== symbol) throw new BadExpression()
  }
}

/** `null` when it is not an expression. */
export function parseExpression(source: string): Expression | null {
  if (source.length > MAX_EXPRESSION_CHARS) return null
  const tokens = tokenize(source)
  if (!tokens) return null
  try {
    return new Parser(tokens).parse()
  } catch (error) {
    if (error instanceof BadExpression) return null
    throw error
  }
}

/** A missing value counts as 0 in maths, so that a card is not broken by one absent number. */
function toNumber(value: unknown): number {
  return value === undefined || value === null ? 0 : Number(value)
}

function apply(operator: Operator, a: number, b: number): number {
  if (operator === "+") return a + b
  if (operator === "-") return a - b
  if (operator === "*") return a * b
  if (operator === "/") return b === 0 ? 0 : a / b
  return b === 0 ? 0 : a % b
}

/** A bare path comes out as it was read; anything computed is a number. */
const NUMBER_FORMAT = new Intl.NumberFormat("en-US")

/** A value as it is written: a number has at most two decimals, and separators where it is read. */
export function formatted(value: unknown, inText: boolean): string {
  if (typeof value === "string") return value
  if (typeof value !== "number" || !Number.isFinite(value)) return ""
  const hundredths = Math.round(value * 100) / 100
  // Adding 0 turns -0 into 0
  const rounded = (Number.isFinite(hundredths) ? hundredths : value) + 0
  return inText ? NUMBER_FORMAT.format(rounded) : String(rounded)
}

/** Poppins 700 over 600, the heaviest weight with a table of widths: 0.4% to 2% more in real titles. */
const BOLD = 1.02

/** The texts as one line, with a space between. */
function lineWidth(texts: unknown[], size: number): number {
  const line = texts.map((text) => formatted(text, true).slice(0, MAX_MEASURED_CHARS)).filter(Boolean)
  return textWidth(line.join(" "), size, "poppins", 600)
}

export function evaluate(expression: Expression, read: (path: string) => unknown): unknown {
  switch (expression.kind) {
    case "number":
      return expression.value
    case "path":
      return read(expression.path)
    case "negate":
      return -toNumber(evaluate(expression.of, read))
    case "binary":
      return apply(
        expression.operator,
        toNumber(evaluate(expression.left, read)),
        toNumber(evaluate(expression.right, read))
      )
    case "call": {
      const args = expression.args.map((arg) => evaluate(arg, read))
      // The one that gives a text: a color, not a number
      if (expression.fn === "ink") return ink(args[0])
      if (expression.fn === "width") return lineWidth([args[0]], toNumber(args[1]))
      if (expression.fn === "fit") {
        const [size, room, ...texts] = args
        const width = lineWidth(texts, toNumber(size)) * BOLD
        return width > toNumber(room) ? (toNumber(size) * toNumber(room)) / width : toNumber(size)
      }
      return (Math[expression.fn] as (...values: number[]) => number)(...args.map(toNumber))
    }
  }
}

export function pathsOf(expression: Expression): string[] {
  switch (expression.kind) {
    case "number":
      return []
    case "path":
      return [expression.path]
    case "negate":
      return pathsOf(expression.of)
    case "binary":
      return [...pathsOf(expression.left), ...pathsOf(expression.right)]
    case "call":
      return expression.args.flatMap(pathsOf)
  }
}
