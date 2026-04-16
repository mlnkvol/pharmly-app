import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://xurjcpimgwqolsmcpijl.supabase.co';
const supabaseAnonKey = 'sb_publishable_lp1PwcI9RcBXpeRJB41Vrw_gPX4mnOv';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});