import typography from "@tailwindcss/typography";

/** @type {import("tailwindcss").Config} */
export default {
  content: [
    "./src/**/*.{astro,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        hand: ['"MyHand"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        folder: {
          front: "#e0c2ac",
          back: "#c9a58b",
          hover: "#d5b39b",
        },
      },
      spacing: {
        "1/4.5": "12%",
        "1/4.6": "8%",
        "1/4.7": "5%",
        "1/2.5": "60%",
        "2/4.5": "55%",
        "2/3.5": "75%",
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' },
        },
      },
      animation: {
        float: 'float 5s ease-in-out infinite',
      },
    },
  },
  plugins: [
    typography,
    function ({ addUtilities }) {
      addUtilities({
        '.user-select-none': {
          '-webkit-user-select': 'none',
          '-moz-user-select': 'none',
          '-ms-user-select': 'none',
          'user-select': 'none',
        },
      });
    },
  ],
};
