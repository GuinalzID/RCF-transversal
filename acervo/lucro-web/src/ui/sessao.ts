/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/lucrodebordo · FT-085 · RCF.md
 */
import {loadMaintenanceEditor} from './rascunho'
import type {CalculationDocument} from '../calculation-file'
import type {Allocation} from './leitura'

/** Com acesso livre o acervo mantém exatamente as chaves do produto anterior. */
let prefix=''
export let legacy:ReturnType<typeof loadMaintenanceEditor>
export let legacyId=''
/** Executado após o aceite. Não abrir acervo anônimo em sessão autenticada. */
export function escopo(id:string){prefix=id?'planejador:'+id+':':''}
export function iniciarManutencao(doc:CalculationDocument){
  legacyId=prefix?'':doc.calculationId
  legacy=prefix?{draft:doc.inputs.maintenance,stored:undefined,notice:''}:loadMaintenanceEditor(doc.inputs.maintenance)
  doc.inputs.maintenance=legacy.draft
}
export const catalog:Storage & {keys:()=>string[]}={
  get length(){return this.keys().length},
  keys:()=>Object.keys(localStorage).filter(k=>k.startsWith(prefix)),
  getItem:key=>localStorage.getItem(prefix+key),
  setItem:(key,value)=>localStorage.setItem(prefix+key,value),
  removeItem:key=>localStorage.removeItem(prefix+key),
  key(index){return this.keys()[index]?.slice(prefix.length)??null},
  clear(){throw Error('Limpeza em massa indisponível')}
}

export let allocation:Allocation|undefined
export function setAllocation(next:Allocation|undefined){allocation=next}
