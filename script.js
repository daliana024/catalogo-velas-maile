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

const flechaIzquierda =
    document.querySelector(".flecha-izquierda");

const flechaDerecha =
    document.querySelector(".flecha-derecha");


let productos = [];
let productoActual = 0;
let fotoActual = 0;

let inicioX = 0;
let inicioY = 0;

let estadoModalAgregado = false;


/* =====================================
   ORDEN DE CATEGORÍAS
===================================== */

const prioridadCategorias = [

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


/* =====================================
   INICIAR
===================================== */

cargarProductos();


/* =====================================
   CARGAR PRODUCTOS
===================================== */

async function cargarProductos() {

    catalogo.innerHTML = `
        <div class="mensaje-catalogo">
            Cargando catálogo...
        </div>
    `;

    try {

        const { data, error } =
            await supabaseClient
                .from("productos")
                .select(
                    "id,titulo,precio,descripcion,etiquetas,imagenes,orden,posicion_x,posicion_y,created_at"
                )
                .order(
                    "orden",
                    {
                        ascending: true
                    }
                );


        if (error) {
            throw error;
        }


        productos =
            (data || [])
                .map(normalizarProducto);


        if (
            productos.length === 0
        ) {

            catalogo.innerHTML = `
                <div class="mensaje-catalogo">
                    No hay productos publicados todavía.
                </div>
            `;

            return;
        }


        ordenarProductos();

        renderizarCatalogo();

    } catch (error) {

        console.error(
            "Error cargando catálogo:",
            error
        );


        catalogo.innerHTML = `
            <div class="mensaje-catalogo">
                No se pudo cargar el catálogo.
            </div>
        `;

    }

}


/* =====================================
   NORMALIZAR PRODUCTO
===================================== */

function normalizarProducto(producto) {

    return {

        id:
            producto.id,

        titulo:
            producto.titulo ||
            "Vela Maile",

        precio:
            Number(producto.precio) ||
            0,

        etiquetas:
            convertirALista(
                producto.etiquetas
            ),

        imagenes:
            convertirALista(
                producto.imagenes
            ),

        empaque:
            producto.descripcion ||
            producto.empaque ||
            "Sin especificar",

        orden:
            Number(producto.orden) ||
            0,

        posicion_x:
            limitarPorcentaje(
                producto.posicion_x ??
                50
            ),

        posicion_y:
            limitarPorcentaje(
                producto.posicion_y ??
                50
            )

    };

}


/* =====================================
   CONVERTIR A LISTA
===================================== */

function convertirALista(valor) {

    if (
        Array.isArray(valor)
    ) {
        return valor;
    }


    if (!valor) {
        return [];
    }


    if (
        typeof valor ===
        "string"
    ) {

        try {

            const convertido =
                JSON.parse(valor);


            if (
                Array.isArray(
                    convertido
                )
            ) {

                return convertido;
            }

        } catch (error) {

            return [
                valor
            ];

        }

    }


    return [];

}


/* =====================================
   CATEGORÍA PRINCIPAL
===================================== */

function obtenerCategoriaPrincipal(
    producto
) {

    for (
        const categoria
        of prioridadCategorias
    ) {

        if (
            producto.etiquetas.includes(
                categoria
            )
        ) {

            return categoria;

        }

    }


    return "Otros";

}


/* =====================================
   ORDENAR PRODUCTOS
===================================== */

function ordenarProductos() {

    productos.sort(
        (a, b) => {

            const categoriaA =
                obtenerCategoriaPrincipal(
                    a
                );


            const categoriaB =
                obtenerCategoriaPrincipal(
                    b
                );


            let indiceA =
                prioridadCategorias.indexOf(
                    categoriaA
                );


            let indiceB =
                prioridadCategorias.indexOf(
                    categoriaB
                );


            if (
                indiceA === -1
            ) {
                indiceA =
                    999;
            }


            if (
                indiceB === -1
            ) {
                indiceB =
                    999;
            }


            if (
                indiceA !== indiceB
            ) {

                return (
                    indiceA -
                    indiceB
                );

            }


            return (
                a.orden -
                b.orden
            );

        }
    );

}


/* =====================================
   RENDERIZAR CATÁLOGO
===================================== */

function renderizarCatalogo() {

    catalogo.innerHTML =
        "";


    const grupos =
        new Map();


    productos.forEach(
        (
            producto,
            indice
        ) => {

            if (
                producto.imagenes
                    .length === 0
            ) {
                return;
            }


            const categoria =
                obtenerCategoriaPrincipal(
                    producto
                );


            if (
                !grupos.has(
                    categoria
                )
            ) {

                grupos.set(
                    categoria,
                    []
                );

            }


            grupos
                .get(categoria)
                .push({
                    producto,
                    indice
                });

        }
    );


    grupos.forEach(
        (
            productosGrupo,
            categoria
        ) => {

            const seccion =
                document.createElement(
                    "section"
                );


            seccion.className =
                "grupo-categoria";


            /* ENCABEZADO */

            const encabezado =
                document.createElement(
                    "div"
                );


            encabezado.className =
                "categoria-encabezado";


            const titulo =
                document.createElement(
                    "h2"
                );


            titulo.className =
                "categoria-titulo";


            titulo.textContent =
                categoria;


            const linea =
                document.createElement(
                    "div"
                );


            linea.className =
                "categoria-linea";


            encabezado.appendChild(
                titulo
            );


            encabezado.appendChild(
                linea
            );


            /* LISTA */

            const lista =
                document.createElement(
                    "div"
                );


            lista.className =
                "catalogo-lista";


            productosGrupo.forEach(
                (
                    item,
                    posicion
                ) => {

                    const tarjeta =
                        crearTarjeta(
                            item.producto,
                            item.indice,
                            posicion
                        );


                    lista.appendChild(
                        tarjeta
                    );

                }
            );


            seccion.appendChild(
                encabezado
            );


            seccion.appendChild(
                lista
            );


            catalogo.appendChild(
                seccion
            );

        }
    );

}


/* =====================================
   CREAR TARJETA
===================================== */

function crearTarjeta(
    producto,
    indice,
    posicion
) {

    const tarjeta =
        document.createElement(
            "article"
        );


    tarjeta.className =
        "producto-card";


    /* FOTO */

    const contenedorFoto =
        document.createElement(
            "div"
        );


    contenedorFoto.className =
        "producto-imagen-contenedor";


    const foto =
        document.createElement(
            "img"
        );


    foto.className =
        "producto-imagen";


    foto.src =
        producto.imagenes[0];


    foto.alt =
        producto.titulo;


    foto.decoding =
        "async";


    if (
        posicion < 2
    ) {

        foto.loading =
            "eager";


        foto.fetchPriority =
            "high";

    } else {

        foto.loading =
            "lazy";

    }


    foto.style.objectPosition =
        `${producto.posicion_x}% ${producto.posicion_y}%`;


    const logo =
        document.createElement(
            "img"
        );


    logo.className =
        "logo-marca-lista";


    logo.src =
        "imagenes/logo-maile.webp";


    logo.alt =
        "";


    logo.onerror =
        function () {

            this.onerror =
                null;


            this.src =
                "imagenes/logo-maile.png";

        };


    contenedorFoto.appendChild(
        foto
    );


    contenedorFoto.appendChild(
        logo
    );


    contenedorFoto.addEventListener(
        "click",
        () =>
            abrirPublicacion(
                indice
            )
    );


    /* INFORMACIÓN */

    const info =
        document.createElement(
            "div"
        );


    info.className =
        "producto-info";


    const superior =
        document.createElement(
            "div"
        );


    superior.className =
        "producto-superior";


    const marca =
        document.createElement(
            "p"
        );


    marca.className =
        "producto-marca";


    marca.textContent =
        "VELAS MAILE";


    const nombre =
        document.createElement(
            "h3"
        );


    nombre.className =
        "producto-titulo";


    nombre.textContent =
        producto.titulo;


    const precio =
        document.createElement(
            "p"
        );


    precio.className =
        "producto-precio";


    precio.textContent =
        formatearPrecio(
            producto.precio
        );


    superior.appendChild(
        marca
    );


    superior.appendChild(
        nombre
    );


    superior.appendChild(
        precio
    );


    /* BOTÓN */

    const acciones =
        document.createElement(
            "div"
        );


    acciones.className =
        "producto-acciones";


    const boton =
        document.createElement(
            "button"
        );


    boton.type =
        "button";


    boton.className =
        "boton-detalles";


    boton.textContent =
        "Ver detalles";


    boton.addEventListener(
        "click",
        () =>
            abrirPublicacion(
                indice
            )
    );


    acciones.appendChild(
        boton
    );


    info.appendChild(
        superior
    );


    info.appendChild(
        acciones
    );


    tarjeta.appendChild(
        contenedorFoto
    );


    tarjeta.appendChild(
        info
    );


    return tarjeta;

}


/* =====================================
   ABRIR PRODUCTO
===================================== */

function abrirPublicacion(
    indice
) {

    const producto =
        productos[indice];


    if (!producto) {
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


    mostrarEtiquetas(
        producto.etiquetas
    );


    crearIndicadores();


    actualizarImagen();


    modal.style.display =
        "block";


    modal.scrollTop =
        0;


    document.body.style.overflow =
        "hidden";


    precargarFotosProducto(
        producto
    );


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

        } catch (error) {

            estadoModalAgregado =
                false;

        }

    }

}


/* =====================================
   PRECARGAR FOTOS
===================================== */

function precargarFotosProducto(
    producto
) {

    if (
        !producto ||
        producto.imagenes.length <= 1
    ) {
        return;
    }


    producto.imagenes
        .slice(1)
        .forEach(
            (url) => {

                const img =
                    new Image();


                img.decoding =
                    "async";


                img.src =
                    url;

            }
        );

}


/* =====================================
   CERRAR MODAL
===================================== */

function cerrarModal() {

    modal.style.display =
        "none";


    document.body.style.overflow =
        "";


    estadoModalAgregado =
        false;

}


/* =====================================
   VOLVER
===================================== */

function volverCatalogo() {

    if (
        modal.style.display !==
        "block"
    ) {
        return;
    }


    if (
        estadoModalAgregado
    ) {

        history.back();

    } else {

        cerrarModal();

    }

}


/* =====================================
   GESTO ATRÁS
===================================== */

window.addEventListener(
    "popstate",
    () => {

        if (
            modal.style.display ===
            "block"
        ) {

            cerrarModal();

        }

    }
);


/* =====================================
   ETIQUETAS DEL MODAL
===================================== */

function mostrarEtiquetas(
    lista
) {

    etiquetasProducto.innerHTML =
        "";


    lista.forEach(
        (etiqueta) => {

            const elemento =
                document.createElement(
                    "span"
                );


            elemento.className =
                "etiqueta";


            elemento.textContent =
                etiqueta;


            etiquetasProducto
                .appendChild(
                    elemento
                );

        }
    );

}


/* =====================================
   ACTUALIZAR IMAGEN
===================================== */

function actualizarImagen() {

    const producto =
        productos[
            productoActual
        ];


    if (
        !producto ||
        !producto.imagenes.length
    ) {
        return;
    }


    imagenGrande.src =
        producto.imagenes[
            fotoActual
        ];


    imagenGrande.alt =
        `${producto.titulo} - Foto ${fotoActual + 1}`;


    imagenGrande.style.objectPosition =
        `${producto.posicion_x}% ${producto.posicion_y}%`;


    actualizarIndicadores();

    actualizarFlechas();

    actualizarWhatsapp(
        producto
    );

}


/* =====================================
   FOTO SIGUIENTE
===================================== */

function fotoSiguiente() {

    const producto =
        productos[
            productoActual
        ];


    if (!producto) {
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


/* =====================================
   FOTO ANTERIOR
===================================== */

function fotoAnterior() {

    if (
        fotoActual > 0
    ) {

        fotoActual--;

        actualizarImagen();

    }

}


/* =====================================
   FLECHAS
===================================== */

function actualizarFlechas() {

    const producto =
        productos[
            productoActual
        ];


    if (!producto) {
        return;
    }


    flechaIzquierda.disabled =
        fotoActual === 0;


    flechaIzquierda.style.opacity =
        fotoActual === 0
            ? ".3"
            : "1";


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


/* =====================================
   INDICADORES
===================================== */

function crearIndicadores() {

    indicadores.innerHTML =
        "";


    const producto =
        productos[
            productoActual
        ];


    if (!producto) {
        return;
    }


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


/* =====================================
   INDICADOR ACTIVO
===================================== */

function actualizarIndicadores() {

    indicadores
        .querySelectorAll(
            ".punto"
        )
        .forEach(
            (
                punto,
                indice
            ) => {

                punto.classList.toggle(
                    "activo",
                    indice ===
                    fotoActual
                );

            }
        );

}


/* =====================================
   WHATSAPP
===================================== */

function actualizarWhatsapp(
    producto
) {

    const foto =
        producto.imagenes[
            fotoActual
        ];


    let mensaje =
`Hola, vi el catálogo de Velas Maile y estoy interesada en:

🕯️ ${producto.titulo}

💰 Precio por docena:
${formatearPrecio(producto.precio)}

📦 Empaque:
${producto.empaque}

📷 Esta es la vela que estoy viendo:
${foto}

¿Me puedes dar más información?`;


    botonWhatsapp.href =
        "https://wa.me/573008866132?text=" +
        encodeURIComponent(
            mensaje
        );

}


/* =====================================
   SWIPE MÁS PRECISO
===================================== */

if (carrusel) {

    carrusel.addEventListener(
        "pointerdown",
        (evento) => {

            inicioX =
                evento.clientX;


            inicioY =
                evento.clientY;

        }
    );


    carrusel.addEventListener(
        "pointerup",
        (evento) => {

            const distanciaX =
                evento.clientX -
                inicioX;


            const distanciaY =
                evento.clientY -
                inicioY;


            if (
                Math.abs(distanciaX) <
                35
            ) {
                return;
            }


            if (
                Math.abs(distanciaX) <=
                Math.abs(distanciaY)
            ) {
                return;
            }


            if (
                distanciaX < 0
            ) {

                fotoSiguiente();

            } else {

                fotoAnterior();

            }

        }
    );

}


/* =====================================
   TECLADO
===================================== */

document.addEventListener(
    "keydown",
    (evento) => {

        if (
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


/* =====================================
   PRECIO
===================================== */

function formatearPrecio(
    precio
) {

    return new Intl.NumberFormat(
        "es-CO",
        {
            style:
                "currency",

            currency:
                "COP",

            maximumFractionDigits:
                0
        }
    ).format(
        Number(precio)
    );

}


/* =====================================
   PORCENTAJE
===================================== */

function limitarPorcentaje(
    valor
) {

    const numero =
        Number(valor);


    if (
        !Number.isFinite(
            numero
        )
    ) {

        return 50;

    }


    return Math.max(
        0,
        Math.min(
            100,
            numero
        )
    );

}