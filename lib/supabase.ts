import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// 生成浏览器指纹
export function getBrowserFingerprint(): string {
  if (typeof window === 'undefined') return '';

  const key = 'user_fingerprint';
  let fingerprint = localStorage.getItem(key);

  if (!fingerprint) {
    fingerprint = `fp_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
    localStorage.setItem(key, fingerprint);
  }

  return fingerprint;
}
