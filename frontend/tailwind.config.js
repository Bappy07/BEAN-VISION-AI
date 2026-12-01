/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#102B25",
          950: "#0B211B",
          900: "#102B25",
          800: "#163832",
          700: "#1E4A42",
          600: "#2A6358",
        },
        lime: {
          DEFAULT: "#C8F06A",
          soft: "#E7F7A8",
          muted: "#DFF28A",
        },
        paper: "#F6F8F5",
        surface: "#FFFFFF",
        mist: "#EEF3EF",
        sage: {
          DEFAULT: "#5D7F72",
          light: "#8BA79B",
          dark: "#3D5E53",
        },
        ink: "#182320",
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
      },
      boxShadow: {
        panel: "0 1px 2px rgba(16,43,37,0.04), 0 12px 32px rgba(16,43,37,0.06)",
        soft: "0 1px 2px rgba(16,43,37,0.03), 0 8px 24px rgba(16,43,37,0.05)",
        glow: "0 8px 30px rgba(200,240,106,0.25)",
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(to right, rgba(16,43,37,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,43,37,0.04) 1px, transparent 1px)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up .45s ease-out both",
      },
    },
  },
  plugins: [],
};
