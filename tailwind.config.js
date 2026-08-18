/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        canvas: "#F7F5FB",
        ink: "#1A1523",
        muted: "#7A7485",
        line: "#EAE6F0",
        card: "#FFFCFA",
        // Runtime-overridable via NativeWind vars() (RGB channels)
        accent: "rgb(var(--color-accent) / <alpha-value>)",
        "accent-soft": "rgb(var(--color-accent-soft) / <alpha-value>)",
        sage: "#5C7A6E",
        terracotta: "#A66A52",
        lavender: "#A797CE",
      },
      fontFamily: {
        display: ["LibreBaskerville_400Regular"],
        "display-bold": ["LibreBaskerville_700Bold"],
        "display-italic": ["LibreBaskerville_400Regular_Italic"],
        sans: ["DMSans_400Regular"],
        "sans-medium": ["DMSans_500Medium"],
        "sans-bold": ["DMSans_700Bold"],
      },
      borderRadius: {
        card: "16px",
        panel: "24px",
      },
    },
  },
  plugins: [],
};
