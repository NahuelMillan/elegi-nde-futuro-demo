// Conexión pública a Supabase (proyecto «Elige tu futuro.py»).
// La URL y la clave publicable son públicas por diseño: solo permiten lo que dejan las reglas de seguridad (RLS)
// de la base, es decir, leer el catálogo y enviar formularios. NUNCA pongas acá la clave service_role ni una secreta.
// Si existe un archivo .env con PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_ANON_KEY, se usan esos valores.
export const SUPABASE_URL: string = import.meta.env.PUBLIC_SUPABASE_URL || 'https://upchxnzlqdrhujcguovq.supabase.co';
export const SUPABASE_CLAVE_PUBLICA: string = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_lysF24XGnDHXdlVQWSrlEg_j4V2tN0j';
