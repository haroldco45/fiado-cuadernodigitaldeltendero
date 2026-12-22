/* Fiado — prueba de 15 días y activación anual. Vibras Positivas HM.
   Aquí solo va la clave PÚBLICA (sirve para comprobar códigos, no para crearlos).
   La clave maestra que los crea NUNCA se sube a este repositorio. */
"use strict";
const LIC = (function(){
  const PUB='BE0V0QF9sZBzVMzbKRAPfqbL_vigZmhK7KAz1fYnVhMOAkISx3nqKTeguDRNI9Qbz-_7tH0k4emhYc_ddiiCAbM';
  const DIAS_PRUEBA=15, WA='573117700431', LS='fiado_lic', PRECIO='$120.000';
  const ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let L=null, licOk=false;

  const hoyCO = d => (d||new Date()).toLocaleDateString('en-CA',{timeZone:'America/Bogota'});
  const num = s => { const [a,m,d]=s.split('-').map(Number); return Date.UTC(a,m-1,d)/86400000; };
  const bonita = s => new Date(s+'T12:00:00Z').toLocaleDateString('es-CO',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'});
  const hoy = () => { const h=hoyCO(); return L.visto && L.visto>h ? L.visto : h; };
  const equipoTxt = () => L.equipo.slice(0,4)+'-'+L.equipo.slice(4);
  function b64u(s){ return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)); }
  function b32(s){ let v=0,b=0; const o=[]; for(const ch of s){ v=(v<<5)|ABC.indexOf(ch); b+=5; if(b>=8){ b-=8; o.push((v>>b)&255); v&=(1<<b)-1; } } return Uint8Array.from(o); }

  async function comprobar(texto){
    const m=String(texto||'').toUpperCase().replace(/\s+/g,'').match(/FIADO-(\d{8})-([A-Z2-7]{103})/);
    if(!m) return null;
    const k=await crypto.subtle.importKey('raw',b64u(PUB),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    const ok=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k,b32(m[2]),new TextEncoder().encode('FIADO|'+L.equipo+'|'+m[1]));
    return ok ? {codigo:m[0], vence:m[1].slice(0,4)+'-'+m[1].slice(4,6)+'-'+m[1].slice(6)} : false;
  }
  async function guardar(){ try{ localStorage.setItem(LS,JSON.stringify(L)); }catch(e){} await put('config',Object.assign({},L,{k:'lic'})); }

  function estado(){
    const h=num(hoy());
    if(licOk && num(L.vence)>=h) return {tipo:'activa',dias:num(L.vence)-h,vence:L.vence};
    const quedan=DIAS_PRUEBA-(h-num(L.inicio));
    if(quedan>0) return {tipo:'prueba',dias:quedan};
    return {tipo:licOk?'vencida':'terminada',dias:0};
  }

  async function iniciar(){
    let a=await getOne('config','lic'), b=null;
    try{ b=JSON.parse(localStorage.getItem(LS)||'null'); }catch(e){}
    L=a||b||{};
    if(a&&b&&b.inicio&&b.inicio<a.inicio) L.inicio=b.inicio;
    if(!L.equipo) L.equipo=[...crypto.getRandomValues(new Uint8Array(8))].map(n=>ABC[n&31]).join('');
    if(!L.inicio) L.inicio=hoyCO();
    if(L.codigo){ try{ const r=await comprobar(L.codigo); licOk=!!r; if(r) L.vence=r.vence; }catch(e){ console.error(e); } }
    await revisar();
    fechaReal();
    document.addEventListener('visibilitychange',()=>{ if(!document.hidden) revisar(); });
  }
  async function revisar(){ L.visto=hoy(); await guardar(); pintar(); }
  /* Con internet se toma la fecha del servidor, por si el reloj del celular está mal */
  async function fechaReal(){
    try{
      const r=await fetch('./licencia.js',{method:'HEAD',cache:'no-store'}), d=r.headers.get('date');
      if(!d) return;
      const s=hoyCO(new Date(d));
      if(L.inicio>s) L.inicio=s;
      L.visto=s; await guardar(); pintar();
    }catch(e){}
  }

  function pintar(){
    const e=estado(), tira=document.getElementById('licTira'), muro=document.getElementById('licMuro');
    const cerrado=e.tipo==='vencida'||e.tipo==='terminada';
    const dias=e.dias===1?'1 día':e.dias+' días';
    if(e.tipo==='prueba'){
      tira.innerHTML='<span>Prueba gratis: '+(e.dias===1?'te queda ':'te quedan ')+'<b>'+dias+'</b></span><button onclick="LIC.abrir()">Activar</button>'; tira.hidden=false;
    }else if(e.tipo==='activa'&&e.dias<=30){
      tira.innerHTML='<span>'+(e.dias===0?'Tu licencia vence <b>hoy</b>':'Tu licencia vence en <b>'+dias+'</b>')+'</span><button onclick="LIC.abrir()">Renovar</button>'; tira.hidden=false;
    }else tira.hidden=true;
    if(cerrado && muro.hidden){
      muro.innerHTML='<div class="licCaja"><h2>'+(e.tipo==='vencida'?'Tu licencia de un año se venció':'Se terminaron tus 15 días de prueba')+'</h2>'+
        '<p>Tus clientes y tus cuentas siguen guardados en este celular. Con el código de activación los vuelves a ver de una vez.</p>'+
        '<p><b>'+PRECIO+' por un año.</b></p>'+
        '<button class="btn btn-green" onclick="LIC.abrir()">'+(e.tipo==='vencida'?'Renovar por un año':'Activar por un año')+'</button>'+
        '<button class="btn btn-ghost" onclick="abrirRespaldo()">Sacar copia de mis datos</button>'+
        '<small>Vibras Positivas HM · WhatsApp 311 770 0431</small></div>';
    }
    muro.hidden=!cerrado;
    document.body.style.overflow=cerrado?'hidden':'';
  }

  function resumen(){
    const e=estado();
    if(e.tipo==='activa') return 'Activada hasta el <b>'+bonita(e.vence)+'</b>';
    if(e.tipo==='prueba') return 'Prueba gratis: '+(e.dias===1?'te queda <b>1 día</b>':'te quedan <b>'+e.dias+' días</b>');
    return e.tipo==='vencida'?'Licencia vencida':'Prueba terminada';
  }
  function abrir(){
    const ren=!!L.codigo&&licOk;
    openModal('<h2>'+(ren?'Renovar Fiado':'Activar Fiado por un año')+'</h2><p>'+resumen()+'</p><p><b>Valor: '+PRECIO+' por un año.</b></p>'+
      '<h4>1. Pide tu código</h4><p>El código sirve solo para este equipo:</p><div class="licEq">'+equipoTxt()+'</div>'+
      '<button class="btn btn-wa" id="licWa">Pedir código por WhatsApp</button>'+
      '<h4>2. Pega el código que te llegó</h4><textarea class="f" id="licCod" rows="4" placeholder="Pega aquí el mensaje completo" autocapitalize="off" spellcheck="false"></textarea>'+
      '<p id="licErr" role="alert" style="color:var(--red)"></p><button class="btn btn-green" id="licOk">Activar</button>'+
      '<div style="height:8px"></div><button class="btn btn-ghost" onclick="closeModal()">Cerrar</button>');
    document.getElementById('licWa').onclick=()=>{
      const t='Hola, quiero '+(ren?'renovar':'activar')+' Fiado por un año ('+PRECIO+').\nTienda: '+(CFG.tienda||'')+(CFG.tendero?'\nNombre: '+CFG.tendero:'')+'\nEquipo: '+equipoTxt()+'\nApp: '+location.origin+location.pathname.replace(/index\.html$/,'');
      window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(t),'_blank');
    };
    document.getElementById('licOk').onclick=async()=>{
      const err=document.getElementById('licErr'); err.textContent='';
      let r; try{ r=await comprobar(document.getElementById('licCod').value); }catch(x){ err.textContent='Este navegador no pudo comprobar el código. Abre la app en Chrome o Safari actualizado.'; return; }
      if(r===null){ err.textContent='No encuentro el código completo. Copia el mensaje entero de WhatsApp y pégalo otra vez.'; return; }
      if(!r){ err.textContent='Este código no es para este equipo. Tu equipo es '+equipoTxt()+'.'; return; }
      if(num(r.vence)<num(hoy())){ err.textContent='Este código ya se venció. Pide uno nuevo por WhatsApp.'; return; }
      L.codigo=r.codigo; L.vence=r.vence; licOk=true;
      await guardar(); pintar(); closeModal(); toast('Fiado activado hasta el '+bonita(r.vence));
    };
  }
  /* El respaldo recuerda desde cuándo corre la prueba */
  async function restaurar(inicio){ if(/^\d{4}-\d\d-\d\d$/.test(inicio||'') && inicio<L.inicio){ L.inicio=inicio; await guardar(); pintar(); } }
  return {iniciar,abrir,resumen,restaurar,inicio:()=>L&&L.inicio};
})();
window.LIC=LIC;
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
