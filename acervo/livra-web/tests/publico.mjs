/*! Livra.me · JeanCarloEM.com · https://github.com/livra-me/livra.me · MPL-2.0 · RCF.md FT-005 */
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import {readFileSync,readdirSync} from 'node:fs'
import {registrosPrivados} from './privacidade.mjs'
import {paridade} from './paridade.mjs'
import {experienciaPublica} from './publicacoes.mjs'
import {verificarPaleta,padrao,alternado} from './tema.mjs'
import {medirAbertura} from './abertura.mjs'
import assert from 'node:assert/strict'

/** Confere a revisão efetivamente carregada e usa somente dados sintéticos. */
const online=process.argv.includes('--online')
const pacote=process.argv.includes('--pacote')
assert(!(online&&pacote))
const servidor=online||pacote?null:await preview({preview:{host:'127.0.0.1',port:4196,strictPort:true}})
const base=pacote?'https://localhost/':servidor?.resolvedUrls.local[0]??'https://www.livra.me/'

/** M1 e M3. Só nomes efetivos do build entram na origem local, inclusive na aba de leitura. */
function arquivosLocais(){
  const arquivos=new Map()
  for(const item of readdirSync('dist/web',{recursive:true,withFileTypes:true})){
    assert(!item.isSymbolicLink())
    if(!item.isFile())continue
    const path=(item.parentPath+'/'+item.name).replaceAll('\\','/')
    const url=base+path.slice('dist/web/'.length)
    arquivos.set(url,path)
    if(item.name==='index.html')arquivos.set(url.slice(0,-item.name.length),path)
  }
  return arquivos
}
let browser
try{
  browser=await chromium.launch({channel:'chrome'})
  if(servidor)await medirAbertura(browser,base)
  const p=await browser.newPage({viewport:{width:390,height:844},offline:pacote})
  p.setDefaultTimeout(15000)
  const falhas=[],pedidos=[]
  p.on('pageerror',e=>falhas.push(e.message))
  p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)falhas.push(r.status()+' '+new URL(r.url()).pathname)})
  const arquivos=pacote?arquivosLocais():null
  const alvo=pacote?p.context():p
  await alvo.route('**/*',r=>{
    const url=r.request().url()
    pedidos.push(url)
    if(arquivos){
      const path=arquivos.get(url)
      if(path&&r.request().method()==='GET')return r.fulfill({path})
      falhas.push(url)
      return r.abort()
    }
    return url.startsWith(base)&&r.request().method()==='GET'?r.continue():r.abort()
  })
  if(servidor){
    // O Chrome pode promover HTTP antes da primeira requisição (HSTS).
    // Exercita a condição HTTP do script compilado com uma localização controlada.
    const aba=await browser.newPage()
    const trecho=readFileSync('dist/web/index.html','utf8').match(/<script>([\s\S]+?)<\/script>/)[1]
    for(const hostname of ['livra.me','www.livra.me','localhost']){
      const destino=await aba.evaluate(([script,hostname])=>{
        let url=null
        Function('location',script)({protocol:'http:',hostname,pathname:'/ajuda/',search:'?teste=1',hash:'#xmf',replace:x=>url=x})
        return url
      },[trecho,hostname])
      assert.equal(destino,hostname==='localhost'?null:'https://www.livra.me/ajuda/?teste=1#xmf')
    }
    await aba.close()
  }
  const inicial=await p.goto(base+'#xmf')
  assert.equal(inicial.status(),200)
  if(pacote)assert.equal(await p.evaluate(()=>navigator.onLine),false)
  const modulo=readFileSync('dist/web/index.html','utf8').match(/src="(\/assets\/index-[\w-]+\.js)"/)[1]
  assert.equal(await p.locator('script[type=module][src]').first().getAttribute('src'),modulo)
  await verificarPaleta(p,padrao.modo)
  await p.locator('#rentabilidade').click()
  await paridade(p,await p.locator('#rentabilidade').getAttribute('data-valor'))
  await p.locator('#taxa-manual').click()
  await p.locator('#inflacao>summary').click()
  await p.getByLabel('Origem da inflação').selectOption('manual')
  for(const [campo,v] of Object.entries({pm:100,nm:12,i:0,pi:0}))await p.fill('input[name='+campo+']',String(v))
  await p.getByRole('button',{name:'Calcular meu plano',exact:true}).click()
  const saldo=await p.locator('#resposta strong').first().innerText()
  assert.match(saldo,/1\.200,00/)
  assert.equal(await p.getByRole('button',{name:/Google|Verificar assinatura/}).count(),0)
  assert.equal(pedidos.some(u=>/firebase|identitytoolkit|\/direitos|relatorio-|\/v1\/produtos\//i.test(u)),false)
  assert.deepEqual(await p.evaluate(registrosPrivados),[[],0,''])
  await experienciaPublica(p,base,saldo)
  // U9–10. A identificação e a consulta devem existir até no pacote desconectado.
  await p.goto(base+'#sobre')
  await verificarPaleta(p,alternado)
  const sobre=p.locator('#sobre')
  assert.match(await sobre.innerText(),/profissional certificado pela ANBIMA desenvolve e mantém/)
  const selo=sobre.getByRole('img',{name:'CPA — Certificado Profissional Anbima'})
  await selo.scrollIntoViewIfNeeded()
  assert.equal(await selo.getAttribute('loading'),'lazy')
  assert(await selo.evaluate(async img=>{
    await img.decode()
    return img.naturalWidth===100 && img.naturalHeight===100 &&
      new URL(img.src).origin===location.origin && img.getBoundingClientRect().width===100
  }))
  const consulta=sobre.getByRole('link',{name:'Consultar certificação na ANBIMA (nova aba)'})
  await consulta.waitFor()
  const destino=await consulta.getAttribute('href')
  assert.equal(destino,'https://anbimaedu.com.br/consulta-certificado?idCertificado=44283596-9957-41ea-9b09-07396d7808c3')
  assert(!/(?:\d[. -]?){11}/.test((await sobre.innerHTML()).replace(destino,'')),'Documento em Sobre')
  assert.equal(await consulta.getAttribute('target'),'_blank')
  assert.equal(await consulta.getAttribute('rel'),'noopener noreferrer')
  assert.equal(await sobre.locator('input,form,iframe,script').count(),0)
  assert(!pedidos.some(url=>url.includes('anbimaedu.com.br')))
  // A troca por teclado se reflete nas leituras, inclusive no pacote offline.
  if(padrao.permitirEscolha){
    const outra=padrao.paleta==='original'?'indigo':'original'
    await p.locator('#abrir-menu').click()
    const paleta=p.getByRole('combobox',{name:'Paleta',exact:true})
    await paleta.press(outra==='original'?'End':'Home')
    assert.equal(await paleta.inputValue(),outra)
    await verificarPaleta(p,alternado,outra)
    await p.keyboard.press('Escape')
    await p.goto(base+'ajuda/primeira-meta/')
    await verificarPaleta(p,alternado,outra)
    await p.locator('#abrir-menu').click()
    await p.locator('#paleta').selectOption(padrao.paleta)
    await verificarPaleta(p,alternado)
    await p.goto(base+'#ajustes')
    await p.getByRole('button',{name:'Remover preferências'}).click()
    await verificarPaleta(p,padrao.modo)
  }else assert.equal(await p.locator('#paleta,#tema-rapido,#ajustes button').count(),0)
  if(pacote)assert(pedidos.some(url=>url.includes('/assets/calculo.worker-')))
  assert.deepEqual(falhas,[])
  console.log(base,modulo,saldo,'· cálculo anônimo confirmado')
}finally{
  await browser?.close()
  await servidor?.close()
}
