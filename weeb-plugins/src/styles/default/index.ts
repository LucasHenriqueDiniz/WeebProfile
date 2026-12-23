/**
 * ⚠️ FILE GENERATED AUTOMATICALLY - DO NOT EDIT MANUALLY ⚠️
 *
 * This file is generated automatically by scripts/generate-style-index.ts
 * from weeb-plugins/src/styles/default/styles.css
 *
 * To modify the CSS, edit styles.css and run:
 *   pnpm generate-style-index
 *   (or: tsx scripts/generate-style-index.ts)
 *
 * Default Style Definition
 * Modern UI style with Poppins font and color theme variations
 */

import { defaultThemes } from "../../themes/themes"
import type { DefaultTheme } from "../../themes/types"
import { getDefaultThemeVariables as getDefaultThemeVariablesFromUtils } from "../../themes/theme-utils"

/**
 * Default style CSS (embedded for browser compatibility)
 */
const DEFAULT_STYLE_CSS = `/* Default Style CSS */

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

/* Links: a card is an image, so a link only carries its text. Without this the
   browser's own link style applied, blue (rgb 0 0 238) and underlined, to every link
   in a card: GitHub repositories, activity, people and gists, the 16Personalities
   link. :where() keeps it at zero specificity, so a class that colors a link wins. */
:where(#svg-main a) {
  color: inherit;
  text-decoration: none;
}

/* Container */
#svg-main .default-container {
  --font-family: Poppins, sans-serif;
  font-family: Poppins, sans-serif;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
}

/* Ensure foreignObject content doesn't overflow */
#svg-main foreignObject {
  width: 100%;
  height: 100%;
  overflow: hidden;
}

#svg-main foreignObject > div {
  width: 100%;
  max-width: 100%;
  height: 100%;
  box-sizing: border-box;
  overflow: hidden;
}

/* Section styles for plugins */
#svg-main section {
  width: 100%;
  max-width: 100%;
  padding: 0 8px;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

/* A plugin that wraps its sections in one of its own padded them twice: 16px from the card's
   edge where the others have 8, and two cards one above the other did not line up. */
#svg-main section section {
  padding: 0;
}

/* Plugin CSS Classes - Using CSS theme variables */
#svg-main .text-default-muted {
  color: var(--default-color-muted) !important;
}

#svg-main .text-default-muted-light {
  color: var(--default-color-muted-light) !important;
}

#svg-main .text-default-highlight {
  color: var(--default-color-highlight) !important;
}

#svg-main .text-default-raw {
  color: var(--default-color-raw) !important;
}

#svg-main .text-default-success {
  color: var(--default-color-success) !important;
}

#svg-main .text-default-fg {
  color: var(--default-color-default) !important;
}

#svg-main .text-default-text {
  color: var(--default-color-default) !important;
}

#svg-main .text-default-link {
  color: var(--default-color-highlight) !important;
}

#svg-main .bg-default-highlight {
  background-color: var(--default-color-highlight) !important;
}

#svg-main .bg-default-surface {
  background-color: var(--default-color-surface) !important;
}

/* A block with the theme's surface behind it. Its text answers to that surface, not to
   the page: see withSurfaceText in themes/theme-utils.ts. */
#svg-main .default-on-surface {
  --default-color-default: var(--default-surface-text);
  --default-color-raw: var(--default-surface-text);
  --default-color-muted: var(--default-surface-muted);
  --default-color-muted-light: var(--default-surface-muted-light);
  --default-color-highlight: var(--default-surface-highlight);
  background-color: var(--default-color-surface);
}

/* :where() so a class that colors the block wins, like text-white on the gradient banner. */
:where(#svg-main .default-on-surface) {
  color: var(--default-surface-text);
}

#svg-main .bg-default-muted {
  background-color: var(--default-color-muted) !important;
}

#svg-main .bg-default-muted\\/10 {
  background-color: color-mix(in srgb, var(--default-color-muted) 10%, transparent) !important;
}

#svg-main .bg-default-muted\\/20 {
  background-color: color-mix(in srgb, var(--default-color-muted) 20%, transparent) !important;
}

#svg-main .bg-default-15 {
  background-color: color-mix(in srgb, var(--default-color-highlight) 15%, transparent) !important;
}

#svg-main .border-default-highlight {
  border-color: var(--default-color-highlight) !important;
}

#svg-main .border-default-highlight-50 {
  border-color: color-mix(in srgb, var(--default-color-highlight) 50%, transparent) !important;
}

#svg-main .border-default-border {
  border-color: color-mix(in srgb, var(--default-color-muted) 30%, transparent) !important;
}

#svg-main .border-default-border\\/50 {
  border-color: color-mix(in srgb, var(--default-color-muted) 50%, transparent) !important;
}

#svg-main .hover\\:bg-default-hover:hover {
  background-color: color-mix(in srgb, var(--default-color-highlight) 10%, transparent) !important;
}

#svg-main .hover\\:border-default-highlight:hover {
  border-color: var(--default-color-highlight) !important;
}

#svg-main .fill-default-highlight {
  fill: var(--default-color-highlight) !important;
}

#svg-main .text-default {
  color: var(--default-color-default) !important;
}

/* Image Square Container Classes */
#svg-main .image-square-container-50 {
  width: 50px;
  height: 50px;
  flex-shrink: 0;
  border-radius: 0.375rem;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

#svg-main .image-square-container-60 {
  width: 60px;
  height: 60px;
  flex-shrink: 0;
  border-radius: 0.375rem;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

#svg-main .image-square-container-75 {
  width: 75px;
  height: 75px;
  flex-shrink: 0;
  border-radius: 0.375rem;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

#svg-main .image-square-container-100 {
  width: 100px;
  height: 100px;
  flex-shrink: 0;
  border-radius: 0.375rem;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

#svg-main .image-square-container-200 {
  width: 200px;
  height: 200px;
  flex-shrink: 0;
  border-radius: 0.375rem;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

#svg-main .image-square-container-50 img,
#svg-main .image-square-container-60 img,
#svg-main .image-square-container-75 img,
#svg-main .image-square-container-100 img,
#svg-main .image-square-container-200 img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Image classes for direct use (not in containers) */
#svg-main .image-portrait {
  width: 75px;
  height: 120px;
  object-fit: cover;
  border-radius: 0.375rem;
  flex-shrink: 0;
}

#svg-main .image-square {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 0.375rem;
}

/* Favorite Container - used as image container with overlay */
#svg-main .favorite-container {
  position: relative;
  width: 75px;
  height: 120px;
  flex-shrink: 0;
  border-radius: 0.375rem;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Favorite Container when used in simple grid (portrait images) */
#svg-main .favorite-container img.image-portrait {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Favorite Overlay */
#svg-main .favorite-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.6);
  color: white;
  padding: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  min-height: 40px;
  font-weight: 500;
}

#svg-main .favorite-overlay * {
  color: white !important;
}

/* Favorite Overlay Simple - smaller for image grid */
#svg-main .favorite-overlay-simple {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 0.25rem 0.375rem;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 28px;
  font-weight: 500;
  font-size: 0.625rem;
  line-height: 1;
}

#svg-main .favorite-overlay-simple * {
  color: white !important;
  /* \`overflow: hidden\` clips at the line's box: at 1 it cut the tails of g and y. */
  line-height: 1.5;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Additional plugin utilities */
#svg-main .items-baseline {
  align-items: baseline;
}

#svg-main .shrink-0 {
  flex-shrink: 0;
}

#svg-main .grid-cols-\\[auto_auto_min-content\\] {
  grid-template-columns: auto auto min-content;
}

#svg-main .grid-cols-\\[75px_1fr\\] {
  grid-template-columns: 75px 1fr;
}

#svg-main .h-\\[50px\\] {
  height: 50px;
}

#svg-main .rounded-2xl {
  border-radius: 1rem;
}

#svg-main .shadow-md {
  box-shadow:
    0 4px 6px -1px rgb(0 0 0 / 0.1),
    0 2px 4px -2px rgb(0 0 0 / 0.1);
}

#svg-main .h-\\[15px\\] {
  height: 15px;
}

#svg-main .leading-none {
  line-height: 1;
}

#svg-main .text-overflow {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#svg-main .sm-text {
  font-size: 0.875rem;
}

#svg-main .md-2-text {
  font-size: 0.875rem;
}

#svg-main .text-md {
  font-size: 1rem;
}

#svg-main .no-underline {
  text-decoration: none;
}

#svg-main .align-center {
  align-items: center;
}

#svg-main .text-bold {
  font-weight: 700;
}

/* Line clamp utilities */
#svg-main .line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Synopsis text */
#svg-main .synopsis-text {
  font-size: 12px;
  line-height: 1.25rem;
  color: var(--default-color-muted);
}

#svg-main .bg-black\\/25 {
  background-color: rgba(0, 0, 0, 0.25);
}

/* Grid utilities are now auto-generated by Tailwind CSS */
/* Use Tailwind classes like: grid-cols-10 half:grid-cols-5 */

/* Half-mode variant classes are now auto-generated by Tailwind CSS */
/* Use Tailwind classes like: half:grid-cols-5, half:flex-col, etc. */

/* Ensure all content respects half mode width */
#svg-main.half * {
  max-width: 100%;
  box-sizing: border-box;
}

#svg-main.half .default-container {
  max-width: 100% !important;
  width: 100% !important;
}

#svg-main.half section {
  max-width: 100% !important;
  width: 100% !important;
}

/* Min height utilities */
#svg-main .min-h-100 {
  min-height: 100px;
}

/* Grid span utilities */
#svg-main .col-span-2 {
  grid-column: span 2 / span 2;
}

#svg-main .row-span-2 {
  grid-row: span 2 / span 2;
}

/* Width utilities */
#svg-main .w-auto {
  width: auto;
}

#svg-main .min-w-0 {
  min-width: 0;
}

/* Ensure grid items with span take full space */
#svg-main .col-span-2.row-span-2 {
  width: 100%;
  height: 100%;
}

/* Tailwind utility classes are now auto-generated by generate-tailwind-css script */
/* See src/styles/shared.css for all Tailwind utilities */

/* Duolingo Plugin Styles */
/*
 * A mascote de fundo é pintada como background, e não como uma imagem escalada.
 * O visual é o mesmo, mas um background nunca escapa da caixa do elemento: o
 * \`transform: scale(1.5)\` que existia aqui deixava a caixa geométrica 1,5x maior
 * que o card (568px dentro de 379px), visível para quem lê getBoundingClientRect.
 *
 * \`background-size: 150% auto\` reproduz o antigo \`object-fit: cover\` + \`scale(1.5)\`:
 * o cover era dominado pela largura, então 150% da largura da caixa com a altura
 * pelo aspect ratio dá exatamente o mesmo enquadramento, em half e em full.
 *
 * Atenção: este CSS é embutido dentro do SVG, que é XML — nada de sinais de menor
 * ou maior nos comentários, nem em nome de tag, ou o SVG inteiro deixa de parsear.
 */
#svg-main .duolingo-mascot-decoration {
  position: absolute;
  top: 0;
  right: 0;
  width: 100%;
  height: 100%;
  opacity: 0.15;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
  background-repeat: no-repeat;
  background-size: 150% auto;
  background-position: center center;
}

#svg-main .duolingo-streak-card {
  position: relative;
  border-radius: 0.75rem;
  padding: 1rem;
  overflow: hidden;
  min-height: 80px;
}

#svg-main .duolingo-streak-card[data-intensity="low"] {
  background: linear-gradient(135deg, #89e219 0%, #a8f03a 100%);
  border: 2px solid #58cc02;
}

#svg-main .duolingo-streak-card[data-intensity="medium"] {
  background: linear-gradient(135deg, #58cc02 0%, #89e219 100%);
  border: 2px solid #4bb800;
}

#svg-main .duolingo-streak-card[data-intensity="high"] {
  background: linear-gradient(135deg, #ffc800 0%, #ffd633 100%);
  border: 2px solid #ffb300;
}

#svg-main .duolingo-streak-card[data-intensity="legendary"] {
  background: linear-gradient(135deg, #ff4b4b 0%, #ff6b6b 100%);
  border: 2px solid #ff2b2b;
}

#svg-main .duolingo-streak-card[data-intensity="godlike"] {
  background: linear-gradient(135deg, #ce82ff 0%, #e5b3ff 100%);
  border: 2px solid #b866ff;
}

#svg-main .duolingo-xp-card {
  position: relative;
  border-radius: 0.75rem;
  padding: 1rem;
  overflow: hidden;
  min-height: 80px;
  background: linear-gradient(135deg, #58cc02 0%, #89e219 100%);
  border: 2px solid #4bb800;
}

#svg-main .duolingo-icon-container {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(4px);
}

#svg-main .duolingo-text-snow {
  color: #ffffff;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}`

/**
 * Get CSS for default style
 * Browser-compatible: uses embedded CSS string
 */
function getCSS(): string {
  return DEFAULT_STYLE_CSS
}

/**
 * Get theme variables for default style
 * Returns Record<string, string> for compatibility with StyleDefinition
 */
export function getDefaultThemeVariables(theme: DefaultTheme | string): Record<string, string> {
  return getDefaultThemeVariablesFromUtils(theme) as Record<string, string>
}

/**
 * Default style definition
 */
export const defaultStyle = {
  name: "default",
  displayName: "Default",
  fontFamily: "'Poppins', sans-serif",
  containerClass: "default-container",
  getCSS: getCSS,
  getThemeVariables: getDefaultThemeVariables,
  themes: defaultThemes,
}

export default defaultStyle
