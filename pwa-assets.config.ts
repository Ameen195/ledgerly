import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

/**
 * Generates every PWA icon from one SVG:
 *   npm run generate-pwa-assets
 * Maskable and Apple icons get a charcoal background and padding so the
 * logo stays inside the "safe zone" when the OS crops it into a circle or squircle.
 */
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: {
      ...minimal2023Preset.maskable,
      padding: 0.32,
      resizeOptions: { background: '#0F1113', fit: 'contain' },
    },
    apple: {
      ...minimal2023Preset.apple,
      padding: 0.24,
      resizeOptions: { background: '#0F1113', fit: 'contain' },
    },
  },
  images: ['public/logo.svg'],
})
