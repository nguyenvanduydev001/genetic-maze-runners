/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Bảng màu "đĩa Petri sinh học" — xanh ngọc deep + accent huỳnh quang.
        petri: {
          bg: "#0a0f14",
          panel: "#0f1620",
          grid: "#13202b",
          accent: "#22d3ee",
          glow: "#34d399",
          danger: "#f43f5e",
        },
      },
      fontFamily: {
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        glow: "0 0 12px rgba(52, 211, 153, 0.5)",
      },
    },
  },
  plugins: [],
};
