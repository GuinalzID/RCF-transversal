/*! Livra.me · JeanCarloEM.com · https://github.com/livra-me/livra.me · MPL-2.0 · RCF.md FT-005 */
import {acessoWeb} from '../integracoes/politica'
import produto from '../../config/produto.json'

// Os dois modos usam a mesma política e os mesmos destinos da Home.
if(!acessoWeb.assinatura)document.getElementById('nav-planos')!.textContent='Comparar'
if(!produto.compartilhar)document.querySelector('#mais a[href$="#divulgar"]')?.remove()
document.getElementById('nav-conta')!.textContent=acessoWeb.conta?'Conta':'Salvos'

const raiz=document.documentElement.dataset
const seletor=document.querySelector<HTMLSelectElement>('#paleta')
export const escolhaAtiva=!!seletor

// A paleta e o modo são independentes. Mudar um não fixa o padrão do outro.
if(seletor){
  seletor.value=raiz.paleta!
  seletor.onchange=()=>{
    raiz.paleta=seletor.value
    const aviso=document.querySelector<HTMLElement>('.aparencia [role=status]')!
    try{
      localStorage.setItem('livra-paleta',seletor.value)
      aviso.textContent=''
    }catch{aviso.textContent='Armazenamento indisponível. A mudança vale nesta aba.'}
  }
}

/** Aplica o modo ou restaura os dois padrões definidos antes da leitura das preferências. */
export function aplicarTema(valor:string,lembrar:boolean){
  if(!seletor)return ''
  raiz.tema=valor
  if(!lembrar){
    const [paleta,modo]=raiz.padrao!.split(' ')
    seletor.value=raiz.paleta=paleta!
    raiz.tema=modo
  }
  try{
    if(lembrar)localStorage.setItem('livra-tema',valor)
    else{
      localStorage.removeItem('livra-tema')
      localStorage.removeItem('livra-paleta')
    }
    return lembrar?'Tema salvo neste navegador.':'Preferências apagadas.'
  }catch{return 'Armazenamento indisponível. A mudança vale nesta aba.'}
}

/** Mantém a ação e o rótulo do atalho sincronizados com a preferência ativa. */
export function atalhoTema(aplicar:(valor:string)=>void){
  const botao=document.getElementById('tema-rapido')
  if(!botao)return
  const proximo=document.documentElement.dataset.tema==='claro'?'escuro':'claro'
  botao.setAttribute('aria-label','Ativar tema '+proximo)
  botao.onclick=()=>aplicar(proximo)
  return ()=>{botao.onclick=null}
}

/** Deslocamento curto para alvos criados após a navegação. Saltos longos são imediatos. */
export function revelar(alvo:HTMLElement){
  alvo.focus({preventScroll:true})
  const perto=Math.abs(alvo.getBoundingClientRect().top)<innerHeight
  alvo.scrollIntoView({block:'start',behavior:perto&&matchMedia('(prefers-reduced-motion:no-preference)').matches?'smooth':'instant'})
}

const menu=document.querySelector<HTMLDialogElement>('#mais')!
const abrir=document.getElementById('abrir-menu')!
export function abrirMenu(){
  if(menu.open)return
  menu.showModal()
  menu.querySelector('.destinos')!.scrollTop=0
  abrir.setAttribute('aria-expanded','true')
}
abrir.onclick=abrirMenu
menu.querySelector('button')!.onclick=()=>menu.close()
menu.addEventListener('click',e=>{
  if(e.target instanceof Element&&e.target.closest('a'))menu.close()
  else if(e.target===menu){
    const r=menu.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close()
  }
})
menu.addEventListener('close',()=>{
  abrir.setAttribute('aria-expanded','false')
  if(['#menu','#mais'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search)
})
// A dispensa é exclusiva da faixa. O rodapé do menu permanece no próprio diálogo.
/** O aviso temporário pertence exclusivamente à capa do aplicativo. */
function iniciarFaixa(faixa:HTMLElement){
  const chave='livra-aviso-ate',duracao=12*3600000
  let timer:number,local=0
  function exibir(){
    clearTimeout(timer)
    let ate=local
    try{ate=Number(localStorage.getItem(chave))||local}catch{}
    const restante=ate-Date.now()
    faixa.hidden=restante>0&&restante<=duracao
    if(faixa.hidden)timer=window.setTimeout(exibir,restante)
  }
  faixa.querySelector('button')!.onclick=()=>{
    local=Date.now()+duracao
    try{localStorage.setItem(chave,String(local))}catch{}
    exibir()
  }
  window.addEventListener('storage',e=>{if(!e.key||e.key===chave){local=0;exibir()}})
  window.addEventListener('pageshow',exibir)
  document.addEventListener('visibilitychange',exibir)
  exibir()
}
const faixa=document.getElementById('aviso-topo')
if(faixa)iniciarFaixa(faixa)

// O nome acessível continua disponível mesmo quando a dica visual foi dispensada.
for(const el of document.querySelectorAll<HTMLElement>('.atalhos [aria-label],#aviso-topo button')){
  const ocultar=()=>el.removeAttribute('data-dica')
  const mostrar=()=>el.setAttribute('data-dica','')
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')mostrar()})
  el.addEventListener('pointerleave',ocultar)
  el.addEventListener('focus',()=>{if(el.matches(':focus-visible'))mostrar()})
  el.addEventListener('blur',ocultar)
  el.addEventListener('click',ocultar)
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')document.querySelectorAll('[data-dica]').forEach(el=>el.removeAttribute('data-dica'))
})
