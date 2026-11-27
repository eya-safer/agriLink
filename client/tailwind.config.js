/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        forest: "#214E34",
        primary: "#3D7A50",
        soft: "#EAF3E8",
        olive: "#87965A",
        beige: "#F6F4EC",
        ink: "#26332B",
        muted: "#8B938D"
      },
      fontFamily: { sans: ["Manrope", "sans-serif"] }
    }
  },
  plugins: []
};
