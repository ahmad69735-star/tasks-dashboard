/**
 * PostCSS configuration.  Tailwind CSS uses PostCSS under the hood, so
 * this file ensures that Tailwind gets processed when you run `npm run dev`
 * or build your project.
 */
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};