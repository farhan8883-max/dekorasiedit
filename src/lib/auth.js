
import { writable } from 'svelte/store';
import { browser } from '$app/environment';
import { supabase } from '#lib/supabase';

export const user = writable(null);
export const authReady = writable(false);

if (browser) {
  // Ambil sesi yang tersimpan
  supabase.auth.getSession().then(({ data, error }) => {
    if (error) {
      console.error('Gagal mengambil sesi:', error.message);
    }

    user.set(data?.session?.user ?? null);
    authReady.set(true);
  });

  // Pantau perubahan login dan logout
  supabase.auth.onAuthStateChange((_event, session) => {
    user.set(session?.user ?? null);
    authReady.set(true);
  });
}
