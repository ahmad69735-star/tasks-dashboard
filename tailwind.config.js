/**
 * Tailwind CSS configuration file.  This tells Tailwind where to look for
 * your HTML and JS/TS files so it can generate just the classes you use.
 */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};