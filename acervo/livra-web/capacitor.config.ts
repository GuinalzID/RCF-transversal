/*! Livra.me · JeanCarloEM.com · https://github.com/livra-me/livra.me · MPL-2.0 · RCF.md FT-005 */
import type {CapacitorConfig} from '@capacitor/cli'
/** Identificador de desenvolvimento. A publicação requer identidade e assinatura homologadas. */
const candidato:CapacitorConfig={
  appId:'me.livra.estudo',
  appName:'Livra.me',
  webDir:'dist/web',
  android:{path:'mobile/android',allowMixedContent:false,webContentsDebuggingEnabled:false},
  server:{androidScheme:'https',cleartext:false}
}
export default candidato
