import {fileURLToPath} from 'node:url'
import pin from './config/core.json'
import tema from './config/tema.json'
// Livra.me | Código próprio MPL-2.0 | RCF.md | FT-005
import { defineConfig } from 'vite'
import {acessoWeb} from './src/integracoes/politica'
import {validarCatalogo,produtos} from './src/integracoes/rentabilidade'
import {aparencia} from './scripts/tema.mts'
validarCatalogo(produtos)

export default defineConfig({
  plugins:[aparencia(tema)],
  resolve:{alias:{
    '@livra-me/core':fileURLToPath(new URL('./.ia.rules/cache/core/v'+pin.versao+'/livra.js',import.meta.url))}},

  define:{'import.meta.env.LIVRA_CONTA':JSON.stringify(acessoWeb.conta)},
  root: 'src/web',
  base: '/',
  publicDir: 'public',
  worker: { format: 'es' },
  build: { rollupOptions:{output:{banner:'/*! Livra.me · JeanCarloEM.com · github.com/livra-me/livra.me · MPL-2.0 · RCF.md FT-005 */'}}, outDir: '../../dist/web', emptyOutDir: true, assetsInlineLimit: 0 },
  server: { host: '127.0.0.1', fs: { allow: ['..', '../../config', '../../node_modules', '../../.ia.rules/cache/core'] } }
})
