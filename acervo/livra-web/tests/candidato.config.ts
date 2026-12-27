/*! Livra.me · JeanCarloEM.com · https://github.com/livra-me/livra.me · MPL-2.0 · FT-027 W2 */
import {defineConfig} from 'vitest/config'
import {fileURLToPath} from 'node:url'

// Somente para comparação isolada. A configuração normal continua seguindo o pin de produção.
export default defineConfig({
  resolve:{alias:{'@livra-me/core':fileURLToPath(new URL('./candidato.mjs',import.meta.url))}},
  test:{include:['tests/**/*.test.ts'],testTimeout:30000}
})
