/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        canvas: "#F7F5F2",
        ink: "#1C1A17",
        muted: "#6B6560",
        line: "#E8E4DE",
        card: "#FFFCFA",
        accent: "#2F5D50",
        "accent-soft": "#E4EFEA",
        sage: "#5C7A6E",
        terracotta: "#A66A52",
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
