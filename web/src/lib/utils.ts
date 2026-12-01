import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Teach tailwind-merge the theme values added in globals.css. Without this
// it reads `text-code` as a text color and drops a real color next to it.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["3xs", "2xs", "code"],
      leading: ["display", "heading"],
      shadow: ["module", "recess"],
      "drop-shadow": ["ticket"],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
