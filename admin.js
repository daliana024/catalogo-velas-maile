const loginPanel = document.getElementById("loginPanel");
const adminPanel = document.getElementById("adminPanel");
const loginForm = document.getElementById("loginForm");
const mensajeLogin = document.getElementById("mensajeLogin");
const productoForm = document.getElementById("productoForm");
const mensajeProducto = document.getElementById("mensajeProducto");
const listaProductos = document.getElementById("listaProductos");
const previewFotos = document.getElementById("previewFotos");
const fotosInput = document.getElementById("fotos");
const cancelarEdicion = document.getElementById("cancelarEdicion");
const guardarProducto = document.getElementById("guardarProducto");
const cerrarSesion = document.getElementById("cerrarSesion");
const posicionXInput = document.getElementById("posicionX");
const posicionYInput = document.getElementById("posicionY");
const valorPosicionX = document.getElementById("valorPosicionX");
const valorPosicionY = document.getElementById("valorPosicionY");
const previewPrincipal = document.getElementById("previewPrincipal");
const restablecerPosicion = document.getElementById("restablecerPosicion");

let imagenesActuales = [];
let categoriasSeleccionadas = [];
let empaqueSeleccionado = "";
let urlTemporalPrincipal = null;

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

document.addEventListener("DOMContentLoaded", comprobarSesion);

document.querySelectorAll(".opcion-categoria").forEach((boton) => {
    boton.addEventListener("click", () => {
        const valor = boton.dataset.valor;
        if (categoriasSeleccionadas.includes(valor)) {
            categoriasSeleccionadas = categoriasSeleccionadas.filter((categoria) => categoria !== valor);
            boton.classList.remove("seleccionada");
        } else {
            categoriasSeleccionadas.push(valor);
            boton.classList.add("seleccionada");
        }
    });
});

document.querySelectorAll(".opcion-empaque").forEach((boton) => {
    boton.addEventListener("click", () => {
        document.querySelectorAll(".opcion-empaque").forEach((otro) => otro.classList.remove("seleccionada"));
        boton.classList.add("seleccionada");
        empaqueSeleccionado = boton.dataset.valor;
    });
});

async function comprobarSesion() {
    try {
        const { data, error } = await supabaseClient.auth.getSession();
        if (error) throw error;
        if (data?.session) mostrarAdmin();
        else mostrarLogin();
    } catch (error) {
        console.error("Error comprobando sesión:", error);
        mostrarLogin();
    }
}

loginForm.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const email = document.getElementById("correo").value.trim();
    const password = document.getElementById("contrasena").value;
    mensajeLogin.textContent = "Ingresando...";

    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
        console.error("Error de inicio de sesión:", error);
        mensajeLogin.textContent = "Correo o contraseña incorrectos.";
        return;
    }

    mensajeLogin.textContent = "";
    loginForm.reset();
    mostrarAdmin();
});

cerrarSesion.addEventListener("click", async () => {
    await supabaseClient.auth.signOut();
    mostrarLogin();
});

function mostrarAdmin() {
    loginPanel.classList.add("oculto");
    adminPanel.classList.remove("oculto");
    cargarProductos();
}

function mostrarLogin() {
    listado=[];
    listaProductos.replaceChildren();
    buscar.value=aviso.textContent="";
    adminPanel.classList.add("oculto");
    loginPanel.classList.remove("oculto");
}

fotosInput.addEventListener("change", () => {
    mostrarPreviewCompleto();
    actualizarImagenPrincipal();
});

function mostrarPreviewCompleto() {
    previewFotos.innerHTML = "";
    imagenesActuales.forEach((url, indice) => agregarPreviewExistente(url, indice));
    Array.from(fotosInput.files).forEach((archivo, indice) => agregarPreviewNueva(archivo, indice));
}

function agregarPreviewExistente(url, indice) {
    const contenedor = document.createElement("div");
    contenedor.className = "preview-foto";

    const img = document.createElement("img");
    img.src = url;
    img.alt = "Foto del producto";

    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.className = "eliminar-foto";
    eliminar.textContent = "×";
    eliminar.setAttribute("aria-label", "Eliminar foto");
    eliminar.addEventListener("click", () => {
        imagenesActuales.splice(indice, 1);
        if(indice===0)restablecerPosicion.click();
        mostrarPreviewCompleto();
        actualizarImagenPrincipal();
    });

    contenedor.append(img, eliminar);
    previewFotos.appendChild(contenedor);
}

function agregarPreviewNueva(archivo, indice) {
    const contenedor = document.createElement("div");
    contenedor.className = "preview-foto";

    const url = URL.createObjectURL(archivo);
    const img = document.createElement("img");
    img.src = url;
    img.alt = "Nueva foto";
    img.addEventListener("load", () => URL.revokeObjectURL(url), { once: true });

    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.className = "eliminar-foto";
    eliminar.textContent = "×";
    eliminar.setAttribute("aria-label", "Eliminar foto");
    eliminar.addEventListener("click", () => eliminarFotoNueva(indice));

    contenedor.append(img, eliminar);
    previewFotos.appendChild(contenedor);
}

function eliminarFotoNueva(indice) {
    const archivos = Array.from(fotosInput.files);
    archivos.splice(indice, 1);

    const transferencia = new DataTransfer();
    archivos.forEach((archivo) => transferencia.items.add(archivo));
    fotosInput.files = transferencia.files;

    mostrarPreviewCompleto();
    actualizarImagenPrincipal();
}

function actualizarImagenPrincipal() {
    if (urlTemporalPrincipal) {
        URL.revokeObjectURL(urlTemporalPrincipal);
        urlTemporalPrincipal = null;
    }

    const nuevasFotos = Array.from(fotosInput.files);

    if (imagenesActuales.length) {
        previewPrincipal.src = imagenesActuales[0];
        previewPrincipal.style.display = "block";
    } else if (nuevasFotos.length) {
        urlTemporalPrincipal = URL.createObjectURL(nuevasFotos[0]);
        previewPrincipal.src = urlTemporalPrincipal;
        previewPrincipal.style.display = "block";
    } else {
        previewPrincipal.removeAttribute("src");
        previewPrincipal.style.display = "none";
    }

    actualizarPosicionPreview();
}

posicionXInput.addEventListener("input", actualizarPosicionPreview);
posicionYInput.addEventListener("input", actualizarPosicionPreview);

const editor=document.querySelector('#editor'), aumento=document.querySelector('#aumento');
const borrar=document.querySelector('#borrar'), aviso=document.querySelector('#aviso');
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
function abrirEditor(producto){
    limpiarFormulario();
    aviso.textContent=mensajeProducto.textContent='';
    document.querySelector('#nombreEditor').textContent=producto?'Editar vela':'Nueva vela';
    borrar.hidden=!producto;
    if(producto) editarProducto(producto);
    editor.showModal();
    editor.scrollTop=0;
}
document.querySelector('#nueva').onclick=()=>abrirEditor();
document.querySelector('#cerrarEditor').onclick=()=>editor.close();
editor.onclose=()=>{if(!editor.open)limpiarFormulario()};
editor.oncancel=e=>{if(guardarProducto.disabled)e.preventDefault()};

// El fragmento guarda el encuadre sin modificar el archivo ni la URL enviada al servidor.
const zoomFoto=url=>Math.min(300,Math.max(100,Number(url?.match(/#maile-z=(\d+)$/)?.[1])||100));
aumento.oninput=actualizarPosicionPreview;
previewPrincipal.draggable=false;
let arrastre;
previewPrincipal.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||!previewPrincipal.naturalWidth)return;
    const lado=previewPrincipal.parentElement.clientWidth;
    const w=previewPrincipal.naturalWidth,h=previewPrincipal.naturalHeight;
    const k=lado/Math.min(w,h)*aumento.value/100;
    arrastre={x:e.clientX,y:e.clientY,u:+posicionXInput.value,v:+posicionYInput.value,dx:w*k-lado,dy:h*k-lado};
    previewPrincipal.setPointerCapture(e.pointerId);
};
previewPrincipal.onpointermove=e=>{
    if(!arrastre||!previewPrincipal.hasPointerCapture(e.pointerId))return;
    const a=arrastre;
    if(a.dx>0.1)posicionXInput.value=a.u-(e.clientX-a.x)*100/a.dx;
    if(a.dy>0.1)posicionYInput.value=a.v-(e.clientY-a.y)*100/a.dy;
    actualizarPosicionPreview();
};
previewPrincipal.onlostpointercapture=()=>arrastre=null;
function actualizarPosicionPreview() {
    document.querySelector('#nivel').textContent=aumento.value/100+'×';
    previewPrincipal.style.transform='scale('+aumento.value/100+')';
    previewPrincipal.style.transformOrigin=posicionXInput.value+'% '+posicionYInput.value+'%';
    const x = limitarPorcentaje(posicionXInput.value);
    const y = limitarPorcentaje(posicionYInput.value);
    valorPosicionX.textContent = `${x}%`;
    valorPosicionY.textContent = `${y}%`;
    previewPrincipal.style.objectPosition = `${x}% ${y}%`;
}

restablecerPosicion.addEventListener("click", () => {
    aumento.value=100;
    posicionXInput.value = 50;
    posicionYInput.value = 50;
    actualizarPosicionPreview();
});

productoForm.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if(guardarProducto.disabled)return;
    const controles=[...productoForm.querySelectorAll("button,input:not([type=file]):not([type=hidden])"),document.querySelector("#cerrarEditor"),fotosInput];
    controles.forEach(b=>b.disabled=true);
    try{
    mensajeProducto.textContent = "Guardando producto...";

    if (!categoriasSeleccionadas.length) {
        mensajeProducto.textContent = "Selecciona al menos una categoría.";
        return;
    }

    if (!empaqueSeleccionado) {
        mensajeProducto.textContent = "Selecciona un empaque.";
        return;
    }

    const productoId = document.getElementById("productoId").value;
    const titulo = document.getElementById("titulo").value.trim();
    const precio = Number(document.getElementById("precio").value);
    const orden = Number(document.getElementById("orden").value) || 0;
    const posicion_x = limitarPorcentaje(posicionXInput.value);
    const posicion_y = limitarPorcentaje(posicionYInput.value);

    if (!titulo) {
        mensajeProducto.textContent = "Escribe el título del producto.";
        return;
    }

    if (!Number.isFinite(precio) || precio < 0) {
        mensajeProducto.textContent = "Escribe un precio válido.";
        return;
    }

    let urlsImagenes = [...imagenesActuales];
    const nuevasFotos = Array.from(fotosInput.files);

    if (nuevasFotos.length) {
        const urlsNuevas = await subirFotos(nuevasFotos);
        if (!urlsNuevas) return;
        urlsImagenes = [...urlsImagenes, ...urlsNuevas];
    }

    if (!urlsImagenes.length) {
        mensajeProducto.textContent = "Debes agregar al menos una fotografía.";
        return;
    }

    categoriasSeleccionadas = categoriasSeleccionadas.filter((categoria) => CATEGORIAS_VALIDAS.has(categoria));

    urlsImagenes[0]=urlsImagenes[0].replace(/#maile-z=\d+$/,'')+(+aumento.value>100?'#maile-z='+aumento.value:'');
    const datos = {
        titulo,
        precio,
        descripcion: empaqueSeleccionado,
        etiquetas: categoriasSeleccionadas,
        imagenes: urlsImagenes,
        orden,
        posicion_x,
        posicion_y
    };

    const resultado = productoId
        ? await supabaseClient.from("productos").update(datos).eq("id", productoId)
        : await supabaseClient.from("productos").insert([datos]);

    if (resultado.error) {
        console.error("ERROR SUPABASE:", resultado.error);
        mensajeProducto.textContent = "No se pudo guardar: " + (resultado.error.message || "Error desconocido");
        return;
    }

    editor.close();
    aviso.textContent = productoId ? "Producto actualizado correctamente." : "Producto publicado correctamente.";
    limpiarFormulario();
    await cargarProductos();
    }catch(error){mensajeProducto.textContent="No se pudo guardar. Revisa la conexión e inténtalo de nuevo.";}finally{controles.forEach(b=>b.disabled=false)}
});

async function optimizarImagen(archivo) {
    if (!archivo.type.startsWith("image/")) return archivo;

    const bitmap = await createImageBitmap(archivo);
    const maximo = 1200;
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
    if (!blob) return archivo;

    return new File([blob], "producto.webp", { type: "image/webp" });
}

async function subirFotos(archivos) {
    const urls = [];

    for (let i = 0; i < archivos.length; i++) {
        const archivoOriginal = archivos[i];
        mensajeProducto.textContent = `Optimizando y subiendo foto ${i + 1} de ${archivos.length}...`;

        let archivo = archivoOriginal;
        try { archivo = await optimizarImagen(archivoOriginal); } catch (error) { console.warn("No se pudo optimizar la imagen, se subirá original:", error); }

        const nombre = `${Date.now()}-${crypto.randomUUID()}.webp`;
        const ruta = `catalogo/${nombre}`;

        const { error } = await supabaseClient.storage
            .from("productos")
            .upload(ruta, archivo, { cacheControl: "31536000", contentType: archivo.type || "image/webp", upsert: false });

        if (error) {
            console.error("ERROR STORAGE:", error);
            mensajeProducto.textContent = "Error subiendo imagen: " + (error.message || "Storage rechazó el archivo.");
            return null;
        }

        const { data } = supabaseClient.storage.from("productos").getPublicUrl(ruta);
        if (data?.publicUrl) urls.push(data.publicUrl);
    }

    return urls;
}

async function cargarProductos() {
    listaProductos.innerHTML = "<p>Cargando productos...</p>";

    const { data, error } = await supabaseClient
        .from("productos")
        .select("*")
        .order("orden", { ascending: true })
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Error cargando productos:", error);
        listaProductos.innerHTML = "<p>No se pudieron cargar los productos.</p>";
        return;
    }

    listaProductos.innerHTML = "";

    listado=data||[];
    if (!data?.length) {
        document.querySelector("#cantidad").textContent="0 productos";
        listaProductos.innerHTML = "<p>No hay productos publicados todavía.</p>";
        return;
    }

    listado=data;
    mostrarLista();
}
function mostrarLista(){
    const term=normalizar(buscar.value.trim());
    const resultados=listado.filter(p=>normalizar(p.titulo).includes(term)&&(categoria==='Todos'||convertirALista(p.etiquetas).includes(categoria)));
    document.querySelector('#cantidad').textContent=resultados.length+' producto'+(resultados.length===1?'':'s');
    listaProductos.textContent=resultados.length?'':'No hay coincidencias.';
    resultados.forEach((producto) => {
        const imagenes = convertirALista(producto.imagenes);
        const x = limitarPorcentaje(producto.posicion_x ?? 50);
        const y = limitarPorcentaje(producto.posicion_y ?? 50);
        const empaque = producto.descripcion || producto.empaque || "Sin empaque";

        const item = document.createElement("article");
        item.className = "producto-admin";
        item.innerHTML = `
            <div class="producto-miniatura">
                <img loading="lazy" decoding="async" src="${escaparAtributo(imagenes[0] || "")}" alt="" style="transform:scale(${zoomFoto(imagenes[0])/100});transform-origin:${x}% ${y}%;object-position:${x}% ${y}%;">
                <img class="producto-logo-mini" src="imagenes/logo-maile.webp" alt="">
            </div>
            <div>
                <h3></h3>
                <p class="precio"></p>
                <p class="empaque-mini"></p>
                <div class="acciones-producto">
                    <button type="button" class="editar">Editar</button>
                </div>
            </div>`;

        item.querySelector("h3").textContent = producto.titulo || "Vela Maile";
        item.querySelector(".precio").textContent = formatearPrecio(producto.precio);
        item.querySelector(".empaque-mini").textContent = empaque;
        item.querySelector(".editar").addEventListener("click", () => abrirEditor(producto));
        listaProductos.appendChild(item);
    });
}

function editarProducto(producto) {
    document.getElementById("productoId").value = producto.id;
    document.getElementById("titulo").value = producto.titulo || "";
    document.getElementById("precio").value = producto.precio || "";
    document.getElementById("orden").value = producto.orden || 0;

    categoriasSeleccionadas = convertirALista(producto.etiquetas).filter((categoria) => CATEGORIAS_VALIDAS.has(categoria));
    document.querySelectorAll(".opcion-categoria").forEach((boton) => {
        boton.classList.toggle("seleccionada", categoriasSeleccionadas.includes(boton.dataset.valor));
    });

    empaqueSeleccionado = producto.descripcion || producto.empaque || "";
    document.querySelectorAll(".opcion-empaque").forEach((boton) => {
        boton.classList.toggle("seleccionada", boton.dataset.valor === empaqueSeleccionado);
    });

    imagenesActuales = convertirALista(producto.imagenes);
    aumento.value=zoomFoto(imagenesActuales[0]);
    posicionXInput.value = limitarPorcentaje(producto.posicion_x ?? 50);
    posicionYInput.value = limitarPorcentaje(producto.posicion_y ?? 50);
    fotosInput.value = "";

    mostrarPreviewCompleto();
    actualizarImagenPrincipal();
    guardarProducto.textContent = "Guardar cambios";
    cancelarEdicion.classList.remove("oculto");
    mensajeProducto.textContent = "";
    borrar.onclick=()=>eliminarProducto(producto);
}

async function eliminarProducto(producto) {
    if (!confirm(`¿Seguro que quieres eliminar "${producto.titulo}"?`)) return;

    const { error } = await supabaseClient.from("productos").delete().eq("id", producto.id);
    if (error) {
        console.error("Error eliminando producto:", error);
        alert("No se pudo eliminar el producto.");
        return;
    }

    editor.close();
    await cargarProductos();
}

cancelarEdicion.addEventListener("click", () => {
    editor.close();
    limpiarFormulario();
    mensajeProducto.textContent = "";
});

function limpiarFormulario() {
    productoForm.reset();
    document.getElementById("productoId").value = "";
    document.getElementById("orden").value = 0;
    categoriasSeleccionadas = [];
    empaqueSeleccionado = "";
    imagenesActuales = [];
    fotosInput.value = "";
    posicionXInput.value = 50;
    posicionYInput.value = 50;

    document.querySelectorAll(".opcion-categoria, .opcion-empaque").forEach((boton) => boton.classList.remove("seleccionada"));
    previewFotos.innerHTML = "";

    if (urlTemporalPrincipal) {
        URL.revokeObjectURL(urlTemporalPrincipal);
        urlTemporalPrincipal = null;
    }

    previewPrincipal.removeAttribute("src");
    previewPrincipal.style.display = "none";
    actualizarPosicionPreview();
    guardarProducto.textContent = "Publicar producto";
    cancelarEdicion.classList.add("oculto");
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

function formatearPrecio(precio) {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(Number(precio));
}

function escaparAtributo(texto) {
    return String(texto || "")
        .replace(/&/g, "&amp;")
        .replace(/\"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}
