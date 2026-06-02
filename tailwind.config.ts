import type { Config } from "tailwindcss";

export const maxVertical = 1100
export const reduceSummary = 1669
export const navTop = 516

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/errors/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      screens: {
        "navTop": `${navTop}px`,
        "vertical": `${maxVertical}px`,
        "reduceNav": "1280px",
        "notFullDate": "1468px",
        "reduceSummary": `${reduceSummary}px`,

        "attributionsTwoColumns": "1000px",
        "attributionsOneColumn": "700px",
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",

        foregroundHighlighted: "var(--foregroundHighlighted)",
        foregroundGrey: "var(--foregroundGrey)",
        foregroundBlack: "var(--foregroundBlack)",
        foregroundBlackDark: "var(--foregroundBlackDark)",

        placeholder: "var(--placeholder)",

        backgroundBox: "var(--backgroundBox)",
        backgroundBoxDarker: "var(--backgroundBoxDarker)",
        backgroundBoxHover: "var(--backgroundBoxHover)",
        backgroundBoxBox: "var(--backgroundBoxBox)",
        backgroundBoxBoxDisabled: "var(--backgroundBoxBoxDisabled)",
        backgroundBoxBoxHover: "var(--backgroundBoxBoxHover)",
        backgroundBoxBoxHighlighted: "var(--backgroundBoxBoxHighlighted)",
        backgroundBoxBoxHighlightedHover: "var(--backgroundBoxBoxHighlightedHover)",
        backgroundWhiteClock: "var(--backgroundWhiteClock)",
        backgroundBlackClock: "var(--backgroundBlackClock)",

        foregroundProfileWhite: "var(--foregroundProfileWhite)",
        foregroundProfileBlack: "var(--foregroundProfileBlack)",
        backgroundProfileWhite: "var(--backgroundProfileWhite)",
        backgroundProfileBlack: "var(--backgroundProfileBlack)",

        evaluationBarWhite: "var(--evaluationBarWhite)",
        evaluationBarBlack: "var(--evaluationBarBlack)",

        border: "var(--border)",
        borderHighlighted: "var(--borderHighlighted)",

        blackBoard: "var(--blackBoard)",
        whiteBoard: "var(--whiteBoard)",

        highlightBrilliant: "var(--highlightBrilliant)",
        highlightGreat: "var(--highlightGreat)",
        highlightBest: "var(--highlightBest)",
        highlightExcellent: "var(--highlightExcellent)",
        highlightGood: "var(--highlightGood)",
        highlightBook: "var(--highlightBook)",
        highlightInaccuracy: "var(--highlightInaccuracy)",
        highlightMistake: "var(--highlightMistake)",
        highlightMiss: "var(--highlightMiss)",
        highlightBlunder: "var(--highlightBlunder)",

        normalArrow: "var(--normalArrow)",
        bestArrow: "var(--bestArrow)",
        badArrow: "var(--badArrow)",

        winGreen: "var(--winGreen)",
        lossRed: "var(--lossRed)",

        danger: "var(--bg-danger-surface)",
        dangerHover: "var(--bg-danger-surface-hover)",
        borderDanger: "var(--border-danger)",

        error: "var(--error)",
        warning: "var(--warning)",

        // Knight's Court Design System
        accent: "var(--accent)",
        "accent-hover": "var(--accent-hover)",
        "accent-muted": "var(--accent-muted)",

        surface: {
          0: "var(--surface-0)",
          1: "var(--surface-1)",
          2: "var(--surface-2)",
          3: "var(--surface-3)",
          4: "var(--surface-4)",
        },

        text: {
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-muted)",
          accent: "var(--text-accent)",
          onAccent: "var(--text-on-accent)",
        },

        sq: {
          light: "var(--sq-light)",
          dark: "var(--sq-dark)",
          highlight: {
            from: "var(--sq-highlight-from)",
            to: "var(--sq-highlight-to)",
          },
          selected: "var(--sq-selected)",
          check: "var(--sq-check)",
        }
      },
      borderRadius: {
        borderRoundness: "var(--borderRoundness)",
        borderExtraRoundness: "var(--borderExtraRoundness)",
        md: "var(--borderRoundness)",
        lg: "var(--borderExtraRoundness)",
      },
      boxShadow: {
        shadowBoxBoxHighlighted: "var(--shadowBoxBoxHighlighted) var(--backgroundBoxBoxHighlightedHover)",
      },
    },
  },
  plugins: [],
} satisfies Config;
