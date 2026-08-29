import { createClient } from "@supabase/supabase-js";
import type { Database } from "../types/database";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  // Fails loudly in the deployed environment if Netlify env vars are missing.
  // eslint-disable-next-line no-console
  console.error(
    "Faltan las variables de entorno VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY."
  );
}

/**
 * Cliente principal de Supabase.
 * Usado por toda la aplicación para autenticación y acceso a datos.
 * Mantiene la sesión activa del usuario (persistSession: true, comportamiento por defecto).
 */
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
