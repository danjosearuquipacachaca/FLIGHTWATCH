import { createClient } from "@supabase/supabase-js";
import type { Database } from "../types/database";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

/**
 * Segundo cliente de Supabase — EXCLUSIVO para crear usuarios (signUp).
 *
 * Motivo: si usáramos el cliente principal para llamar a supabase.auth.signUp(),
 * la sesión del navegador se reemplazaría por la sesión del usuario recién creado,
 * y el administrador quedaría deslogueado de su propia sesión.
 *
 * Este cliente:
 * - Usa el mismo proyecto y la misma anon key.
 * - Tiene `persistSession: false` y `autoRefreshToken: false`, por lo que NUNCA
 *   toca el localStorage de sesión ni interfiere con la sesión del cliente principal.
 * - Se usa únicamente para signUp() desde el panel /admin/users.
 *
 * No debe usarse como cliente general de la aplicación ni para ninguna otra operación.
 */
export const supabaseAdminCreation = createClient<Database>(
  supabaseUrl,
  supabaseAnonKey,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  }
);
