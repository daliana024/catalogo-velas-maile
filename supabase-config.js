const SUPABASE_URL = "https://wheowewslcmhbqchzjik.supabase.co";
const SUPABASE_KEY = "sb_publishable_9TnYfmwKv7Uxr-hIwSh0lw_cdbBOrrE";

// En el administrador sí cargamos supabase-js.
// En el catálogo público no es necesario: allí usamos fetch directo para ser más rápidos.
const supabaseClient =
    (typeof supabase !== "undefined" && supabase?.createClient)
        ? supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
        : null;
