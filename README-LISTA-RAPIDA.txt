VELAS MAILE - CATÁLOGO TIPO LISTA + RENDIMIENTO

CAMBIOS:
- Catálogo público tipo lista: foto, nombre, precio y botón Más detalles.
- Mantiene el detalle con carrusel, etiquetas, empaque y WhatsApp.
- Agrupación automática por categoría.
- Nuevas categorías: Primera Comunión y Confirmación.
- Categorías principales: Baby Shower, Infantiles, Bautizos, Primera Comunión, Confirmación, Religiosa, Matrimonios, Quinceañeras, Cumpleaños, Graduaciones, Corporativas, Cabos de año y Personalizadas.
- Portada y logo locales convertidos a WebP para cargar más rápido.
- Solo la primera miniatura se carga con prioridad; las demás usan lazy loading.
- Las fotos secundarias se precargan solo cuando se abre un producto, evitando saturar la conexión inicial.
- Nuevas fotos subidas desde el administrador se reducen a máximo 1400 px y WebP calidad 82 antes de subir a Supabase.

NO REQUIERE CAMBIOS SQL NUEVOS.

IMPORTANTE:
Las fotos antiguas que ya están en Supabase conservan su peso original. Las nuevas quedarán optimizadas automáticamente.
