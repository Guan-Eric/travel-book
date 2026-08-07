/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        canvas: "#F5F2F9",
        ink: "#1C1A17",
        muted: "#6B6560",
        line: "#E8E4DE",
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
