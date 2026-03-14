import type { Config } from "tailwindcss";

/**
 * TAILWIND CONFIG
 *
 * This file maps the CSS variables defined in index.css to Tailwind
 * utility class names. It does NOT define any values itself — all
 * actual values live in index.css.
 *
 * Pattern:
 *   CSS variable:    --status-live: 221 83% 53%
 *   Tailwind class:  bg-status-live / text-status-live / border-status-live
 *
 * To change a color: edit index.css only.
 * To add a new token: add the CSS variable in index.css, then add the
 * mapping here so Tailwind generates the utility class.
 */

export default {
  darkMode: ["class"],

  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],

  prefix: "",

  theme: {
    // ── Container ──────────────────────────────────────────────
    container: {
      center: true,
      padding: "1.25rem",
      screens: {
        sm: "640px",
        md: "768px",
        lg: "1024px",
        xl: "1120px",
      },
    },

    extend: {
      // ── Colors ───────────────────────────────────────────────
      // Every entry here creates bg-*, text-*, border-*, ring-* utilities.
      // The "hsl(var(...))" wrapper is required for Tailwind opacity modifiers
      // like bg-primary/20 to work correctly.
      colors: {

        // ── shadcn / Radix UI required names ─────────────────
        border:     "hsl(var(--border))",
        input:      "hsl(var(--input))",
        ring:       "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",

        primary: {
          DEFAULT:    "hsl(var(--primary))",
          dark:       "hsl(var(--primary-dark))",
          light:      "hsl(var(--primary-light))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT:    "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT:    "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT:    "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT:    "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT:    "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT:    "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT:              "hsl(var(--sidebar-background))",
          foreground:           "hsl(var(--sidebar-foreground))",
          primary:              "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent:               "hsl(var(--sidebar-accent))",
          "accent-foreground":  "hsl(var(--sidebar-accent-foreground))",
          border:               "hsl(var(--sidebar-border))",
          ring:                 "hsl(var(--sidebar-ring))",
        },

        // ── Semantic feedback ─────────────────────────────────
        // Usage: text-warning, bg-warning/10, border-success, etc.
        warning: {
          DEFAULT:    "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
          subtle:     "hsl(var(--warning-subtle))",
        },
        success: {
          DEFAULT:    "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
          subtle:     "hsl(var(--success-subtle))",
        },
        info: {
          DEFAULT:    "hsl(var(--info))",
          foreground: "hsl(var(--info-foreground))",
          subtle:     "hsl(var(--info-subtle))",
        },

        // ── Status indicators ─────────────────────────────────
        // Usage: bg-status-live, text-status-new, border-status-todo/30
        status: {
          live:       "hsl(var(--status-live))",
          new:        "hsl(var(--status-new))",
          wip:        "hsl(var(--status-wip))",
          todo:       "hsl(var(--status-todo))",
          deprecated: "hsl(var(--status-deprecated))",
        },

        // ── Category colors ───────────────────────────────────
        // One color per UX category (the 10 claim workflow sections).
        // Usage: bg-category-evidence/10, text-category-damages
        category: {
          claim:      "hsl(var(--category-claim))",
          parties:    "hsl(var(--category-parties))",
          facts:      "hsl(var(--category-facts))",
          evidence:   "hsl(var(--category-evidence))",
          damages:    "hsl(var(--category-damages))",
          readiness:  "hsl(var(--category-readiness))",
          review:     "hsl(var(--category-review))",
          outputs:    "hsl(var(--category-outputs))",
          postfiling: "hsl(var(--category-postfiling))",
          dashboard:  "hsl(var(--category-dashboard))",
        },
      },

      // ── Typography ─────────────────────────────────────────
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      fontSize: {
        // Fluid hero headline — clamps between 2rem and 3.25rem
        hero:    ["clamp(2rem, 4vw, 3.25rem)", { lineHeight: "1.08", letterSpacing: "-0.03em" }],
        // Section titles
        section: ["1.75rem",  { lineHeight: "1.2",  letterSpacing: "-0.02em" }],
      },

      // ── Border radius ───────────────────────────────────────
      // All values derive from --radius so changing the variable
      // reshapes every rounded corner in the app.
      borderRadius: {
        sm:   "calc(var(--radius) - 8px)",   /* 8px  */
        md:   "calc(var(--radius) - 4px)",   /* 12px */
        lg:   "var(--radius)",               /* 16px */
        xl:   "calc(var(--radius) + 4px)",   /* 20px */
        "2xl":"calc(var(--radius) + 8px)",   /* 24px */
        "3xl":"calc(var(--radius) + 16px)",  /* 32px */
      },

      // ── Shadows ─────────────────────────────────────────────
      // Mapped from CSS variables so they respect dark mode overrides.
      boxShadow: {
        xs:      "var(--shadow-xs)",
        soft:    "var(--shadow-soft)",
        medium:  "var(--shadow-medium)",
        strong:  "var(--shadow-strong)",
        primary: "var(--shadow-primary)",
      },

      // ── Animations ──────────────────────────────────────────
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to:   { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to:   { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to:   { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in-scale": {
          from: { opacity: "0", transform: "scale(0.97)" },
          to:   { opacity: "1", transform: "scale(1)" },
        },
        "slide-in-right": {
          from: { opacity: "0", transform: "translateX(16px)" },
          to:   { opacity: "1", transform: "translateX(0)" },
        },
        "slide-in-left": {
          from: { opacity: "0", transform: "translateX(-16px)" },
          to:   { opacity: "1", transform: "translateX(0)" },
        },
        "pulse-ring": {
          "0%, 100%": { boxShadow: "0 0 0 0 hsl(var(--primary) / 0.3)" },
          "50%":       { boxShadow: "0 0 0 8px hsl(var(--primary) / 0)" },
        },
      },
      animation: {
        "accordion-down":  "accordion-down 0.2s ease-out",
        "accordion-up":    "accordion-up 0.2s ease-out",
        "fade-in":         "fade-in 0.4s ease-out forwards",
        "fade-in-scale":   "fade-in-scale 0.3s ease-out forwards",
        "slide-in-right":  "slide-in-right 0.3s ease-out forwards",
        "slide-in-left":   "slide-in-left 0.3s ease-out forwards",
        "pulse-ring":      "pulse-ring 2s ease-in-out infinite",
      },
    },
  },

  plugins: [require("tailwindcss-animate")],
} satisfies Config;
