// MapLibre hands parts of its own source code to a background worker, where the helper functions that
// Babel adds don't exist. Its file is already built for browsers, so it goes through untouched.
// (A function, because Metro also reads this file once without a file name.)
const isMapLibre = (filename) => /[\\/]maplibre-gl[\\/]dist[\\/]/.test(filename ?? '');

module.exports = { overrides: [{ exclude: isMapLibre, presets: ['babel-preset-expo'] }] };
