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

let productos = [];
let categoriaActiva = "Todos";
let productoActual = 0;
let fotoActual = 0;
let estadoModalAgregado = false;
let inicioPointerX = 0;
let inicioPointerY = 0;
let pointerActivo = false;
let ultimoCambioFoto = 0;

const CACHE_IMAGENES = new Set();

cargarProductos();

async function cargarProductos() {
    if (!catalogo) return;

    catalogo.innerHTML =
        '<div class="mensaje-catalogo">Cargando catálogo...</div>';

    try {
        if (typeof supabaseClient === "undefined") {
            throw new Error("No se pudo conectar con Supabase.");
        }

        const { data, error } = await supabaseClient
            .from("productos")
            .select("id,titulo,precio,descripcion,etiquetas,imagenes,orden,posicion_x,posicion_y,created_at")
            .order("orden", { ascending: true })
            .order("created_at", { ascending: false });

        if (error) throw error;

        productos = (data || [])
            .map(normalizarProducto)
            .filter((producto) => producto.imagenes.length > 0);

        productos = ordenarProductosPorCategoria(productos);

        if (!productos.length) {
            catalogo.innerHTML =
                '<div class="mensaje-catalogo">No hay productos publicados todavía.</div>';
            return;
        }

        renderizarCatalogo();

    } catch (error) {
        console.error("ERROR CARGANDO CATÁLOGO:", error);

        catalogo.innerHTML =
            `<div class="mensaje-catalogo">
                No se pudo cargar el catálogo.<br>
                <small>${escaparHTML(error.message || "Error de conexión")}</small>
            </div>`;
    }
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
        .map((producto, indiceOriginal) => ({
            ...producto,
            _indiceOriginal: indiceOriginal
        }))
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
    if (categoriaActiva === "Todos") return productos;

    return productos.filter((producto) =>
        producto.etiquetas.includes(categoriaActiva)
    );
}

function renderizarCatalogo() {
    catalogo.innerHTML = "";

    const filtros = crearFiltrosCategorias();
    const lista = document.createElement("div");

    lista.className = "catalogo-lista";
    lista.id = "listaProductosCatalogo";

    catalogo.append(filtros, lista);

    renderizarProductosFiltrados();
}

function crearFiltrosCategorias() {
    const contenedor = document.createElement("div");
    contenedor.className = "filtros-categorias";
    contenedor.setAttribute("aria-label", "Filtrar por categoría");

    const categorias = ["Todos", ...categoriasDisponibles()];

    categorias.forEach((categoria) => {
        const boton = document.createElement("button");

        boton.type = "button";
        boton.className = "filtro-categoria";
        boton.textContent = categoria;
        boton.dataset.categoria = categoria;

        boton.classList.toggle(
            "activo",
            categoria === categoriaActiva
        );

        boton.addEventListener("click", () => {
            categoriaActiva = categoria;

            contenedor
                .querySelectorAll(".filtro-categoria")
                .forEach((item) => {
                    item.classList.toggle(
                        "activo",
                        item.dataset.categoria === categoriaActiva
                    );
                });

            renderizarProductosFiltrados();
        });

        contenedor.appendChild(boton);
    });

    return contenedor;
}

function renderizarProductosFiltrados() {
    const lista =
        document.getElementById("listaProductosCatalogo");

    if (!lista) return;

    lista.innerHTML = "";

    const visibles = productosFiltrados();

    if (!visibles.length) {
        lista.innerHTML =
            '<div class="mensaje-filtro">No hay velas publicadas en esta categoría.</div>';
        return;
    }

    visibles.forEach((producto, posicionVisible) => {
        const indiceReal = productos.indexOf(producto);

        const tarjeta =
            crearTarjetaProducto(
                producto,
                indiceReal,
                posicionVisible
            );

        lista.appendChild(tarjeta);
    });
}

function crearTarjetaProducto(
    producto,
    indice,
    posicionVisible
) {
    const tarjeta =
        document.createElement("article");

    tarjeta.className = "producto-card";

    const botonFoto =
        document.createElement("button");

    botonFoto.type = "button";
    botonFoto.className =
        "producto-imagen-contenedor";

    botonFoto.dataset.indice = indice;

    botonFoto.setAttribute(
        "aria-label",
        `Ver detalles de ${producto.titulo}`
    );

    const foto =
        document.createElement("img");

    foto.className = "producto-imagen";
    foto.src = producto.imagenes[0];
    foto.alt = producto.titulo;
    foto.decoding = "async";

    if (posicionVisible < 2) {
        foto.loading = "eager";
        foto.fetchPriority =
            posicionVisible === 0
                ? "high"
                : "auto";
    } else {
        foto.loading = "lazy";
    }

    foto.style.objectPosition =
        `${producto.posicion_x}% ${producto.posicion_y}%`;

    const logo =
        document.createElement("img");

    logo.className =
        "logo-marca-lista";

    logo.src =
        "imagenes/logo-maile.webp";

    logo.alt = "";
    logo.decoding = "async";

    logo.onerror = function () {
        this.onerror = null;
        this.src =
            "imagenes/logo-maile.png";
    };

    logo.setAttribute(
        "aria-hidden",
        "true"
    );

    botonFoto.append(
        foto,
        logo
    );

    const info =
        document.createElement("div");

    info.className =
        "producto-info";

    const superior =
        document.createElement("div");

    superior.className =
        "producto-superior";

    const marca =
        document.createElement("p");

    marca.className =
        "producto-marca";

    marca.textContent =
        "VELAS MAILE";

    const titulo =
        document.createElement("h3");

    titulo.className =
        "producto-titulo";

    titulo.textContent =
        producto.titulo;

    const precioLabel =
        document.createElement("p");

    precioLabel.className =
        "precio-label-lista";

    precioLabel.textContent =
        "PRECIO POR DOCENA";

    const precio =
        document.createElement("p");

    precio.className =
        "producto-precio";

    precio.textContent =
        formatearPrecio(
            producto.precio
        );

    superior.append(
        marca,
        titulo,
        precioLabel,
        precio
    );

    const acciones =
        document.createElement("div");

    acciones.className =
        "producto-acciones";

    const boton =
        document.createElement("button");

    boton.type =
        "button";

    boton.className =
        "boton-detalles";

    boton.dataset.indice =
        indice;

    boton.textContent =
        "Ver detalles";

    acciones.appendChild(
        boton
    );

    info.append(
        superior,
        acciones
    );

    tarjeta.append(
        botonFoto,
        info
    );

    return tarjeta;
}

catalogo?.addEventListener(
    "click",
    (evento) => {
        const disparador =
            evento.target.closest(
                ".boton-detalles, .producto-imagen-contenedor"
            );

        if (!disparador) return;

        const indice =
            Number(
                disparador.dataset.indice
            );

        if (
            Number.isNaN(indice)
        ) {
            return;
        }

        abrirPublicacion(indice);
    }
);

function abrirPublicacion(indice) {
    const producto =
        productos[indice];

    if (
        !producto ||
        !modal
    ) {
        return;
    }

    productoActual =
        indice;

    fotoActual =
        0;

    tituloProducto.textContent =
        producto.titulo;

    precioProducto.textContent =
        formatearPrecio(
            producto.precio
        );

    empaqueProducto.textContent =
        producto.empaque;

    renderizarEtiquetas(
        producto.etiquetas
    );

    crearIndicadores();

    actualizarImagen();

    precargarFotosAlrededor();

    modal.style.display =
        "block";

    modal.scrollTop =
        0;

    document.body.style.overflow =
        "hidden";

    if (
        !estadoModalAgregado
    ) {
        try {
            history.pushState(
                {
                    velasMaileModal:
                        true
                },
                "",
                window.location.href
            );

            estadoModalAgregado =
                true;

        } catch (_) {
            estadoModalAgregado =
                false;
        }
    }
}

function cerrarModal() {
    if (modal) {
        modal.style.display =
            "none";
    }

    document.body.style.overflow =
        "";

    estadoModalAgregado =
        false;
}

function volverCatalogo() {
    if (
        !modal ||
        modal.style.display !==
            "block"
    ) {
        return;
    }

    if (estadoModalAgregado) {
        history.back();
    } else {
        cerrarModal();
    }
}

window.addEventListener(
    "popstate",
    () => {
        if (
            modal &&
            modal.style.display ===
                "block"
        ) {
            cerrarModal();
        }
    }
);

function renderizarEtiquetas(lista) {
    etiquetasProducto.innerHTML =
        "";

    lista.forEach((etiqueta) => {
        const elemento =
            document.createElement(
                "span"
            );

        elemento.className =
            "etiqueta";

        elemento.textContent =
            etiqueta;

        etiquetasProducto.appendChild(
            elemento
        );
    });
}

function actualizarImagen() {
    const producto =
        productos[productoActual];

    if (
        !producto ||
        !producto.imagenes.length
    ) {
        return;
    }

    const url =
        producto.imagenes[fotoActual];

    imagenGrande.src =
        url;

    imagenGrande.alt =
        `${producto.titulo} - Foto ${fotoActual + 1}`;

    imagenGrande.decoding =
        "async";

    imagenGrande.style.objectPosition =
        `${producto.posicion_x}% ${producto.posicion_y}%`;

    actualizarIndicadores();

    actualizarFlechas();

    actualizarWhatsapp(
        producto
    );

    precargarFotosAlrededor();
}

function puedeCambiarFoto() {
    const ahora =
        performance.now();

    if (
        ahora -
            ultimoCambioFoto <
        110
    ) {
        return false;
    }

    ultimoCambioFoto =
        ahora;

    return true;
}

function fotoSiguiente() {
    const producto =
        productos[productoActual];

    if (
        !producto ||
        !puedeCambiarFoto()
    ) {
        return;
    }

    if (
        fotoActual <
        producto.imagenes.length - 1
    ) {
        fotoActual++;

        actualizarImagen();
    }
}

function fotoAnterior() {
    if (
        !puedeCambiarFoto()
    ) {
        return;
    }

    if (
        fotoActual > 0
    ) {
        fotoActual--;

        actualizarImagen();
    }
}

function actualizarFlechas() {
    const producto =
        productos[productoActual];

    if (!producto) return;

    if (flechaIzquierda) {
        const primera =
            fotoActual === 0;

        flechaIzquierda.disabled =
            primera;

        flechaIzquierda.style.opacity =
            primera
                ? ".3"
                : "1";
    }

    if (flechaDerecha) {
        const ultima =
            fotoActual ===
            producto.imagenes.length - 1;

        flechaDerecha.disabled =
            ultima;

        flechaDerecha.style.opacity =
            ultima
                ? ".3"
                : "1";
    }
}

function crearIndicadores() {
    indicadores.innerHTML =
        "";

    const producto =
        productos[productoActual];

    if (!producto) return;

    producto.imagenes.forEach(
        (_, indice) => {
            const punto =
                document.createElement(
                    "button"
                );

            punto.type =
                "button";

            punto.className =
                "punto";

            punto.setAttribute(
                "aria-label",
                `Ver foto ${indice + 1}`
            );

            punto.addEventListener(
                "click",
                () => {
                    fotoActual =
                        indice;

                    actualizarImagen();
                }
            );

            indicadores.appendChild(
                punto
            );
        }
    );

    actualizarIndicadores();
}

function actualizarIndicadores() {
    indicadores
        .querySelectorAll(".punto")
        .forEach(
            (punto, indice) => {
                punto.classList.toggle(
                    "activo",
                    indice ===
                        fotoActual
                );
            }
        );
}

function precargarImagen(url) {
    if (
        !url ||
        CACHE_IMAGENES.has(url)
    ) {
        return;
    }

    CACHE_IMAGENES.add(url);

    const img =
        new Image();

    img.decoding =
        "async";

    img.src =
        url;
}

function precargarFotosAlrededor() {
    const producto =
        productos[productoActual];

    if (!producto) return;

    [
        fotoActual + 1,
        fotoActual - 1
    ].forEach((indice) => {
        if (
            indice >= 0 &&
            indice <
                producto.imagenes.length
        ) {
            precargarImagen(
                producto.imagenes[
                    indice
                ]
            );
        }
    });
}

function actualizarWhatsapp(producto) {
    const foto =
        producto.imagenes[fotoActual];

    const categorias =
        producto.etiquetas.length
            ? producto.etiquetas.join(", ")
            : "";

    let mensaje =
`Hola, vi el catálogo de Velas Maile y estoy interesada en:

🕯️ ${producto.titulo}

💰 Precio por docena:
${formatearPrecio(producto.precio)}

📦 Empaque:
${producto.empaque}`;

    if (categorias) {
        mensaje += `

🏷️ Categoría:
${categorias}`;
    }

    mensaje += `

📷 Esta es la vela que estoy viendo:
${foto}

¿Me puedes dar más información?`;

    botonWhatsapp.href =
        "https://wa.me/573008866132?text=" +
        encodeURIComponent(mensaje);
}

if (carrusel) {
    carrusel.addEventListener(
        "pointerdown",
        (evento) => {
            if (
                evento.pointerType ===
                    "mouse" &&
                evento.button !== 0
            ) {
                return;
            }

            inicioPointerX =
                evento.clientX;

            inicioPointerY =
                evento.clientY;

            pointerActivo =
                true;

            try {
                carrusel.setPointerCapture(
                    evento.pointerId
                );
            } catch (_) {}
        }
    );

    carrusel.addEventListener(
        "pointerup",
        (evento) => {
            if (!pointerActivo) {
                return;
            }

            pointerActivo =
                false;

            const dx =
                evento.clientX -
                inicioPointerX;

            const dy =
                evento.clientY -
                inicioPointerY;

            if (
                Math.abs(dx) <
                26
            ) {
                return;
            }

            if (
                Math.abs(dx) <=
                Math.abs(dy) *
                    1.15
            ) {
                return;
            }

            if (dx < 0) {
                fotoSiguiente();
            } else {
                fotoAnterior();
            }
        }
    );

    carrusel.addEventListener(
        "pointercancel",
        () => {
            pointerActivo =
                false;
        }
    );
}

document.addEventListener(
    "keydown",
    (evento) => {
        if (
            !modal ||
            modal.style.display !==
                "block"
        ) {
            return;
        }

        if (
            evento.key ===
            "Escape"
        ) {
            volverCatalogo();
        }

        if (
            evento.key ===
            "ArrowLeft"
        ) {
            fotoAnterior();
        }

        if (
            evento.key ===
            "ArrowRight"
        ) {
            fotoSiguiente();
        }
    }
);

function formatearPrecio(precio) {
    return new Intl.NumberFormat(
        "es-CO",
        {
            style: "currency",
            currency: "COP",
            maximumFractionDigits: 0
        }
    ).format(
        Number(precio)
    );
}

function escaparHTML(texto) {
    return String(texto || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
