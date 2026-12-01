import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: { colors: { ink: "#142D4E", maroon: "#7A1F2B", mist: "#F5F7FA" }, boxShadow: { soft: "0 8px 30px rgba(20,45,78,.06)" } } },
  plugins: []
};
export default config;
