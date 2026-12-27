/*! Livra.me · JeanCarloEM.com · https://github.com/livra-me/livra.me · MPL-2.0 · FT-027 W2 */
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const pasta=process.env.LIVRA_CANDIDATO
if(!pasta)throw Error('Informe a pasta local do ZIP extraído em LIVRA_CANDIDATO')
const arquivo=nome=>resolve(pasta,nome)
const {criarWasm}=await import(/* @vite-ignore */pathToFileURL(arquivo('motor.js')).href)
const motor=criarWasm(new WebAssembly.Module(readFileSync(arquivo('motor.wasm'))))
export const {campos,independentes,validar,ler,faixa,taxa,prazo,duracao,projetar,evoluir,
  mensal,longevidade,fechar}=motor
