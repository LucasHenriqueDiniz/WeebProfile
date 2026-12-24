import type { Config } from "tailwindcss"
import tailwindcssAnimate from "tailwindcss-animate"

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
    "../weeb-plugins/src/**/*.{js,ts,jsx,tsx}", // Incluir weeb-plugins para processar classes Tailwind
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        link: "hsl(var(--link))",
        desk: "hsl(var(--desk))",
        paper: "hsl(var(--paper))",
        cat: {
          coding: "hsl(var(--cat-coding))",
          music: "hsl(var(--cat-music))",
          anime: "hsl(var(--cat-anime))",
          gaming: "hsl(var(--cat-gaming))",
          profile: "hsl(var(--cat-profile))",
          fitness: "hsl(var(--cat-fitness))",
          languages: "hsl(var(--cat-languages))",
          repository: "hsl(var(--cat-repository))",
        },
      },
      // An outline in "foreground" is the ink one, which the dark theme draws softer than text.
      borderColor: { foreground: "hsl(var(--line))" },
      boxShadow: {
        ledge: "0 5px 0 0 hsl(var(--ledge))",
        "ledge-lift": "0 8px 0 0 hsl(var(--ledge))",
        "ledge-sm": "0 3px 0 0 hsl(var(--ledge))",
        "ledge-press": "0 1px 0 0 hsl(var(--ledge))",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: ["var(--font-body)"],
        body: ["var(--font-body)"],
        heading: ["var(--font-heading)"],
        display: ["var(--font-display)"],
        mono: ["var(--font-mono)"],
        logo: ['"Sora Logo"', "var(--font-body)"],
      },
      keyframes: {
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [
    tailwindcssAnimate,
    // Plugin para suportar variantes half-mode e full-mode do source-v2
    // Baseado em source/plugins/@themes/themes.ts
    function ({ addVariant }: any) {
      addVariant("half", '[data-size="half"] &')
      addVariant("full", '[data-size="full"] &')
    },
  ],
}

export default config
