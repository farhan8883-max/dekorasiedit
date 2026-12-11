1import { createClient } from "@supabase/supabase-js";
2import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY } from "$env/static/public"
3
4const supabaseUrl = PUBLIC_SUPABASE_URL;
5const supabaseKey = PUBLIC_SUPABASE_PUBLISHABLE_KEY;
6
7export const supabase = createClient(supabaseUrl, supabaseKey);