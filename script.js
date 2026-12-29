const ahorro = navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || "");
function versionFoto(url,tipo){
    const nombre=url.split("/").pop()+"."+tipo+".webp";
    return disponibles.has(nombre) ? "vista-rapida/"+nombre : url;
}
let cambio=0;
function verImagen(url){
    const actual=++cambio;
    const mini=versionFoto(url,"mini"), grande=versionFoto(url,"foto");
    const vigente=()=>cambio===actual;
    const mostrar=src=>{
        if(!vigente())return;
        imagenGrande.onerror=()=>{
            if(!vigente())return;
            imagenGrande.onerror=null;
            if(src!==url)imagenGrande.src=url;
        };
        imagenGrande.src=src;
    };
    const previa=CACHE_IMAGENES.get(url);
    if(previa?.naturalWidth||mini===url||mini===grande)mostrar(grande);
    else{
        mostrar(mini);
        const alta=new Image();
        alta.fetchPriority="high";
        alta.src=grande;
        alta.decode().then(()=>mostrar(grande)).catch(()=>{if(grande!==url)mostrar(url)});
    }
}
function precargarImagen(url){
    if(!url||ahorro||CACHE_IMAGENES.has(url))return;
    const img=new Image();
    img.fetchPriority="low";
    img.decoding="async";
    img.onerror=()=>CACHE_IMAGENES.delete(url);
    img.src=versionFoto(url,"foto");
    CACHE_IMAGENES.set(url,img);
    if(CACHE_IMAGENES.size>6)CACHE_IMAGENES.delete(CACHE_IMAGENES.keys().next().value);
}
function precargarFotosAlrededor(){
    const p=productos[productoActual], paso=cambio, indice=fotoActual;
    if(!p||ahorro)return;
    setTimeout(()=>{
        if(paso===cambio&&modal.style.display==="block")
            precargarImagen(p.imagenes[indice+1]||p.imagenes[indice-1]);
    },280);
}

const catalogo = document.getElementById("catalogo");
const modal = document.getElementById("modal");
const tituloProducto = document.getElementById("tituloProducto");
const precioProducto = document.getElementById("precioProducto");
const etiquetasProducto = document.getElementById("etiquetasProducto");
const empaqueProducto = document.getElementById("empaqueProducto");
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
let inicioPointerX = 0;
let inicioPointerY = 0;
let pointerActivo = false;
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

async function cargarProductos(hayCacheVisible = false) {
    if (!catalogo) return;

    if (!hayCacheVisible) {
        catalogo.innerHTML = '<div class="mensaje-catalogo">Cargando catálogo...</div>';
    }

    try {
        if (typeof SUPABASE_URL === "undefined" || typeof SUPABASE_KEY === "undefined") {
            throw new Error("Configuración de Supabase no disponible.");
        }

        const columnas = "id,titulo,precio,descripcion,etiquetas,imagenes,orden,posicion_x,posicion_y,created_at";
        const url = `${SUPABASE_URL}/rest/v1/productos?select=${encodeURIComponent(columnas)}&order=orden.asc,created_at.desc`;

        const respuesta = await fetch(url, {
            method: "GET",
            headers: {
                apikey: SUPABASE_KEY,
                Authorization: `Bearer ${SUPABASE_KEY}`,
                Accept: "application/json"
            },
            cache: "no-store"
        });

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

        catalogo.innerHTML =
            `<div class="mensaje-catalogo">No se pudo cargar el catálogo.<br><small>${escaparHTML(error.message || "Error de conexión")}</small></div>`;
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
    return {
        id: producto.id,
        titulo: producto.titulo || "Vela Maile",
        precio: Number(producto.precio) || 0,
        etiquetas: normalizarEtiquetas(producto.etiquetas),
        imagenes: convertirALista(producto.imagenes),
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
        if(destino instanceof HTMLButtonElement){e.preventDefault();destino.focus();}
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
    if(rect.left<limite.left) barra.scrollLeft+=rect.left-limite.left-6;
    else if(rect.right>limite.right) barra.scrollLeft+=rect.right-limite.right+6;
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

    visibles.forEach((producto, posicionVisible) => {
        const indiceReal = productos.indexOf(producto);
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
    foto.className = "producto-imagen";
    foto.alt = producto.titulo;
    foto.decoding = "async";
    foto.style.objectPosition = `${producto.posicion_x}% ${producto.posicion_y}%`;

    const original=producto.imagenes[0];
    const reducida=versionFoto(original,"mini");
    if(reducida!==original)foto.onerror=()=>{foto.onerror=null;foto.src=original};
    if (posicionVisible < 2) {
        foto.src = reducida;
        foto.fetchPriority = posicionVisible === 0 ? "high" : "auto";
    } else {
        foto.dataset.src = reducida;
        foto.loading = "lazy";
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
                if (!entrada.isIntersecting) return;

                const img = entrada.target;
                const src = img.dataset.src;

                if (src) {
                    img.src = src;
                    delete img.dataset.src;
                }

                observador.unobserve(img);
            });
        },
        { rootMargin: ahorro?"80px 0px":"420px 0px", threshold: 0.01 }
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
        const estabaArriba = barra.getBoundingClientRect().top <= 1;
        renderizarProductosFiltrados();
        mostrarFiltro(filtro);
        if(estabaArriba){
            const lista = document.getElementById("listaProductosCatalogo");
            const franja = barra.parentElement;
            const margen = parseFloat(getComputedStyle(franja).marginBottom) || 0;
            window.scrollBy({top:lista.getBoundingClientRect().top-franja.offsetHeight-margen,behavior:"instant"});
        }
        return;
    }

    const disparador = evento.target.closest(".boton-detalles, .producto-imagen-contenedor");
    if (!disparador) return;

    const indice = Number(disparador.dataset.indice);
    if (Number.isNaN(indice)) return;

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
    modal.focus({preventScroll:true});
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
    solicitud?.abort();
    document.querySelector(".app").inert=false;
    document.querySelector('.producto-imagen-contenedor[data-indice="'+productoActual+'"]')?.focus({preventScroll:true});
    if (modal) modal.style.display = "none";
    document.body.style.overflow = "";
    estadoModalAgregado = false;
    resetearArrastre();
}

function volverCatalogo() {
    if (!modal || modal.style.display !== "block") return;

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
    adjunto=null;
    solicitud?.abort();

    verImagen(url);
    imagenGrande.alt = `${producto.titulo} - Foto ${fotoActual + 1}`;
    imagenGrande.decoding = "async";
    imagenGrande.style.objectPosition = `${producto.posicion_x}% ${producto.posicion_y}%`;
    imagenGrande.style.transform = "translate3d(0,0,0)";

    actualizarIndicadores();
    actualizarFlechas();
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
    const producto = productos[productoActual];
    if (!producto || !puedeCambiarFoto()) return;

    if (fotoActual < producto.imagenes.length - 1) {
        fotoActual++;
        actualizarImagen();
    }
}

function fotoAnterior() {
    if (!puedeCambiarFoto()) return;

    if (fotoActual > 0) {
        fotoActual--;
        actualizarImagen();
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

    fotoActual = indice;
    actualizarImagen();
});

function actualizarIndicadores() {
    if (!indicadores || indicadores.hidden) return;

    indicadores.querySelectorAll(".punto").forEach((punto, indice) => {
        punto.classList.toggle("activo", indice === fotoActual);
    });
}

const estadoFoto=document.getElementById("estadoCompartir");
let adjunto, solicitud;
async function prepararAdjunto(url){
    adjunto=null;
    solicitud?.abort();
    if(!navigator.canShare || !navigator.share)return;
    const control=solicitud=new AbortController();
    try{
        const res=await fetch(url,{signal:control.signal,cache:"force-cache"});
        if(!res.ok)return;
        const blob=await res.blob();
        const extension={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[blob.type];
        if(!extension || control.signal.aborted)return;
        const file=new File([blob],"MAILE."+extension,{type:blob.type});
        if(navigator.canShare({files:[file]}))adjunto={url,file};
    }catch{/* Compartir el enlace cuando no se pueda adjuntar la foto. */}
}
document.getElementById("compartir").onclick=async ()=>{
    const p=productos[productoActual], url=p.imagenes[fotoActual];
    const text=p.titulo+" · "+formatearPrecio(p.precio)+" por docena · Velas Maile";
    const datos={title:p.titulo,text,url};
    try{
        if(navigator.share){
            if(!ahorro && adjunto?.url!==url && navigator.canShare){
                const turno=cambio;
                await Promise.race([prepararAdjunto(url),new Promise(resolve=>setTimeout(resolve,1500))]);
                if(turno!==cambio)return;
            }
            if(adjunto?.url===url && navigator.canShare({files:[adjunto.file],text})){
                await navigator.share({files:[adjunto.file],text});
            }else await navigator.share(datos);
            return;
        }
    }catch(e){if(e.name==="AbortError")return;}
    try{
        await navigator.clipboard.writeText(text+"\n"+url);
        estadoFoto.textContent="Enlace de la foto y precio copiados para compartir.";
    }catch{window.prompt("Copia el enlace de la foto",url);}
};
botonWhatsapp.prepend(document.querySelector(".boton-red svg").cloneNode(true));
function actualizarWhatsapp(producto) {
    const base="https://daliana024.github.io/catalogo-velas-maile/";
    const ficha=typeof enlacesMaile==="undefined"?null:enlacesMaile[producto.id];
    const imagen=producto.imagenes[fotoActual].split("/").pop();
    const n=ficha?.fotos.indexOf(imagen) ?? -1;
    const vigente=n===fotoActual && ficha?.titulo===producto.titulo && Number(ficha?.precio)===producto.precio;
    const enlace=vigente ? base+"v/"+ficha.slug+(n?"-foto-"+(n+1):"")+"/"
        : base+"?vela="+encodeURIComponent(producto.id)+"&foto="+(fotoActual+1);
    const mensaje="Hola, me interesa esta vela. 🤍\n\n"+enlace;
    botonWhatsapp.href =
        "https://wa.me/573008866132?text=" + encodeURIComponent(mensaje);
}

function aplicarArrastre(dx) {
    desplazamientoActual = Math.max(-70, Math.min(70, dx));

    if (frameArrastre) return;

    frameArrastre = requestAnimationFrame(() => {
        frameArrastre = 0;
        if (imagenGrande) {
            imagenGrande.style.transform = `translate3d(${desplazamientoActual}px,0,0)`;
        }
    });
}

function resetearArrastre() {
    desplazamientoActual = 0;
    if (frameArrastre) cancelAnimationFrame(frameArrastre);
    frameArrastre = 0;
    carrusel?.classList.remove("arrastrando");
    if (imagenGrande) imagenGrande.style.transform = "translate3d(0,0,0)";
}

if (carrusel) {
    carrusel.addEventListener("pointerdown", (evento) => {
        if (evento.pointerType === "mouse" && evento.button !== 0) return;

        inicioPointerX = evento.clientX;
        inicioPointerY = evento.clientY;
        pointerActivo = true;
        desplazamientoActual = 0;

        carrusel.classList.add("arrastrando");
        precargarFotosAlrededor();

        try {
            carrusel.setPointerCapture(evento.pointerId);
        } catch (_) {}
    });

    carrusel.addEventListener("pointermove", (evento) => {
        if (!pointerActivo) return;

        const dx = evento.clientX - inicioPointerX;
        const dy = evento.clientY - inicioPointerY;

        if (Math.abs(dx) < 5) return;
        if (Math.abs(dx) <= Math.abs(dy) * 1.05) return;

        aplicarArrastre(dx * 0.72);

        const producto = productos[productoActual];
        if (!producto) return;

        if (dx < 0 && fotoActual < producto.imagenes.length - 1) {
            precargarImagen(producto.imagenes[fotoActual + 1]);
        }

        if (dx > 0 && fotoActual > 0) {
            precargarImagen(producto.imagenes[fotoActual - 1]);
        }
    });

    carrusel.addEventListener("pointerup", (evento) => {
        if (!pointerActivo) return;

        pointerActivo = false;

        const dx = evento.clientX - inicioPointerX;
        const dy = evento.clientY - inicioPointerY;
        const esHorizontal = Math.abs(dx) > Math.abs(dy) * 1.05;

        resetearArrastre();

        if (!esHorizontal || Math.abs(dx) < 24) return;

        if (dx < 0) fotoSiguiente();
        else fotoAnterior();
    });

    carrusel.addEventListener("pointercancel", () => {
        pointerActivo = false;
        resetearArrastre();
    });
}

document.addEventListener("keydown", (evento) => {
    if (!modal || modal.style.display !== "block") return;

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
const panel=modal.querySelector('.modal-contenido'),asa=panel.querySelector('.barra-superior');
let inicio=null,dy=0,t0=0,cerrando=false;
const dur=ms=>matchMedia('(prefers-reduced-motion:reduce)').matches?0:ms;
const abrirBase=abrirPublicacion,cerrarBase=cerrarModal;
abrirPublicacion=function(i, primeraFoto=0){
 abrirBase(i, primeraFoto);panel.style.transform='';dy=0;
 panel.animate([{transform:'translateY(100%)'},{transform:'translateY(0)'}],{duration:dur(300),easing:'cubic-bezier(.2,.8,.25,1)'});
};
cerrarModal=function(){
 if(cerrando)return;cerrando=true;
 panel.animate([{transform:getComputedStyle(panel).transform},{transform:'translateY(100%)'}],{duration:dur(180),easing:'ease-in'}).onfinish=()=>{cerrarBase();cerrando=false;inicio=null;panel.style.transform=''};
};
modal.addEventListener('click',e=>{if(e.target===modal&&!cerrando)volverCatalogo()});
asa.onpointerdown=e=>{if(e.target.closest('button')||!e.isPrimary||e.button!==0)return;inicio=e.clientY;t0=performance.now();dy=0;asa.setPointerCapture(e.pointerId)};
asa.onpointermove=e=>{if(inicio===null)return;dy=Math.max(0,e.clientY-inicio);panel.style.transform='translateY('+dy+'px)'};
asa.onpointerup=asa.onpointercancel=e=>{
 if(inicio===null)return;inicio=null;
 if(e.type==='pointerup'&&(dy>85||(dy>32&&performance.now()-t0<220)))volverCatalogo();
 else{panel.animate([{transform:panel.style.transform||'none'},{transform:'none'}],dur(160));panel.style.transform=''}
};
})();
