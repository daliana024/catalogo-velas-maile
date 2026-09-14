VELAS MAILE - RENDIMIENTO MÁXIMO

Cambios principales:
- El catálogo público ya NO carga la librería completa supabase-js. Usa REST/fetch directo.
- Caché local del catálogo: en visitas siguientes se muestra casi inmediatamente y luego se actualiza.
- Las fotos del listado se cargan con IntersectionObserver solo cuando se acercan a la pantalla.
- Solo las primeras 2 fotos visibles reciben carga inmediata.
- El carrusel mantiene en memoria la foto anterior y siguiente para responder más rápido.
- El swipe muestra movimiento visual mientras se arrastra y usa un umbral táctil menor y más preciso.
- Si una publicación tiene una sola foto, NO se muestran flechas ni puntos.
- Botones de categoría simplificados, táctiles y sin efectos pesados.
- Se eliminaron backdrop-filter/blur y varias sombras costosas para mejorar teléfonos de baja gama.
- Nuevas fotos subidas desde el administrador se reducen a máximo 1200 px y WebP calidad 0.78.
- Se quitaron imágenes demo y PNG locales pesados que ya no se utilizaban. Portada y logo quedan en WebP.

IMPORTANTE:
Las fotos antiguas que ya están en Supabase conservan su peso original. Para obtener el máximo rendimiento absoluto, conviene reemplazarlas gradualmente por versiones WebP optimizadas desde el administrador.
