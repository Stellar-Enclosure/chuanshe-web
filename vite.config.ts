import react from '@vitejs/plugin-react'
import { defineStellarViteConfig } from '@stellar-enclosure/stellar-enclosure-web-shared/vite-plugin'
import { defineConfig, mergeConfig } from 'vitest/config'

const baseStellarConfig = defineStellarViteConfig({
  appCode: 'chuanshe',
  port: 18156,
  reactPlugin: react(),
  setupFiles: './src/test/setup.ts',
})

export default defineConfig((env) =>
  mergeConfig(baseStellarConfig(env), {
    test: {
      server: {
        deps: {
          inline: ['@stellar-enclosure/stellar-enclosure-web-shared'],
        },
      },
    },
  }),
)
