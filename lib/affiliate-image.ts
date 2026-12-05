import 'server-only';
import { urlSchema, wishlistRetailer } from './site';

const maxHtmlBytes = 512 * 1024;

export async function affiliateImage(value:string):Promise<string | null> {
  let url = URL.parse(value);
  const signal = AbortSignal.timeout(6000);
  try {
    for (let redirects = 0; url && redirects <= 4; redirects++) {
      if (!wishlistRetailer(url.href)) return null;
      const response = await fetch(url,{redirect:'manual',signal,next:{revalidate:3600},headers:{Accept:'text/html'}});
      if ([301,302,303,307,308].includes(response.status)) {
        const next = response.headers.get('location');
        await response.body?.cancel();
        url = next ? URL.parse(next,url) : null;
        continue;
      }
      const reader = response.body?.getReader();
      if (!reader) return null;
      try {
        if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) return null;
        let html = '';
        let bytes = 0;
        const decoder = new TextDecoder();
        while (bytes < maxHtmlBytes) {
          const chunk = await reader.read();
          if (chunk.done) break;
          html += decoder.decode(chunk.value.subarray(0,maxHtmlBytes-bytes),{stream:true});
          bytes += chunk.value.byteLength;
          if (/<\/head\s*>/i.test(html)) break;
        }
        const head = html.split(/<\/head\s*>/i,1)[0];
        for (const tag of head.matchAll(/<meta\b[^>]*>/gi)) {
          const attributes = Object.fromEntries([...tag[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)]
            .map(([,key,double,single])=>[key.toLowerCase(),double ?? single]));
          if (!['og:image','og:image:secure_url','twitter:image'].includes(attributes.property ?? attributes.name)) continue;
          const source = attributes.content?.trim();
          if (!source) continue;
          const image = URL.parse(source.replace(/&amp;/gi,'&'),url);
          if (image && urlSchema.safeParse(image.href).success) return image.href;
        }
        return null;
      } finally {
        await reader.cancel().catch(()=>{});
      }
    }
  } catch {
    return null;
  }
  return null;
}
