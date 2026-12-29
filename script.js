const ahorro = navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || "");
function versionFoto(url,tipo){
    const nombre=url.split("/").pop()+"."+tipo+".webp";
    return disponibles.has(nombre) ? "vista-rapida/"+nombre : url;
}
let cambio=0, origenFicha, pendienteFoto, intentoCerrar=false;
function obtenerFoto(url, prioridad){
    let img=CACHE_IMAGENES.get(url);
    if(!img){
        img=new Image();
        img.decoding="async";
        img.fetchPriority=prioridad;
        img.onerror=()=>CACHE_IMAGENES.delete(url);
        img.src=versionFoto(url,"foto");
    }else{
        CACHE_IMAGENES.delete(url);
        if(prioridad==="high")img.fetchPriority="high";
    }
    CACHE_IMAGENES.set(url,img);
    if(CACHE_IMAGENES.size>6) CACHE_IMAGENES.delete(CACHE_IMAGENES.keys().next().value);
    return img;
}
function verImagen(url){
    const reintentar=document.getElementById('reintentarFoto');
    reintentar.hidden=true;
    reintentar.onclick=()=>{CACHE_IMAGENES.delete(url);verImagen(url)};
    const actual=++cambio;
    const mini=versionFoto(url,"mini"), grande=versionFoto(url,"foto");
    const vigente=()=>cambio===actual;
    const mostrar=src=>{
        if(!vigente())return;
        imagenGrande.onerror=()=>{
            if(!vigente())return;
            if(src!==url)mostrar(url);
            else reintentar.hidden=false;
        };
        imagenGrande.src=src;
    };
    const previa=CACHE_IMAGENES.get(url);
    if(previa?.naturalWidth||mini===url||mini===grande)mostrar(grande);
    else{
        mostrar(mini);
        const alta=obtenerFoto(url,"high");
        alta.decode().then(()=>mostrar(grande)).catch(()=>{if(alta.naturalWidth)mostrar(grande)});
    }
}
function precargarImagen(url){
    if(!url||ahorro||document.hidden||CACHE_IMAGENES.has(url))return;
    obtenerFoto(url,"low");
}
function precargarFotosAlrededor(){
    const p=productos[productoActual], paso=cambio, indice=fotoActual;
    clearTimeout(pendienteFoto);
    if(!p||ahorro)return;
    pendienteFoto=setTimeout(()=>{
        if(paso!==cambio||modal.style.display!=="block")return;
        precargarImagen(p.imagenes[indice+1]);
        if(!/3g/.test(navigator.connection?.effectiveType||""))precargarImagen(p.imagenes[indice-1]);
    },140);
}

const catalogo = document.getElementById("catalogo");
const modal = document.getElementById("modal");
const tituloProducto = document.getElementById("tituloProducto");
const precioProducto = document.getElementById("precioProducto");
const etiquetasProducto = document.getElementById("etiquetasProducto");
const empaqueProducto = document.getElementById("empaqueProducto");
const marcoFoto=document.getElementById("marcoFoto");
const imagenGrande = document.getElementById("imagenGrande");
const indicadores = document.getElementById("indicadores");
const botonWhatsapp = document.getElementById("botonWhatsapp");
const carrusel = document.getElementById("carrusel");
const flechaIzquierda = document.querySelector(".flecha-izquierda");
const flechaDerecha = document.querySelector(".flecha-derecha");

const CATEGORIAS_PRIORIDAD = [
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
];

const CATEGORIAS_VALIDAS = new Set(CATEGORIAS_PRIORIDAD);
const CACHE_CATALOGO = "velas_maile_catalogo_v6";
const CACHE_MAX_EDAD = 1000 * 60 * 60 * 24 * 3;

let productos = [];
let categoriaActiva = "Todos";
let productoActual = 0;
let fotoActual = 0;
let estadoModalAgregado = false;



let ultimoCambioFoto = 0;
let desplazamientoActual = 0;
let frameArrastre = 0;
let observadorImagenes = null;
let observadorFranja = null;

const CACHE_IMAGENES = new Map();

const consultaMaile = new URLSearchParams(location.search);
const velaSolicitada = consultaMaile.get("vela");
iniciarCatalogo();

function iniciarCatalogo() {
    const cache = velaSolicitada ? null : leerCacheCatalogo();

    if (cache?.length) {
        productos = ordenarProductosPorCategoria(
            cache.map(normalizarProducto).filter((producto) => producto.imagenes.length > 0)
        );

        if (productos.length) {
            renderizarCatalogo();
        }
    }

    cargarProductos(Boolean(productos.length));
}

async function cargarProductos(hayCacheVisible = false, reintento = false) {
    if (!catalogo) return;

    if (!hayCacheVisible) {
        catalogo.innerHTML = '<div class="mensaje-catalogo">Cargando catálogo...</div>';
    }

    try {
        if (typeof SUPABASE_URL === "undefined" || typeof SUPABASE_KEY === "undefined") {
            throw new Error("Configuración de Supabase no disponible.");
        }

        const respuesta = (!reintento && await primeraCarga) || await solicitarCatalogo();
        if (!respuesta.ok) {
            const detalle = await respuesta.text().catch(() => "");
            throw new Error(detalle || `Error ${respuesta.status}`);
        }

        const data = await respuesta.json();
        if(hayCacheVisible && JSON.stringify(leerCacheCatalogo())===JSON.stringify(data)){
            guardarCacheCatalogo(data);
            return;
        }
        if(modal.style.display==="block"){guardarCacheCatalogo(data);return;}

        productos = ordenarProductosPorCategoria(
            (data || [])
                .map(normalizarProducto)
                .filter((producto) => producto.imagenes.length > 0)
        );

        guardarCacheCatalogo(data || []);

        if (!productos.length) {
            catalogo.innerHTML = '<div class="mensaje-catalogo">No hay productos publicados todavía.</div>';
            return;
        }

        renderizarCatalogo();
        if(velaSolicitada){
            const indice = productos.findIndex(p=>String(p.id)===velaSolicitada);
            if(indice>=0){
                const foto=Number(consultaMaile.get("foto"))-1;
                history.replaceState(null,"",location.pathname);
                abrirPublicacion(indice, Number.isInteger(foto) && productos[indice].imagenes[foto] ? foto : 0);
            }else{
                const aviso=document.createElement("p");
                aviso.className="mensaje-catalogo";
                aviso.textContent="Esta vela ya no está disponible. Explora la colección actual.";
                catalogo.prepend(aviso);
                aviso.scrollIntoView();
            }
        }

    } catch (error) {
        console.error("ERROR CARGANDO CATÁLOGO:", error);

        if (productos.length) return;

        catalogo.innerHTML = '<div class="mensaje-catalogo">No pudimos cargar las velas.<br><button class="reintentar">Volver a intentar</button></div>';
        catalogo.querySelector(".reintentar").onclick=()=>cargarProductos(false,true);
    }
}

function leerCacheCatalogo() {
    try {
        const bruto = localStorage.getItem(CACHE_CATALOGO);
        if (!bruto) return null;

        const cache = JSON.parse(bruto);
        if (!cache?.data || !Array.isArray(cache.data)) return null;

        if (Date.now() - Number(cache.fecha || 0) > CACHE_MAX_EDAD) {
            localStorage.removeItem(CACHE_CATALOGO);
            return null;
        }

        return cache.data;
    } catch (_) {
        return null;
    }
}

function guardarCacheCatalogo(data) {
    try {
        localStorage.setItem(
            CACHE_CATALOGO,
            JSON.stringify({ fecha: Date.now(), data })
        );
    } catch (_) {}
}

function normalizarProducto(producto) {
    const fotos=convertirALista(producto.imagenes).filter(url=>typeof url==="string" && url);
    return {
        id: producto.id,
        titulo: producto.titulo || "Vela Maile",
        precio: Number(producto.precio) || 0,
        etiquetas: normalizarEtiquetas(producto.etiquetas),
        aumento: Math.min(300,Math.max(100,Number(fotos[0]?.match(/#maile-z=(\d+)$/)?.[1])||100))/100,
        imagenes: fotos.map(sinMarco),
        marcos: fotos.map(leerMarco),
        empaque: producto.descripcion || "Sin especificar",
        orden: Number(producto.orden) || 0,
        posicion_x: limitarPorcentaje(producto.posicion_x ?? 50),
        posicion_y: limitarPorcentaje(producto.posicion_y ?? 50),
        created_at: producto.created_at || ""
    };
}

function normalizarEtiquetas(valor) {
    const lista = convertirALista(valor)
        .map((x) => String(x || "").trim())
        .filter(Boolean)
        .filter((x) => CATEGORIAS_VALIDAS.has(x));

    return [...new Set(lista)];
}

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

function limitarPorcentaje(valor) {
    const numero = Number(valor);
    if (!Number.isFinite(numero)) return 50;
    return Math.max(0, Math.min(100, numero));
}

function prioridadDeProducto(producto) {
    let prioridad = CATEGORIAS_PRIORIDAD.length;

    producto.etiquetas.forEach((etiqueta) => {
        const indice = CATEGORIAS_PRIORIDAD.indexOf(etiqueta);
        if (indice !== -1 && indice < prioridad) prioridad = indice;
    });

    return prioridad;
}

function ordenarProductosPorCategoria(lista) {
    return lista
        .map((producto, indiceOriginal) => ({ ...producto, _indiceOriginal: indiceOriginal }))
        .sort((a, b) => {
            const categoriaA = prioridadDeProducto(a);
            const categoriaB = prioridadDeProducto(b);

            if (categoriaA !== categoriaB) return categoriaA - categoriaB;
            if (a.orden !== b.orden) return a.orden - b.orden;

            const fechaA = Date.parse(a.created_at) || 0;
            const fechaB = Date.parse(b.created_at) || 0;

            if (fechaA !== fechaB) return fechaB - fechaA;
            return a._indiceOriginal - b._indiceOriginal;
        });
}

function categoriasDisponibles() {
    return CATEGORIAS_PRIORIDAD.filter((categoria) =>
        productos.some((producto) => producto.etiquetas.includes(categoria))
    );
}

function productosFiltrados() {
    const orden = (a,b) => a.orden-b.orden || a._indiceOriginal-b._indiceOriginal;
    // El título solo desempata la presentación; la pertenencia depende de las etiquetas.
    const motivos = {
        "Baby Shower": /osito|beb[eé]|elefant/i,
        Infantiles: /dino|leon|winnie|elefant|osito/i,
        Bautizos: /angel|ángel|denario/i,
        "Primera Comunión": /orando|comuni[oó]n/i,
        Confirmación: /cruz|cirio|cristo/i,
        Cumpleaños: /dino|leon|winnie|maripos|margarita/i,
        Graduaciones: /gradu|grado|logro/i,
        Quinceañeras: /quince/i
    };
    const afinidad = (p,nombre) => Number(!!motivos[nombre]?.test(p.titulo));
    const grupos = categoriasDisponibles().map(nombre => ({
        nombre, destacados: [],
        lista: productos.filter(p => p.etiquetas.includes(nombre)).sort((a,b) =>
            afinidad(b,nombre)-afinidad(a,nombre) ||
            Number(b.etiquetas[0] === nombre)-Number(a.etiquetas[0] === nombre) ||
            a.etiquetas.length-b.etiquetas.length || orden(a,b))
    }));
    // Repartir las primeras dos filas, empezando por las categorías con menos opciones.
    const usados = new Set();
    const porTamano = [...grupos].sort((a,b) => a.lista.length-b.lista.length);
    for(let i=0;i<4;i++){
        for(const grupo of porTamano){
            const elegido = grupo.lista.find(p => !usados.has(p));
            if(elegido){
                grupo.destacados.push(elegido);
                usados.add(elegido);
            }
        }
    }
    const grupo = grupos.find(g => g.nombre === categoriaActiva);
    if(grupo) return [...new Set([...grupo.destacados,...grupo.lista])];

    // En Todos, alternar ocasiones sin repetir productos ni excluir los que no tienen etiqueta.
    const mezcla = new Set();
    const pendientes = [...productos].sort(orden);
    while(mezcla.size < productos.length){
        const antes = mezcla.size;
        for(const g of [...grupos.filter((_,i)=>i%2===0),...grupos.filter((_,i)=>i%2)]){
            const siguiente = g.lista.find(p => !mezcla.has(p) && !usados.has(p))
                || g.lista.find(p => !mezcla.has(p));
            if(siguiente) mezcla.add(siguiente);
        }
        if(mezcla.size === antes) break;
    }
    return [...new Set([...mezcla,...pendientes])];
}


function renderizarCatalogo() {
    const desplazamiento = catalogo.querySelector(".filtros-categorias")?.scrollLeft || 0;
    observadorFranja?.disconnect();
    destruirObservadorImagenes();
    catalogo.innerHTML = "";

    const filtros = crearFiltrosCategorias();
    const lista = document.createElement("div");

    lista.className = "catalogo-lista";
    lista.id = "listaProductosCatalogo";

    const marca = document.createElement("div");
    marca.className = "marca-franja";
    const franja = document.createElement("div");
    franja.className = "franja";
    franja.append(filtros);
    catalogo.append(marca, franja, lista);
    filtros.scrollLeft = desplazamiento;
    // Iniciar el fundido antes de que la barra llegue al borde.
    const actualizarFondo = () => franja.classList.toggle("fija", marca.getBoundingClientRect().bottom <= 24);
    actualizarFondo();
    observadorFranja = new IntersectionObserver(actualizarFondo, {rootMargin:"-24px 0px 0px 0px"});
    observadorFranja.observe(marca);
    crearObservadorImagenes();
    renderizarProductosFiltrados();
}

function crearFiltrosCategorias() {
    const contenedor = document.createElement("div");
    contenedor.className = "filtros-categorias";
    contenedor.setAttribute("role","group");
    contenedor.addEventListener("keydown", e => {
        if(e.altKey || e.ctrlKey || e.metaKey) return;
        const actual=e.target;
        const destino=({ArrowRight:actual.nextElementSibling,ArrowLeft:actual.previousElementSibling,
            Home:contenedor.firstElementChild,End:contenedor.lastElementChild})[e.key];
        if(destino instanceof HTMLButtonElement){e.preventDefault();destino.focus({preventScroll:true});}
    });
    contenedor.addEventListener("focusin", e => mostrarFiltro(e.target));
    contenedor.setAttribute("aria-label", "Filtrar por categoría");

    const categorias = ["Todos", ...categoriasDisponibles()];

    categorias.forEach((categoria) => {
        const boton = document.createElement("button");

        boton.type = "button";
        boton.className = "filtro-categoria";
        boton.textContent = categoria;
        boton.dataset.categoria = categoria;
        boton.setAttribute("aria-pressed", String(categoria === categoriaActiva));
        boton.setAttribute("aria-controls","listaProductosCatalogo");
        boton.classList.toggle("activo", categoria === categoriaActiva);

        contenedor.appendChild(boton);
    });

    return contenedor;
}
function mostrarFiltro(boton){
    const barra=boton.parentElement;
    const limite=barra.getBoundingClientRect(), rect=boton.getBoundingClientRect();
    const dx=rect.left<limite.left+6 ? rect.left-limite.left-6 :
        rect.right>limite.right-6 ? rect.right-limite.right+6 : 0;
    if(dx) barra.scrollBy({left:dx,behavior:reducido.matches?"instant":"smooth"});
}

function renderizarProductosFiltrados() {
    const lista = document.getElementById("listaProductosCatalogo");
    if (!lista) return;

    observadorImagenes?.disconnect();
    lista.innerHTML = "";

    const visibles = productosFiltrados();

    if (!visibles.length) {
        lista.innerHTML = '<div class="mensaje-filtro">No hay velas publicadas en esta categoría.</div>';
        return;
    }

    const fragmento = document.createDocumentFragment();

    const indices=new Map(productos.map((p,i)=>[p,i]));
    visibles.forEach((producto, posicionVisible) => {
        const indiceReal = indices.get(producto);
        fragmento.appendChild(crearTarjetaProducto(producto, indiceReal, posicionVisible));
    });

    lista.appendChild(fragmento);
    observarImagenesPendientes();
}

function crearTarjetaProducto(producto, indice, posicionVisible) {
    const tarjeta = document.createElement("article");
    tarjeta.className = "producto-card";

    const botonFoto = document.createElement("button");
    botonFoto.type = "button";
    botonFoto.className = "producto-imagen-contenedor";
    botonFoto.dataset.indice = indice;
    botonFoto.setAttribute("aria-label", `Ver detalles de ${producto.titulo}`);

    const foto = document.createElement("img");
    foto.addEventListener("load",()=>foto.classList.add("lista"),{once:true});
    foto.className = "producto-imagen";
    foto.alt = producto.titulo;
    foto.decoding = "async";
    foto.style.objectPosition = `${producto.posicion_x}% ${producto.posicion_y}%`;

    foto.style.scale=producto.aumento;
    foto.style.transformOrigin=foto.style.objectPosition;
    if(producto.marcos[0])pintar(foto,producto.marcos[0]);
    const original=producto.imagenes[0];
    const reducida=versionFoto(original,"mini");
    foto.onerror=()=>{
        foto.onerror=()=>{foto.alt="Abrir "+producto.titulo;foto.onerror=null};
        foto.src=original;
    };
    if(!ahorro){
        let pausa;
        botonFoto.addEventListener("pointerenter",e=>{
            if(e.pointerType==="mouse")pausa=setTimeout(()=>precargarImagen(original),150);
        });
        botonFoto.addEventListener("pointerleave",()=>clearTimeout(pausa));
        botonFoto.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse")precargarImagen(original)});
    }
    if (posicionVisible < 2) {
        foto.fetchPriority = "high";
        foto.src = reducida;
    } else {
        foto.dataset.src = reducida;
        // El observador inicia la descarga antes de entrar en pantalla.
    }

    const logo = document.createElement("img");
    logo.className = "logo-marca-lista";
    logo.src = "imagenes/logo-maile.webp";
    logo.alt = "";
    logo.width = 28;
    logo.height = 28;
    logo.decoding = "async";
    logo.setAttribute("aria-hidden", "true");

    botonFoto.append(foto, logo);

    const info = document.createElement("div");
    info.className = "producto-info";

    const superior = document.createElement("div");
    superior.className = "producto-superior";

    const marca = document.createElement("p");
    marca.className = "producto-marca";
    marca.textContent = "VELAS MAILE";

    const titulo = document.createElement("h3");
    titulo.className = "producto-titulo";
    titulo.textContent = producto.titulo;

    const precioLabel = document.createElement("p");
    precioLabel.className = "precio-label-lista";
    precioLabel.textContent = "PRECIO POR DOCENA";

    const precio = document.createElement("p");
    precio.className = "producto-precio";
    precio.textContent = formatearPrecio(producto.precio);

    superior.append(marca, titulo, precioLabel, precio);

    const acciones = document.createElement("div");
    acciones.className = "producto-acciones";

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "boton-detalles";
    boton.dataset.indice = indice;
    boton.textContent = "Ver detalles";

    acciones.appendChild(boton);
    info.append(superior, acciones);
    tarjeta.append(botonFoto, info);

    return tarjeta;
}

function crearObservadorImagenes() {
    if (!("IntersectionObserver" in window)) return;

    observadorImagenes = new IntersectionObserver(
        (entradas, observador) => {
            entradas.forEach((entrada) => {
                if (!entrada.isIntersecting || !entrada.target.isConnected) return;

                const img = entrada.target;
                const src = img.dataset.src;

                if (src) {
                    img.src = src;
                    delete img.dataset.src;
                }

                observador.unobserve(img);
            });
        },
        { rootMargin: ahorro?"120px 0px":"350px 0px 640px", threshold: 0.01 }
    );
}

function observarImagenesPendientes() {
    const pendientes = document.querySelectorAll(".producto-imagen[data-src]");

    pendientes.forEach((img) => {
        if (observadorImagenes) observadorImagenes.observe(img);
        else {
            img.src = img.dataset.src;
            delete img.dataset.src;
        }
    });
}

function destruirObservadorImagenes() {
    if (observadorImagenes) {
        observadorImagenes.disconnect();
        observadorImagenes = null;
    }
}

catalogo?.addEventListener("click", (evento) => {
    const filtro = evento.target.closest(".filtro-categoria");

    if (filtro) {
        if(filtro.dataset.categoria===categoriaActiva){mostrarFiltro(filtro);return;}
        categoriaActiva = filtro.dataset.categoria || "Todos";

        catalogo.querySelectorAll(".filtro-categoria").forEach((item) => {
            item.classList.toggle("activo", item.dataset.categoria === categoriaActiva);
            item.setAttribute("aria-pressed",String(item.dataset.categoria===categoriaActiva));
        });

        const barra = filtro.parentElement;
        const estabaArriba = barra.parentElement.getBoundingClientRect().top <= 1;
        mostrarFiltro(filtro);
        renderizarProductosFiltrados();
        if(estabaArriba){
            const lista = document.getElementById("listaProductosCatalogo");
            const franja = barra.parentElement;
            const margen = parseFloat(getComputedStyle(franja).marginBottom) || 0;
            window.scrollBy({top:lista.getBoundingClientRect().top-franja.offsetHeight-margen,behavior:"instant"});
            visible=false;
            ultimo=scrollY;
            mostrarSubir();
        }
        return;
    }

    const disparador = evento.target.closest(".boton-detalles, .producto-imagen-contenedor");
    if (!disparador) return;

    const indice = Number(disparador.dataset.indice);
    if (Number.isNaN(indice)) return;

    origenFicha=disparador;
    abrirPublicacion(indice);
});

function abrirPublicacion(indice, primeraFoto=0) {
    const producto = productos[indice];
    if (!producto || !modal) return;

    productoActual = indice;
    fotoActual = primeraFoto;

    tituloProducto.textContent = producto.titulo;
    precioProducto.textContent = formatearPrecio(producto.precio);
    empaqueProducto.textContent = producto.empaque;
    empaqueProducto.parentElement.hidden = producto.empaque === "Sin especificar";
    document.querySelector(".app").inert=true;

    renderizarEtiquetas(producto.etiquetas);
    crearIndicadores();
    actualizarImagen();

    modal.style.display = "block";
    modal.scrollTop = 0;
    modal.querySelector(".ficha-scroll").scrollTop = 0;
    modal.tabIndex=-1;
    modal.querySelector(".volver").focus({preventScroll:true});
    document.body.style.overflow = "hidden";

    if (!estadoModalAgregado) {
        try {
            history.pushState({ velasMaileModal: true }, "", window.location.href);
            estadoModalAgregado = true;
        } catch (_) {
            estadoModalAgregado = false;
        }
    }
}

function cerrarModal() {
    cambio++;
    document.querySelector(".app").inert=false;
    clearTimeout(pendienteFoto);
    origenFicha?.focus({preventScroll:true});
    origenFicha=null;
    intentoCerrar=false;
    if (modal) modal.style.display = "none";
    document.body.style.overflow = "";
    estadoModalAgregado = false;
    resetearArrastre();
}

function volverCatalogo() {
    if (intentoCerrar || !modal || modal.style.display !== "block") return;
    intentoCerrar=true;

    if (estadoModalAgregado) history.back();
    else cerrarModal();
}

window.addEventListener("popstate", () => {

    if (modal && modal.style.display === "block") cerrarModal();
});

function renderizarEtiquetas(lista) {
    etiquetasProducto.innerHTML = "";

    lista.forEach((etiqueta) => {
        const elemento = document.createElement("span");
        elemento.className = "etiqueta";
        elemento.textContent = etiqueta;
        etiquetasProducto.appendChild(elemento);
    });
}

function actualizarImagen() {
    document.getElementById("estadoCompartir").textContent="";
    const producto = productos[productoActual];
    if (!producto || !producto.imagenes.length) return;

    const url = producto.imagenes[fotoActual];

    pintarZoom(1);verImagen(url);

    imagenGrande.alt = `${producto.titulo} - Foto ${fotoActual + 1}`;
    imagenGrande.decoding = "async";
    imagenGrande.removeAttribute("style");
    imagenGrande.style.objectPosition = `${producto.posicion_x}% ${producto.posicion_y}%`;
    marcoFoto.style.transform = "translate3d(0,0,0)";

    imagenGrande.style.transformOrigin=imagenGrande.style.objectPosition;
    imagenGrande.style.scale=fotoActual===0?producto.aumento:1;
    if(producto.marcos[fotoActual])pintar(imagenGrande,producto.marcos[fotoActual]);
    actualizarIndicadores();
    actualizarFlechas();
    const puntoActivo=indicadores.querySelector('.activo');
    if(puntoActivo)requestAnimationFrame(()=>{
        if(puntoActivo.isConnected&&puntoActivo.classList.contains('activo'))mostrarFiltro(puntoActivo);
    });
    actualizarWhatsapp(producto);
    precargarFotosAlrededor();
}

function puedeCambiarFoto() {
    const ahora = performance.now();
    if (ahora - ultimoCambioFoto < 70) return false;
    ultimoCambioFoto = ahora;
    return true;
}

function fotoSiguiente() {
    terminarPaso();
    const producto = productos[productoActual];
    if (!producto || !puedeCambiarFoto()) return;

    if (fotoActual < producto.imagenes.length - 1) {
        pasar(fotoActual+1);
    }
}

function fotoAnterior() {
    terminarPaso();
    if (!puedeCambiarFoto()) return;

    if (fotoActual > 0) {
        pasar(fotoActual-1);
    }
}

function actualizarFlechas() {
    const producto = productos[productoActual];
    if (!producto) return;

    const unaSola = producto.imagenes.length <= 1;

    if (flechaIzquierda) {
        flechaIzquierda.hidden = unaSola;
        flechaIzquierda.disabled = !unaSola && fotoActual === 0;
        flechaIzquierda.style.opacity = fotoActual === 0 ? ".3" : "1";
    }

    if (flechaDerecha) {
        const ultima = fotoActual === producto.imagenes.length - 1;
        flechaDerecha.hidden = unaSola;
        flechaDerecha.disabled = !unaSola && ultima;
        flechaDerecha.style.opacity = ultima ? ".3" : "1";
    }

    if (indicadores) indicadores.hidden = unaSola;
}

function crearIndicadores() {
    indicadores.innerHTML = "";

    const producto = productos[productoActual];
    if (!producto) return;

    const unaSola = producto.imagenes.length <= 1;
    indicadores.hidden = unaSola;

    if (unaSola) return;

    const fragmento = document.createDocumentFragment();

    producto.imagenes.forEach((_, indice) => {
        const punto = document.createElement("button");
        punto.type = "button";
        punto.className = "punto";
        punto.setAttribute("aria-label", `Ver foto ${indice + 1}`);
        punto.dataset.indice = indice;
        const mini=versionFoto(producto.imagenes[indice],"mini");
        if(mini!==producto.imagenes[indice] && !ahorro){
            const thumb=new Image();
            thumb.alt="";thumb.fetchPriority="low";thumb.decoding="async";
            thumb.onerror=()=>{punto.textContent=indice+1};
            thumb.src=mini;
            if(indice===0){
                thumb.style.objectPosition=thumb.style.transformOrigin=producto.posicion_x+'% '+producto.posicion_y+'%';
                thumb.style.scale=producto.aumento;
                punto.style.overflow='hidden';
            }
            punto.append(thumb);
            if(producto.marcos[indice]){punto.style.overflow='hidden';pintar(thumb,producto.marcos[indice])}
        }else punto.textContent=indice+1;
        fragmento.appendChild(punto);
    });

    indicadores.appendChild(fragmento);
    actualizarIndicadores();
}

indicadores?.addEventListener("click", (evento) => {
    const punto = evento.target.closest(".punto");
    if (!punto) return;

    const indice = Number(punto.dataset.indice);
    if (Number.isNaN(indice)) return;

    pasar(indice);
});

function actualizarIndicadores() {
    if (!indicadores || indicadores.hidden) return;

    indicadores.querySelectorAll(".punto").forEach((punto, indice) => {
        punto.classList.toggle("activo", indice === fotoActual);
        punto.setAttribute("aria-pressed",String(indice===fotoActual));
    });
}

const estadoFoto=document.getElementById("estadoCompartir");
document.getElementById("compartir").onclick=async ()=>{
    const p=productos[productoActual], url=enlaceFicha(p);
    const text=p.titulo+" · "+formatearPrecio(p.precio)+" por docena · Velas Maile";
    const datos={title:p.titulo,text,url};
    try{
        if(navigator.share){
            await navigator.share(datos);
            return;
        }
    }catch(e){if(e.name==="AbortError")return;}
    try{
        await navigator.clipboard.writeText(text+"\n"+url);
        estadoFoto.textContent="Enlace de la vela y precio copiados para compartir.";
    }catch{window.prompt("Copia el enlace de la vela",url);}
};
botonWhatsapp.prepend(document.querySelector(".boton-red svg").cloneNode(true));
function enlaceFicha(producto) {
    const base="https://daliana024.github.io/catalogo-velas-maile/";
    const ficha=typeof enlacesMaile==="undefined"?null:enlacesMaile[producto.id];
    const imagen=producto.imagenes[fotoActual].split("/").pop();
    const n=ficha?.fotos.indexOf(imagen) ?? -1;
    const vigente=n===fotoActual && ficha?.titulo===producto.titulo && Number(ficha?.precio)===producto.precio;
    const enlace=vigente ? base+"v/"+ficha.slug+(n?"-foto-"+(n+1):"")+"/"
        : base+"?vela="+encodeURIComponent(producto.id)+"&foto="+(fotoActual+1);
    return enlace;
}
function actualizarWhatsapp(producto) {
    const enlace=enlaceFicha(producto);
    const mensaje="Hola, me interesa esta vela. 🤍\n\n"+enlace;
    botonWhatsapp.href =
        "https://wa.me/573008866132?text=" + encodeURIComponent(mensaje);
}

document.addEventListener("keydown", (evento) => {
    if(escala>1 && evento.key==="Escape"){pintarZoom(1,0,0,true);return;}
    if (!modal || modal.style.display !== "block") return;

    if(evento.key==="Tab"){
        const botones=[...modal.querySelectorAll('button:not(:disabled),a[href],[tabindex="0"]')].filter(b=>b!==modal && b.getClientRects().length);
        if(evento.shiftKey && document.activeElement===botones[0]){evento.preventDefault();botones.at(-1).focus()}
        else if(!evento.shiftKey && document.activeElement===botones.at(-1)){evento.preventDefault();botones[0].focus()}
    }
    if (evento.key === "Escape") volverCatalogo();
    if (evento.key === "ArrowLeft") fotoAnterior();
    if (evento.key === "ArrowRight") fotoSiguiente();
});

function formatearPrecio(precio) {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(Number(precio));
}

function escaparHTML(texto) {
    return String(texto || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

;(()=>{
const panel=modal.querySelector('.modal-contenido');
let inicio=null,cerrando=false;
const dur=ms=>matchMedia('(prefers-reduced-motion:reduce)').matches?0:ms;
const abrirBase=abrirPublicacion,cerrarBase=cerrarModal;
abrirPublicacion=function(i, primeraFoto=0){
 modal.classList.remove('saliendo');
 abrirBase(i, primeraFoto);panel.style.transform='';inicio=null;
 panel.animate([{transform:'translate3d(0,101%,0)'},{transform:'translate3d(0,0,0)'}],
    {duration:dur(425),easing:'cubic-bezier(.25,.08,.18,1)',fill:'backwards'});
};
cerrarModal=function(){
 if(cerrando)return;cerrando=true;inicio=null;modal.classList.add('saliendo');
 panel.animate([{transform:getComputedStyle(panel).transform},{transform:'translateY(100%)'}],{duration:dur(255),easing:'cubic-bezier(.42,0,.75,.65)',fill:'forwards'}).onfinish=e=>{cerrarBase();e.target.cancel();cerrando=false;inicio=null;panel.style.transform=''};
};
modal.addEventListener('click',e=>{if(e.target===modal&&!cerrando)volverCatalogo()});
const zona=panel.querySelector('.ficha-scroll');
function ajustarGestos(){
    zona.classList.toggle('con-desborde',zona.scrollHeight>zona.clientHeight+1);
}
const cambios=new ResizeObserver(ajustarGestos);
[...zona.children,zona].forEach(el=>cambios.observe(el));


const dedos=new Map();
let pinza, toque;
function registrar(g,e){
    const t=performance.now();
    const m=g.muestras;
    // Conservar la velocidad de salida, sin contar una pausa previa al gesto.
    while(m.length>1&&t-m[1].t>90)m.shift();
    const a=m.at(-1);
    if(t-a.t>100)m.splice(0,m.length,{x:a.x,y:a.y,t:t-32});
    m.push({x:e.clientX,y:e.clientY,t});
    const dt=Math.max(16,t-m[0].t);
    return {vx:(e.clientX-m[0].x)/dt,vy:(e.clientY-m[0].y)/dt};
}
function medir(){
 const [a,b=a]=dedos.values(),r=carrusel.getBoundingClientRect();
 return {x:(a.x+b.x)/2-r.left-r.width/2,y:(a.y+b.y)/2-r.top-r.height/2,d:Math.hypot(a.x-b.x,a.y-b.y)||1,k:escala,zx,zy};
}
panel.addEventListener('pointerdown',e=>{
 if(cerrando||intentoCerrar||e.button!==0||e.target.closest('button,a,input,textarea,select'))return;
 const foto=carrusel.contains(e.target);
 if(!e.isPrimary && (!foto||!dedos.size))return;

 if(foto){
    if(dedos.size>=2)return;
    terminarPaso();
    dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});pinza=medir();
    if(dedos.size===2){toque=null;inicio=null;panel.style.transform='';limpiarVecina()}
 }
 try{panel.setPointerCapture(e.pointerId)}catch{}
 if(dedos.size<2)inicio={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),foto,enZona:zona.contains(e.target),eje:null,muestras:[{x:e.clientX,y:e.clientY,t:performance.now()}]};
});
panel.addEventListener('pointermove',e=>{
 if(cerrando)return;
 if(dedos.has(e.pointerId)){
    dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(dedos.size===2||escala>1){
        const b=medir(),a=pinza,k=Math.max(1,Math.min(4,a.k*b.d/a.d));
        if(inicio&&Math.hypot(b.x-a.x,b.y-a.y)>5)inicio.eje='zoom';
        pintarZoom(k,b.x-(a.x-a.zx)*k/a.k,b.y-(a.y-a.zy)*k/a.k);
        return;
    }
 }
 if(!inicio||inicio.id!==e.pointerId)return;
 registrar(inicio,e);
 const x=e.clientX-inicio.x,y=e.clientY-inicio.y;
 if(!inicio.eje){
   if(Math.max(Math.abs(x),Math.abs(y))<8||Math.max(Math.abs(x),Math.abs(y))<1.18*Math.min(Math.abs(x),Math.abs(y)))return;
   inicio.eje=Math.abs(y)>Math.abs(x)?'y':'x';
   if(inicio.eje==='y'&&(y<0||zona.scrollTop>1&&inicio.enZona))inicio.eje='ignorar';
 }
 if(inicio.eje==='y')panel.style.transform='translateY('+Math.max(0,y-5)+'px)';
 else if(inicio.eje==='x'&&inicio.foto)arrastrar(x);
});
function soltar(e){
 if(dedos.delete(e.pointerId)&&dedos.size)pinza=medir();
 if(!inicio||inicio.id!==e.pointerId)return;
 const g=inicio;inicio=null;
 const {vx,vy}=registrar(g,e);
 if(g.eje||!g.foto||e.type!=='pointerup')toque=null;
 const x=e.clientX-g.x,y=e.clientY-g.y,v=Math.max(1,performance.now()-g.t);
    if(e.type==='pointerup'){
    if(g.foto&&!g.eje&&Math.hypot(x,y)<8&&v<300){
      const t=performance.now();
      if(toque&&t-toque.t<320&&Math.hypot(g.x-toque.x,g.y-toque.y)<32&&toque.src===imagenGrande.src){
        toque=null;
        pintarZoom(escala>1?1:2,-pinza.x,-pinza.y,true);
      }else toque={x:g.x,y:g.y,t,src:imagenGrande.src};
      return;
    }
    if(g.eje==='y'&&y>Math.abs(x)*1.12&&(y>Math.min(125,Math.max(75,panel.clientHeight*.16))||(y>42&&vy>.55))){volverCatalogo();return}
    if(g.eje==='x'&&g.foto&&Math.abs(x)>Math.abs(y)*1.12&&(Math.abs(x)>carrusel.clientWidth*.22||(Math.abs(x)>25&&Math.sign(x)*vx>.45))){
       pasar(fotoActual+(x<0?1:-1),Math.max(0,Math.sign(x)*vx));return;
    }
 }
 if(g.eje==='x'&&g.foto)regresar();
 if(g.eje==='y'){
    panel.animate([{transform:panel.style.transform||'none'},{transform:'none'}],{duration:dur(235),easing:'cubic-bezier(.2,.65,.25,1)'});
    panel.style.transform='';
 }
}
for(const tipo of ['pointerup','pointercancel','lostpointercapture'])panel.addEventListener(tipo,soltar);
modal.addEventListener('limpiar',()=>{dedos.clear();inicio=null;toque=null});
})();
const reducido=matchMedia('(prefers-reduced-motion:reduce)');
const lupa=document.getElementById('ampliar'),subir=document.getElementById('subir');
let escala=1,zx=0,zy=0,vecina=null,destino=-1,desfase=0,paso=null;
const mover=x=>'translate3d('+x+'px,0,0)';
function pintarZoom(k,x=0,y=0,animar=false){
 marcoFoto.getAnimations().forEach(a=>a.cancel());
 const antes=marcoFoto.style.transform||'none';
 escala=Math.min(4,Math.max(1,k));
 const limite=carrusel.clientWidth*(escala-1)/2;
 zx=Math.max(-limite,Math.min(limite,x));zy=Math.max(-limite,Math.min(limite,y));
 const fin='translate3d('+zx+'px,'+zy+'px,0) scale('+escala+')';
 marcoFoto.style.transform=fin;
 carrusel.classList.toggle('ampliada',escala>1);
 document.getElementById('masZoom').disabled=escala>=4;
 carrusel.dataset.zoom=Number(escala.toFixed(1))+'×';
 lupa.setAttribute('aria-label',escala>1?'Restablecer tamaño':'Ampliar fotografía');
 if(animar&&!reducido.matches)marcoFoto.animate([{transform:antes},{transform:fin}],{duration:190,easing:'ease-out'});
}
lupa.onclick=()=>{terminarPaso();pintarZoom(escala>1?1:2,0,0,true)};
function limpiarVecina(){
 vecina?.remove();vecina=null;destino=-1;desfase=0;
 if(escala===1)marcoFoto.style.transform=mover(0);
}
function terminarPaso(){
 if(paso){const f=paso;paso=null;f()}
 marcoFoto.getAnimations().forEach(a=>a.cancel());
}
function resetearArrastre(){
 paso=null;limpiarVecina();terminarPaso();modal.dispatchEvent(new Event('limpiar'));pintarZoom(1);
}
function prepararVecina(i){
 if(destino===i&&vecina)return;
 const url=productos[productoActual].imagenes[i];
 if(!url)return;
 vecina?.remove();destino=i;
 vecina=marcoFoto.cloneNode(false);
 vecina.removeAttribute('id');
 vecina.className='vecina';
 const nueva=new Image();
 nueva.className='imagen-modal-producto';
 nueva.alt='';
 vecina.append(nueva);
 nueva.style.scale=i===0?productos[productoActual].aumento:1;
 nueva.style.transformOrigin=imagenGrande.style.objectPosition;
 nueva.style.objectPosition=imagenGrande.style.objectPosition;
 if(productos[productoActual].marcos[i])pintar(nueva,productos[productoActual].marcos[i]);
 const alta=obtenerFoto(url,'high');

 nueva.src=alta.naturalWidth?alta.src:versionFoto(url,'mini');
 if(!alta.naturalWidth)alta.decode().then(()=>{if(vecina?.firstChild===nueva)nueva.src=alta.src}).catch(()=>{});
 vecina.style.transform=mover(Math.sign(i-fotoActual)*carrusel.clientWidth);
 carrusel.append(vecina);
}
function arrastrar(x){
 const i=fotoActual+(x<0?1:-1),w=carrusel.clientWidth;
 if(!productos[productoActual].imagenes[i]){limpiarVecina();x*=.12}
 else prepararVecina(i);
 desfase=Math.max(-w,Math.min(w,x));
 marcoFoto.style.transform=mover(desfase);
 if(vecina)vecina.style.transform=mover(desfase+Math.sign(i-fotoActual)*w);
}
function animarPaso(i,avanza,velocidad=0){
 const w=Math.max(1,carrusel.clientWidth), lado=Math.sign(destino-fotoActual)*w;
 const fin=avanza?-lado:0;
 const cfg={duration:reducido.matches?0:Math.max(100,Math.min(280,280*Math.abs(fin-desfase)/w/(1+Math.min(2,velocidad)*.32))),easing:'cubic-bezier(.22,.72,.22,1)',fill:'forwards'};
 const a=marcoFoto.animate([{transform:mover(desfase)},{transform:mover(fin)}],cfg);
 const b=vecina?.animate([{transform:mover(desfase+lado)},{transform:mover(fin+lado)}],cfg);
 const completar=()=>{
    a.cancel();b?.cancel();limpiarVecina();
    if(avanza){fotoActual=i;actualizarImagen()}
 };
 paso=completar;
 a.onfinish=()=>{if(paso===completar){paso=null;completar()}};
}
function regresar(){if(desfase)animarPaso(fotoActual,false);else limpiarVecina()}
function pasar(i,velocidad=0){
 terminarPaso();
 if(i===fotoActual||!productos[productoActual].imagenes[i]){regresar();return}
 pintarZoom(1);prepararVecina(i);animarPaso(i,true,velocidad);
}
const pedidos=document.querySelector('.pedidos');
let ultimo=scrollY,visible=false,pendienteSubir=false,subiendo=false;
function mostrarSubir(){
 const y=scrollY,final=pedidos.getBoundingClientRect().top<=innerHeight;
 if(y<=1||y>ultimo+1)subiendo=false;
 if(subiendo||y<innerHeight||final){visible=false;ultimo=y}
 else if(visible){
    ultimo=Math.min(ultimo,y);
    if(y-ultimo>26){visible=false;ultimo=y}
 }else{
    ultimo=Math.max(ultimo,y);
    if(ultimo-y>42){visible=true;ultimo=y}
 }
 subir.classList.toggle('flotante',!final);
 subir.hidden=!final&&(!visible||y<innerHeight);
}
addEventListener('scroll',()=>{
 if(pendienteSubir)return;
 pendienteSubir=true;
 requestAnimationFrame(()=>{pendienteSubir=false;mostrarSubir()});
},{passive:true});addEventListener('pageshow',mostrarSubir);
addEventListener('resize',()=>{mostrarSubir();if(escala>1)pintarZoom(escala,zx,zy)});
mostrarSubir();
subir.onclick=()=>{
 subiendo=true;visible=false;ultimo=scrollY;subir.hidden=true;
 window.scrollTo({top:0,behavior:reducido.matches?'instant':'smooth'});
 const cab=document.querySelector('.portada');cab.tabIndex=-1;cab.focus({preventScroll:true});
};


// Disuasión local únicamente. Conserva menús de enlaces, controles y texto.
for(const tipo of ['contextmenu','dragstart']){
 document.addEventListener(tipo,e=>{
    if(e.target.closest('img,.producto-imagen-contenedor,.portada,#marcoFoto,.vecina,.punto')&&!e.target.closest('a'))e.preventDefault();
 });
}
for(const [id,pasoZoom] of [['masZoom',.5],['menosZoom',-.5]]){
 document.getElementById(id).onclick=()=>{
    terminarPaso();
    const k=Math.min(4,Math.max(1,escala+pasoZoom));
    pintarZoom(k,zx*k/escala,zy*k/escala,true);
 };
}

// El foco que restaura un diálogo no debe dibujar un aro tras un toque.
document.addEventListener('pointerdown',()=>document.documentElement.classList.add('con-puntero'),{capture:true,passive:true});
document.addEventListener('keydown',()=>document.documentElement.classList.remove('con-puntero'),true);
