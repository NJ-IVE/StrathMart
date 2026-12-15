/** @type {import('tailwindcss').Config} */
// StrathMart visual system, modelled on Njia's v7 look (cream paper, dark ink,
// one bright sticker colour, display type and hand-drawn marks) with
// StrathMart's own colours: deep navy ink and marigold.
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        cream: '#F4F1E6',
        card: '#FFFFFF',
        soft: '#ECE7D4',
        ground: '#E9E5D6',
        ink: '#0F1D33',
        muted: '#565B68',
        line: 'rgba(15, 29, 51, 0.15)',
        accent: { DEFAULT: '#F2B230', deep: '#E09E12' },
        mint: '#D9EBDC',
        paleyellow: '#F7EEB0',
        warm: '#D2603A',
        caution: { DEFAULT: '#A85A11', text: '#7A4108' },
        danger: { DEFAULT: '#B42318', soft: '#FCE8E6' },
        success: '#1F5C32',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans Variable"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque Variable"', '"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '26px',
      },
      boxShadow: {
        float: '0 10px 30px -12px rgba(15, 29, 51, 0.16)',
      },
    },
  },
  plugins: [],
}
