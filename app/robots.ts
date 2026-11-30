import type { MetadataRoute } from 'next';
import { origin } from '@/lib/supabase';
export default function robots():MetadataRoute.Robots {
  return {rules:{userAgent:'*',allow:'/',disallow:['/dashboard','/auth/','/login']},sitemap:new URL('/sitemap.xml',origin).href};
}
