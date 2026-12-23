/**
 * Utilitários de formatação compartilhados
 */

/**
 * Formata um número com separador de milhares
 */
export function formatNumber(num: number): string {
  return num.toLocaleString("en-US")
}

/**
 * Formata um número como abreviação (ex: 1.5K, 2.3M)
 */
export function abbreviateNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + "M"
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + "K"
  }
  return num.toString()
}

/**
 * Formata uma data para string relativa (ex: "2 hours ago")
 */
export function formatRelativeTime(date: Date | string): string {
  const now = new Date()
  const then = typeof date === "string" ? new Date(date) : date
  const diffMs = now.getTime() - then.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) {
    return "just now"
  }
  if (diffMins < 60) {
    return `${diffMins} minute${diffMins > 1 ? "s" : ""} ago`
  }
  if (diffHours < 24) {
    return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`
  }
  if (diffDays < 7) {
    return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`
  }
  return then.toLocaleDateString()
}

/**
 * Formata uma data para string relativa compacta (ex: "5m", "3h", "2d", "Jan 15")
 * Usado em layouts de largura fixa (ex: terminal git-log style)
 */
export function formatRelativeTimeShort(date: Date | string): string {
  const now = new Date()
  const then = typeof date === "string" ? new Date(date) : date
  const diffMs = now.getTime() - then.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) {
    return "now"
  }
  if (diffMins < 60) {
    return `${diffMins}m`
  }
  if (diffHours < 24) {
    return `${diffHours}h`
  }
  if (diffDays < 7) {
    return `${diffDays}d`
  }
  return then.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

/**
 * Formata uma string para kebab-case
 */
export function toKebabCase(str: string): string {
  return str
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .replace(/[\s_]+/g, "-")
    .toLowerCase()
}

/**
 * Formata uma string para PascalCase
 */
export function toPascalCase(str: string): string {
  return str
    .split(/[-_\s]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join("")
}

/**
 * Formata uma string para camelCase
 */
export function toCamelCase(str: string): string {
  const pascal = toPascalCase(str)
  return pascal.charAt(0).toLowerCase() + pascal.slice(1)
}

/**
 * Trunca uma string para um comprimento máximo
 */
export function truncate(str: string, maxLength: number, suffix = "..."): string {
  if (str.length <= maxLength) {
    return str
  }
  return str.slice(0, maxLength - suffix.length) + suffix
}

/**
 * A day as people write it: "Jan 15", with the year when it is not this one.
 * Lists used toLocaleDateString(), "1/15/2024", which reads as 1 May in half the world.
 */
export function formatDay(date: Date | string): string {
  const day = typeof date === "string" ? new Date(date) : date
  if (Number.isNaN(day.getTime())) return ""
  const sameYear = day.getFullYear() === new Date().getFullYear()
  return day.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) })
}
