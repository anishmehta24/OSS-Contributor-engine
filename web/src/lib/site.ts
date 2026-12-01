/** Site-wide constants, kept out of component files. */

export const REPO_URL = "https://github.com/anishmehta24/OSS-Contributor-engine";

/**
 * Browser UI color (the address bar on mobile). Next's viewport metadata
 * can't read CSS variables, so these are --background from globals.css,
 * converted to hex.
 */
export const THEME_COLOR = {
  light: "#e6e7e9",
  dark: "#141618",
} as const;
