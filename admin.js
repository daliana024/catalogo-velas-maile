'use strict';
const el=id=>document.getElementById(id),panel=el('editor'),precio=el('precio'),titulo=el('titulo');
const listaProductos=el('listaProductos'), aviso=el('aviso'), estado=el('estado');
const loginPanel=el('loginPanel'),adminPanel=el('adminPanel'),loginForm=el('loginForm'),mensajeLogin=el('mensajeLogin');
const borrar=el('borrar'),guardar=el('guardarProducto');
el('cajas').append(el('selectorEmpaque'));
const fmt=n=>n.replace(/\D/g,'').replace(/^0+(?=\d)/,'').replace(/\B(?=(\d{3})+(?!\d))/g,'.');
precio.oninput=e=>{
 if(e.isComposing)return;
 const d=precio.value.slice(precio.selectionStart).replace(/\D/g,'').length;
 precio.value=fmt(precio.value);
 let i=precio.value.length;
 for(let n=0;n<d&&i;){if(/\d/.test(precio.value[--i]))n++}
 precio.setSelectionRange(i,i);
};
precio.onbeforeinput=e=>{
 const i=precio.selectionStart;
 if(i!==precio.selectionEnd)return;
 if(e.inputType==='deleteContentBackward'&&precio.value[i-1]==='.')precio.setSelectionRange(i-2,i);
 if(e.inputType==='deleteContentForward'&&precio.value[i]==='.')precio.setSelectionRange(i,i+2);
};
precio.onpaste=e=>{
 const v=e.clipboardData.getData('text').trim();
 if(/,\d{1,2}$/.test(v)){e.preventDefault();precio.setRangeText(v.split(',')[0],precio.selectionStart,precio.selectionEnd,'end');precio.oninput(e)}
};
let c,p,enc;
const marco=el('marco'),imagen=el('muestra'),ventana=el('recorte'),z=el('zoom'),g=el('giro');
let v,inicio,fin,base,cuarto;
const dedos=new Map(),rad=Math.PI/180,lim=(a,b)=>Math.max(-b,Math.min(b,a));
let historial=[],original,pendiente;
const copia=()=>({...v,cuarto});
function registrarPaso(u=copia()){
 historial.push(u);if(historial.length>50)historial.shift();el('atras').disabled=false
}
function restaurar(u){cuarto=u.cuarto;v={...u};dibujar()}
el('atras').onclick=()=>{if(historial.length)restaurar(historial.pop());el('atras').disabled=!historial.length};

for(const id of ['zoom','giro','horizontal','vertical']){
 const slider=el(id);
 let tactil=false;
 slider.addEventListener('pointerdown',()=>{pendiente=copia();tactil=true});
 for(const tipo of ['pointerup','pointercancel','blur','keydown'])slider.addEventListener(tipo,()=>tactil=false);
 slider.addEventListener('input',()=>{
   if(!tactil)return;
   const centro=id==='zoom'?100:0;
   const margen=id==='zoom'?5:id==='giro'?1.5:2;
   if(Math.abs(Number(slider.value)-centro)<=margen)slider.value=centro;
 },true);
 slider.addEventListener('input',()=>{if(pendiente!==false){registrarPaso(pendiente||copia());pendiente=false}},true);
 slider.addEventListener('change',()=>{pendiente=null;dibujar()});
 slider.onblur=()=>pendiente=null;
}
function moverEje(eje,valor){
 const a=v.a*rad,c=Math.cos(a),s=Math.sin(a),l=Math.abs(c)+Math.abs(s);
 v[eje]=valor/100;
 const k=Math.max((l+2*Math.abs(c*v.x+s*v.y))/v.w,(l+2*Math.abs(-s*v.x+c*v.y))/v.h);
 v.k=Math.min(4,Math.max(v.k,k));dibujar()
}
el('horizontal').oninput=e=>moverEje('x',+e.target.value);
el('vertical').oninput=e=>moverEje('y',+e.target.value);
function dibujar(mover=true){

 const co=Math.cos(v.a*rad),si=Math.sin(v.a*rad),lado=Math.abs(co)+Math.abs(si);
 v.k=Math.max(lado,Math.min(4,v.k));
 const x=lim(co*v.x+si*v.y,Math.max(0,(v.w*v.k-lado)/2)),y=lim(-si*v.x+co*v.y,Math.max(0,(v.h*v.k-lado)/2));
 v.x=x*co-y*si;v.y=x*si+y*co;
 pintar(imagen,v);
 for(const [id,out,t] of [['horizontal','hx',v.x],['vertical','vy',v.y]]){
 const n=Number((100*t).toFixed(1));el(id).min=Math.min(-50,n);el(id).max=Math.max(50,n);el(id).value=n;
 el(out).textContent=(n>0?'+':'')+n.toLocaleString('es-CO')+'%';
 }
 z.value=Math.round(v.k*100);g.value=v.a-cuarto;
 el('nivel').textContent=Number(v.k.toFixed(2)).toLocaleString('es-CO')+'×';
 el('grados').textContent=Number((v.a-cuarto).toFixed(1))+'°';
 if(!dedos.size&&pendiente!==false&&historial.length&&['x','y','k','a','cuarto'].every(k=>Math.abs(Number(historial.at(-1)[k])-Number(copia()[k]))<1e-8))historial.pop();
 el('atras').disabled=!historial.length;
 clearTimeout(fin);marco.classList.toggle('mov',mover);
 if(mover)fin=setTimeout(()=>marco.classList.remove('mov'),700);
}
function estadoInicial(img){
 const w=img.naturalWidth,h=img.naturalHeight,m=Math.min(w,h)||1;
 const f=fotos[seleccion],k=Math.min(3,Math.max(1,Number(f.url.split('#maile-z=')[1]) / 100 || 1));
 return {w:w/m,h:h/m,x:(.5-(f.px??50)/100)*(w/m*k-1),y:(.5-(f.py??50)/100)*(h/m*k-1),a:0,k};
}
el('foto').outerHTML='<div style="overflow:hidden;border-radius:18px;flex:none;width:110px;height:110px"><img id="foto" alt="Portada"></div>';
function abrirFoto(){
 if(!el('foto').naturalWidth||!el('foto').complete)return;
 v=enc?.w?{...enc}:estadoInicial(el('foto'));
 cuarto=Math.round(v.a/90)*90;
 imagen.src=el('foto').src;
 original=copia();historial=[];pendiente=null;el('atras').disabled=true;

 abrirPanel(ventana);ventana.scrollTop=0;dibujar(false)
}
el('ajustar').onclick=el('foto').onclick=abrirFoto;

ventana.onclose=()=>{cancelAnimationFrame(cuadro);cuadro=0;dedos.clear()};
el('listo').onclick=()=>{modificado=true;enc={...v};fotos[seleccion].enc=enc;pintar(gal.children[seleccion].querySelector("img"),enc);pintar(el('foto'),enc);ocultarPanel(ventana)};
el('rest').onclick=()=>{registrarPaso();restaurar(original)};
function cambiar(k,a,origen=v,px=0,py=0,dx=0,dy=0){
 k=Math.min(4,Math.max(k,Math.abs(Math.cos(a*rad))+Math.abs(Math.sin(a*rad))));
 const r=(a-origen.a)*rad,co=Math.cos(r),si=Math.sin(r),x=origen.x-px,y=origen.y-py;
 Object.assign(v,{k,a,x:px+dx+(x*co-y*si)*k/origen.k,y:py+dy+(x*si+y*co)*k/origen.k});
 dibujar()
}
for(const [id,d] of [['izq',-90],['der',90]])el(id).onclick=()=>{registrarPaso();cuarto+=d;cambiar(v.k,v.a+d)};
z.oninput=()=>cambiar(z.value/100,v.a);
g.oninput=()=>cambiar(v.k,cuarto+Number(g.value));


let avisoBorde,movido,previo,rectFoto,cuadro=0,anguloPrevio,giroTotal;
function medir(){
 const [a,b=a]=dedos.values();
 return {x:((a.x+b.x)/2-rectFoto.left)/rectFoto.width-.5,
         y:((a.y+b.y)/2-rectFoto.top)/rectFoto.width-.5,
         d:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y)),
         a:Math.atan2(b.y-a.y,b.x-a.x)/rad};
}
function anclar(){
 rectFoto=marco.getBoundingClientRect();
 inicio=medir();base={...v};anguloPrevio=inicio.a;giroTotal=0;
}
function desplazarFoto(){
 cuadro=0;
 if(!dedos.size||!ventana.open)return;
 const b=medir(),dx=b.x-inicio.x,dy=b.y-inicio.y;
 if(dedos.size===1){
    const distancia=Math.hypot(dx,dy)*rectFoto.width;
    if(!movido&&distancia<1.5)return;
    // Al llegar al borde, invertir la dirección debe surtir efecto enseguida.
    movido=true;
    v.x+=dx;v.y+=dy;
    inicio=b;
    dibujar();
    if(Math.abs(v.x-base.x)<.001&&Math.abs(v.y-base.y)<.001&&distancia>2){
        marco.classList.add('limite');
        clearTimeout(avisoBorde);
        avisoBorde=setTimeout(()=>marco.classList.remove('limite'),1500);
    }
    return;
 }
 giroTotal+=(b.a-anguloPrevio+540)%360-180;
 anguloPrevio=b.a;
 const giro=Math.sign(giroTotal)*Math.max(0,Math.abs(giroTotal)-6);
 const a=base.a+giro;
 cuarto=Math.round(a/90)*90;
 const escala=base.k*b.d/inicio.d;
 cambiar(escala,a,base,inicio.x,inicio.y,dx,dy);
}
function completarMovimiento(){
 if(!cuadro)return;
 cancelAnimationFrame(cuadro);
 desplazarFoto();
}
marco.onpointerdown=e=>{
 if(dedos.size>=2||e.button!==0)return;
 completarMovimiento();
 if(!dedos.size){
    previo=copia();marco.classList.remove("limite");
 }
 try{marco.setPointerCapture(e.pointerId)}catch{}
 dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});
 movido=dedos.size>1;
 anclar();
};
marco.onpointermove=e=>{
 if(!dedos.has(e.pointerId))return;
 dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(!cuadro)cuadro=requestAnimationFrame(desplazarFoto);
};
marco.onpointerup=marco.onpointercancel=marco.onlostpointercapture=e=>{
 if(!dedos.has(e.pointerId))return;
 completarMovimiento();
 dedos.delete(e.pointerId);
 if(dedos.size){anclar();movido=true;return}
 if(movido&&previo&&['x','y','k','a'].some(k=>Math.abs(v[k]-previo[k])>1e-8))registrarPaso(previo);

};
titulo.oninput=()=>el('nom').textContent=titulo.value;
const opciones=[...panel.querySelectorAll('[data-valor]')];
function actualizar(){
 for(const b of opciones)b.setAttribute('aria-pressed',b.classList.contains('seleccionada'));
 el('cuenta').textContent=panel.querySelectorAll('.opcion-categoria.seleccionada').length+' seleccionadas';
}
for(const b of opciones)b.onclick=()=>{
 if(b.matches('.opcion-empaque'))panel.querySelectorAll('.opcion-empaque').forEach(x=>x.classList.toggle('seleccionada',x===b));
 else b.classList.toggle('seleccionada');
 actualizar()
};
const form=el('productoForm'),foto=el('foto'),port=form.querySelector('.port');
port.insertAdjacentHTML('beforebegin','<button type="button" id="elegir"><svg width="38" height="38" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="8" width="26" height="20" rx="5"/><circle cx="16" cy="18" r="5"/><path d="M10 8l2-4h8l2 4"/></svg><span>Agregar fotos<small>La primera será la portada</small></span></button><input hidden type="file" multiple id="archivos" accept="image/jpeg,image/png,image/webp">');
port.insertAdjacentHTML('afterend','<div id="galeria"></div>');
const picker=el('archivos'),gal=el('galeria'),bot=el('elegir');
let fotos=[];
const acciones=document.createElement('div');
acciones.id='accionesFotos';gal.after(acciones);
function elegirFotos(){picker.click()}
bot.onclick=elegirFotos;
// El evento cancel del selector de archivos también llega al diálogo padre.
picker.addEventListener('cancel',e=>e.stopPropagation());
let seleccion=0;
function mostrarFotos(i=0){
 seleccion=i;
 gal.replaceChildren();acciones.replaceChildren();port.hidden=!fotos.length;bot.hidden=!!fotos.length;
 const actual=fotos[i];
 enc=actual?.enc;
 if(!actual){foto.onload=null;foto.removeAttribute('src');return}
 port.querySelector('small').textContent=i===0?'PORTADA':'FOTO '+(i+1)+' DE '+fotos.length;
 foto.onload=()=>{
    if(fotos[seleccion]!==actual)return;
    if(!enc)enc=estadoInicial(foto);
    pintar(foto,enc);
    estado.textContent='';
 };
 foto.src=sinMarco(actual.url);
 fotos.forEach((f,j)=>{
    const b=document.createElement('button');
    b.type='button';
    b.setAttribute('aria-pressed',String(j===i));
    b.setAttribute('aria-label',j?'Seleccionar foto '+(j+1):'Seleccionar portada');
    const mini=new Image();
    mini.alt='';mini.src=sinMarco(f.url);
    b.append(mini);
    if(f.enc)pintar(mini,f.enc);
    b.onclick=()=>{
        const x=gal.scrollLeft;
        mostrarFotos(j);
        gal.scrollLeft=x;
        gal.children[j].focus({preventScroll:true});
    };
    gal.append(b);
 });
 const accion=(texto,fn)=>{
    const b=document.createElement('button');
    b.type='button';b.textContent=texto;b.onclick=fn;acciones.append(b);
 };
 accion('Agregar fotos',elegirFotos);
 if(i>0)accion('Usar como portada',()=>{
    fotos.unshift(fotos.splice(i,1)[0]);
    mostrarFotos();gal.scrollLeft=0;
 });
 accion(i?'Quitar foto':'Quitar portada',async()=>{
    if(!i&&fotos.length>1&&!await preguntar('¿Quitar la portada?', 'La siguiente foto pasará a ser la portada.', 'Quitar'))return;
    if(fotos[i]!==actual)return;
    fotos.splice(i,1);
    if(actual.file)URL.revokeObjectURL(actual.url);
    mostrarFotos();
 });
}
form.onsubmit=e=>{
 e.preventDefault();const caja=form.querySelector('.opcion-empaque.seleccionada'),cats=[...form.querySelectorAll('.opcion-categoria.seleccionada')];
 if(!enc||!foto.naturalWidth||!titulo.value.trim()||!precio.value.trim()||!caja||!cats.length){estado.textContent='Agrega una foto, el nombre, el empaque y al menos una categoría.';return}
 guardarVela();
};
const iconos=['M3 9l9-5 9 5-9 5zM3 9v9l9 5 9-5V9M12 14v9M7 7l9 5v4','M4 6h13v15H4zM4 6l4-4h13v15l-4 4M17 6l4-4M8 17V4M8 17h13','M8 7L6 3l6 1 6-1-2 4q7 8 4 13-8 4-16 0Q1 15 8 7ZM7 8h10m-5 0-3 5m3-5 4 4','M3 19h18v2H3zM5 19V11a7 7 0 0 1 14 0v8M12 4V2M8 13v-2q0-2 2-3','M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C0 9 7-4 12 9c12 0 5-13 0 0'];
function icono(path,size){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>'}
document.querySelectorAll('.opcion-empaque').forEach((b,i)=>b.insertAdjacentHTML('afterbegin',icono(iconos[i],28)));
const dibujos=[
'M3 11h18a9 7 0 0 1-18 0ZM3 11V3a8 8 0 0 1 8 8M21 11l1-4h1M6 20a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0M15 20a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
'M5 9C0 6 5 1 9 5Q12 4 15 5C19 1 24 6 19 9C24 25 0 25 5 9ZM9 11v1m6-1v1m-5 4q2-4 4 0l-2 1z',
'M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0c0-4-5-8-7-12ZM9 15q0 2 2 3',
'M6 10h12q0 7-6 7t-6-7ZM12 17v4m-4 0h8M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
'M3 14l6-1-4-8 8 5q3-6 7-3l2 2-3 1q-1 8-10 8l-6 2 3-4z',
'M10 3h4v5h5v4h-5v9h-4v-9H5V8h5z',
'M2 14a6 6 0 1 0 12 0 6 6 0 1 0-12 0M10 14a6 6 0 1 0 12 0 6 6 0 1 0-12 0M8 7 6 4l2-2 2 2z',
'M3 7l5 5 4-8 4 8 5-5-2 11H5zM5 15h14',
'M3 21h18M5 21V11h14v10M5 15q2 3 4 0 3 3 6 0 2 3 4 0M8 11V8m4 3V8m4 3V8M8 5V4m4 1V3m4 2V4',
'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v8',
'M3 7h18v13H3zM8 7V4h8v3M3 11q9 5 18 0M12 13v3',
'M7 11h10v10H7zM12 8c-5 0-2-4 0-6 1 3 5 6 0 6ZM4 21h16',
'M4 20l1-5L17 3l4 4L9 19zM14 6l4 4M6 3v6M3 6h6M17 15v6m-3-3h6'
];
const cats=[...document.querySelectorAll('.opcion-categoria')];
cats.forEach((b,i)=>b.insertAdjacentHTML('afterbegin',icono(dibujos[i],26)));
function contar(){const n=cats.filter(b=>b.classList.contains('seleccionada')).length;el('cuenta').textContent=n===1?'1 seleccionada':n+' seleccionadas'}
el('selectorCategorias').addEventListener('click',contar);
el('cuenta').setAttribute('aria-live','polite');
const CATEGORIAS_VALIDAS = new Set([
    "Baby Shower",
    "Infantiles",
    "Bautizos",
    "Primera Comunión",
    "Confirmación",
    "Religiosa",
    "Matrimonios",
    "Quinceañeras",
    "Cumpleaños",
    "Graduaciones",
    "Corporativas",
    "Cabos de año",
    "Personalizadas"
]);

const buscar=document.querySelector('#buscar'), filtros=document.querySelector('#filtros');
let categoria='Todos', listado=[];
const normalizar=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
for(const nombre of ['Todos',...CATEGORIAS_VALIDAS]){
    const btn=document.createElement('button');
    btn.textContent=nombre;
    btn.setAttribute('aria-pressed',nombre===categoria);
    btn.onclick=()=>{
        categoria=nombre;
        for(const otro of filtros.children) otro.setAttribute('aria-pressed',otro===btn);
        btn.scrollIntoView({block:'nearest',inline:'nearest'});
        mostrarLista();
    };
    filtros.append(btn);
}
buscar.oninput=mostrarLista;
function convertirALista(valor) {
    if (Array.isArray(valor)) return valor;
    if (!valor) return [];
    if (typeof valor === "string") {
        try {
            const convertido = JSON.parse(valor);
            if (Array.isArray(convertido)) return convertido;
        } catch (_) {
            return [valor];
        }
    }
    return [];
}

async function optimizarImagen(archivo) {
    if (!archivo.type.startsWith("image/")) throw Error("Tipo de archivo inválido");

    const bitmap = await createImageBitmap(archivo);
    if(bitmap.width*bitmap.height>50000000||Math.max(bitmap.width/bitmap.height,bitmap.height/bitmap.width)>100){bitmap.close();throw Error('Resolución demasiado grande.');}
    const maximo = 1600;
    const escala = Math.min(1, maximo / Math.max(bitmap.width, bitmap.height));
    const ancho = Math.max(1, Math.round(bitmap.width * escala));
    const alto = Math.max(1, Math.round(bitmap.height * escala));

    const canvas = document.createElement("canvas");
    canvas.width = ancho;
    canvas.height = alto;

    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.drawImage(bitmap, 0, 0, ancho, alto);
    bitmap.close?.();

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.78));
    if(!blob)throw Error('No se pudo convertir la foto.');
    if(blob.type!=='image/webp'){
        const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));
        if(!jpeg||jpeg.type!=='image/jpeg')throw Error('Formato no compatible.');
        return new File([jpeg],'producto.jpg',{type:jpeg.type});
    }

    return new File([blob], "producto.webp", { type: "image/webp" });
}

function mostrarLista(){
    const term=normalizar(buscar.value.trim());
    const resultados=listado.filter(p=>normalizar(p.titulo).includes(term)&&(categoria==='Todos'||convertirALista(p.etiquetas).includes(categoria)));
    document.querySelector('#cantidad').textContent=resultados.length+' producto'+(resultados.length===1?'':'s');
    listaProductos.textContent=resultados.length?'':'No hay coincidencias.';
    for(const producto of resultados){
        const item=document.createElement('article');
        item.className='producto-admin';
        item.innerHTML='<div class="producto-miniatura"><img loading="lazy" decoding="async" alt=""></div><div><h3></h3><p class="precio"></p><div class="acciones-producto"><button class="editar">Editar</button></div></div>';
        const url=convertirALista(producto.imagenes)[0],img=item.querySelector('img');
        if(url){
            img.src=sinMarco(url);
            const ajuste=leerMarco(url);
            if(ajuste)pintar(img,ajuste);
            else{
                img.style.objectPosition=img.style.transformOrigin=(producto.posicion_x??50)+'% '+(producto.posicion_y??50)+'%';
                img.style.scale=Math.min(3,Math.max(1,Number(url.split('#maile-z=')[1])/100||1));
            }
        }
        item.querySelector('h3').textContent=producto.titulo;
        item.querySelector('.precio').textContent='$'+fmt(String(producto.precio));
        const editar=item.querySelector('button');
        editar.setAttribute('aria-label','Editar '+producto.titulo);
        editar.insertAdjacentHTML('afterbegin',icono('M4 20l1-5L17 3l4 4L9 19zM14 6l4 4',17));
        const eliminar=document.createElement('button');
        eliminar.type='button';eliminar.className='quitar';eliminar.textContent='Eliminar';
        eliminar.setAttribute('aria-label','Eliminar '+producto.titulo);
        eliminar.onclick=e=>{e.stopPropagation();eliminarVela(producto,false)};
        editar.after(eliminar);
        item.onclick=()=>abrir(producto);
        listaProductos.append(item);
    }
}

let ocupado=false,usuario=null,revision=0,inicial='',modificado=false;
function liberar(){
    for(const f of fotos)if(f.file)URL.revokeObjectURL(f.url);
    fotos=[];enc=null;foto.onload=null;
    for(const img of [foto,imagen])img.removeAttribute('src');
    gal.replaceChildren();
}
function firma(){
    return JSON.stringify([titulo.value,precio.value,opciones.filter(b=>b.classList.contains('seleccionada')).map(b=>b.dataset.valor),fotos.map(f=>f.url),modificado]);
}
function abrir(producto={}){
    if(ocupado||panel.open)return;
    liberar();p=producto;modificado=false;
    titulo.value=p.titulo||'';titulo.oninput();
    precio.value=fmt(String(p.precio??''));
    estado.textContent='';
    el('nombreEditor').textContent=p.id?'Editar vela':'Nueva vela';
    borrar.hidden=!p.id;
    for(const b of opciones){
        const nombre=b.dataset.valor;
        b.classList.toggle('seleccionada',b.matches('.opcion-empaque')?nombre===p.descripcion:convertirALista(p.etiquetas).includes(nombre));
    }
    fotos=convertirALista(p.imagenes).map((url,i)=>({url,enc:leerMarco(url),px:i?50:p.posicion_x,py:i?50:p.posicion_y}));
    actualizar();contar();mostrarFotos();inicial=firma();
    abrirPanel(panel);panel.scrollTop=0;
}
el('nueva').onclick=()=>abrir();
const confirmacion=el('confirmar');
confirmacion.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    ocultarPanel(confirmacion,e.submitter?.value||'cancelar');
};
function preguntar(titulo,detalle,accion){
    if(confirmacion.open)return Promise.resolve(false);
    el('pregunta').textContent=titulo;
    el('explicacion').textContent=detalle;
    el('aceptar').textContent=accion;
    confirmacion.returnValue='cancelar';
    return new Promise(resolve=>{
        confirmacion.addEventListener('close',()=>resolve(confirmacion.returnValue==='aceptar'),{once:true});
        abrirPanel(confirmacion);
    });
}
async function cerrar(d){
    if(ocupado||!d.open||d.classList.contains('cerrando'))return;
    const fotoEditada=d===ventana&&historial.length;
    if(fotoEditada||d===panel&&firma()!==inicial){
        const mensaje=fotoEditada?'La portada conservará el encuadre anterior.':'Se perderán los cambios que aún no has guardado.';
        if(!await preguntar('¿Descartar cambios?',mensaje,'Descartar'))return;
    }
    await ocultarPanel(d);
}
panel.onclose=()=>{if(!panel.open)liberar()};
el('cerrarEditor').onclick=()=>cerrar(panel);
el('salirFoto').onclick=()=>cerrar(ventana);
for(const d of [panel,ventana]){
    d.oncancel=e=>{if(e.target!==d)return;e.preventDefault();cerrar(d)};
    const barra=d.querySelector('header');
    if(!barra)continue;
    let gesto;
    barra.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0||e.target.closest('button')||ocupado)return;
        gesto={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId};
        try{barra.setPointerCapture(e.pointerId)}catch{}
    };
    barra.onpointermove=e=>{
        if(gesto?.id!==e.pointerId)return;
        const dy=e.clientY-gesto.y;
        d.style.transform=dy>8&&dy>Math.abs(e.clientX-gesto.x)*1.25?'translateY('+dy+'px)':'';
    };
    barra.onpointerup=barra.onpointercancel=barra.onlostpointercapture=e=>{
        if(gesto?.id!==e.pointerId)return;
        const dy=e.clientY-gesto.y,dx=e.clientX-gesto.x,ms=performance.now()-gesto.t;
        gesto=null;
        const soltar=d.style.transform;
        const salir=e.type==='pointerup'&&dy>Math.abs(dx)*1.25&&(dy>104||dy>46&&dy/ms>.55);
        if(!salir||firma()!==inicial){
            d.style.transform='';
            if(soltar&&!movimientoReducido.matches)d.animate([{transform:soltar},{transform:'none'}],{duration:220,easing:'ease-out'});
        }
        if(salir)cerrar(d);
    };
}
window.addEventListener('beforeunload',e=>{
    if(ocupado||panel.open&&(firma()!==inicial||ventana.open&&historial.length)){e.preventDefault();e.returnValue=true}
});
function bloquear(valor){
    ocupado=valor;
    panel.inert=valor;
    guardar.disabled=valor;
}
picker.onchange=async()=>{
    const lote=Array.from(picker.files);picker.value='';
    if(!lote.length||ocupado)return;
    bloquear(true);
    try{
        const nuevas=[];
        for(const archivo of lote){
            if(!['image/jpeg','image/png','image/webp'].includes(archivo.type)||archivo.size>20*1024*1024)
                throw Error('Usa fotos JPG, PNG o WebP de hasta 20 MB.');
            estado.textContent='Preparando foto '+(nuevas.length+1)+' de '+lote.length;
            nuevas.push(await optimizarImagen(archivo));
        }
        if(!panel.open)return;
        for(const file of nuevas)fotos.push({file,url:URL.createObjectURL(file)});
        mostrarFotos();estado.textContent='';
    }catch{estado.textContent='Revisa las fotos. Usa JPG, PNG o WebP de hasta 20 MB y 50 megapíxeles.'}
    finally{bloquear(false)}
};
foto.onerror=()=>{estado.textContent='No se pudo cargar la foto. Elige otra foto.'};
async function verificar(){
    const {data,error}=await supabaseClient.auth.getUser();
    if(error||!data.user||data.user.id!==usuario)throw Error('sesion');
}
async function subir(f){
    if(!f.file)return f.url;
    if(f.publicada)return f.publicada;
    const ruta='catalogo/'+Date.now()+'-'+crypto.randomUUID()+(f.file.type==='image/jpeg'?'.jpg':'.webp');
    const storage=supabaseClient.storage.from('productos');
    const {error}=await storage.upload(ruta,f.file,{contentType:f.file.type,upsert:false,cacheControl:'31536000'});
    if(error)throw error;
    f.publicada=storage.getPublicUrl(ruta).data.publicUrl;
    return f.publicada;
}
async function guardarVela(){
    if(ocupado||!panel.open||ventana.open||confirmacion.open)return;
    const salida=estado;
    bloquear(true);salida.textContent='Guardando…';
    try{
        await verificar();
        const urls=[];
        for(const f of fotos){
            const url=await subir(f);
            urls.push(f.enc?conMarco(url,f.enc):url);
        }
        if(!panel.open||!usuario)return;

        const datos={titulo:titulo.value.trim(),precio:Number(precio.value.replace(/\D/g,'')),
            descripcion:form.querySelector('.opcion-empaque.seleccionada').dataset.valor,
            etiquetas:cats.filter(b=>b.classList.contains('seleccionada')).map(b=>b.dataset.valor),
            imagenes:urls, posicion_x:fotos[0].px??50,posicion_y:fotos[0].py??50};
        const tabla=supabaseClient.from('productos');
        const consulta=p.id?tabla.update(datos).eq('id',p.id):tabla.insert({...datos,orden:0});
        const {error}=await consulta.select('id').single();
        if(error)throw error;
        await ocultarPanel(panel);aviso.textContent='Vela guardada.';
        await cargarProductos();
    }catch(e){salida.textContent=e.message==='sesion'?'La sesión no está disponible. Revisa tu conexión.':'No se pudo confirmar el guardado. Comprueba la conexión y los permisos.'}
    finally{bloquear(false)}
};
borrar.onclick=()=>eliminarVela(p,true);
async function eliminarVela(producto,desdeEditor){
    if(ocupado||!producto?.id)return;
    const propietario=usuario;
    if(!await preguntar('¿Eliminar vela?', '«'+producto.titulo+'» se quitará del catálogo. Esta acción es permanente.','Eliminar vela'))return;
    if(!usuario||usuario!==propietario||ocupado)return;
    bloquear(true);
    try{
        await verificar();
        const {error}=await supabaseClient.from('productos').delete().eq('id',producto.id).select('id').single();
        if(error)throw error;
        if(desdeEditor)await ocultarPanel(panel);aviso.textContent='Vela eliminada.';await cargarProductos();
    }catch{(desdeEditor?estado:aviso).textContent='No se pudo confirmar la eliminación.'}
    finally{bloquear(false)}
};
async function cargarProductos(){
    const turno=++revision;
    listaProductos.textContent='Cargando productos…';
    try{
        const {data,error}=await supabaseClient.from('productos').select('*').order('orden').order('created_at',{ascending:false});
        if(turno!==revision||!usuario)return;
        if(error)throw error;
        listado=data;mostrarLista();
    }catch{if(turno===revision)listaProductos.textContent='No se pudo cargar el catálogo. Recarga la página.'}
}
function salir(){
    revision++;usuario=null;
    for(const d of [confirmacion,ventana,panel])if(d.open)d.close();
    p=null;liberar();listado=[];listaProductos.replaceChildren();loginForm.reset();form.reset();
    buscar.value=aviso.textContent='';
    categoria='Todos';for(const b of filtros.children)b.setAttribute('aria-pressed',b.textContent===categoria);
    adminPanel.classList.add('oculto');loginPanel.classList.remove('oculto');
}
async function entrar(){
    const {data,error}=await supabaseClient.auth.getUser();
    if(error||!data.user)throw Error();
    usuario=data.user.id;
    loginForm.reset();mensajeLogin.textContent='';
    loginPanel.classList.add('oculto');adminPanel.classList.remove('oculto');
    await cargarProductos();
}
loginForm.onsubmit=async e=>{
    e.preventDefault();
    const btn=loginForm.querySelector('button');
    if(btn.disabled)return;
    btn.disabled=true;mensajeLogin.textContent='Ingresando…';
    try{
        const {error}=await supabaseClient.auth.signInWithPassword({email:el('correo').value.trim(),password:el('contrasena').value});
        if(error)throw error;
        await entrar();
    }catch{mensajeLogin.textContent='No se pudo iniciar sesión. Comprueba los datos y la conexión.'}
    finally{btn.disabled=false}
};
el('cerrarSesion').onclick=async()=>{
    const {error}=await supabaseClient.auth.signOut({scope:'local'});
    if(error)aviso.textContent='No se pudo cerrar la sesión. Vuelve a intentarlo.';else salir();
};
if(supabaseClient){
    supabaseClient.auth.onAuthStateChange((evento,sesion)=>{
        if(evento==='SIGNED_OUT'||usuario&&sesion?.user.id!==usuario)salir();
    });
    supabaseClient.auth.getSession().then(({data})=>{if(data.session)return entrar()}).catch(salir);
}else mensajeLogin.textContent='No se pudo cargar el acceso. Recarga la página.';

// El foco que restaura un diálogo no debe dibujar un aro tras un toque.
document.addEventListener('pointerdown',()=>document.documentElement.classList.add('con-puntero'),{capture:true,passive:true});
document.addEventListener('keydown',()=>document.documentElement.classList.remove('con-puntero'),true);

const movimientoReducido=matchMedia('(prefers-reduced-motion: reduce)');
function abrirPanel(d){
    d.style.transform='';
    d.showModal();
    if(movimientoReducido.matches)return;
    const aviso=d===confirmacion;
    d.animate([{transform:aviso?'translateY(8px) scale(.98)':'translate3d(0,101%,0)',opacity:aviso?0:1},
               {transform:'none',opacity:1}],
        {duration:aviso?190:380,easing:'cubic-bezier(.25,.08,.18,1)',fill:'backwards'});
}
async function ocultarPanel(d,valor=''){
    if(!d.open||d.classList.contains('cerrando'))return;
    d.classList.add('cerrando');
    const aviso=d===confirmacion;
    if(!movimientoReducido.matches){
        const inicio=getComputedStyle(d).transform;
        const anim=d.animate([{transform:inicio,opacity:1},
            {transform:aviso?'translateY(8px) scale(.98)':'translate3d(0,101%,0)',opacity:aviso?0:1}],
            {duration:aviso?145:225,easing:'cubic-bezier(.4,0,.75,.65)',fill:'forwards'});
        await anim.finished.catch(()=>{});
        anim.cancel();
    }
    if(d.open)d.close(valor);
    d.style.transform='';
    d.classList.remove('cerrando');
}
