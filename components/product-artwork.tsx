import { BookOpen, CalendarDays, FileText, Layers, MessageCircle, Package, Play, Sparkles } from 'lucide-react';
import { productTypes } from '@/lib/store';

const appearances = {
  ebook:[BookOpen,'sky'], pdf:[FileText,'sky'], guide:[FileText,'sky'],
  notion:[Layers,'lilac'], preset:[Sparkles,'peach'], course:[Play,'lilac'],
  consultation:[CalendarDays,'mint'], whatsapp_consultation:[MessageCircle,'mint'],
  whatsapp_community:[MessageCircle,'mint'], membership:[Layers,'lilac'],
  other:[Package,'peach'],
} as const;

export function ProductArtwork({kind,icon,cover}:{kind:string;icon?:string|null;cover?:string|null}) {
  const [Icon,tone] = Object.hasOwn(appearances,kind) ? appearances[kind as keyof typeof productTypes] : appearances.other;
  const root = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const media = root + '/storage/v1/object/public/creator-media/';
  return <div className="store-card-art" data-tone={tone}>
    {root && cover && <img className="store-card-cover" src={media+cover} alt="" loading="lazy"/>}
    <span className="store-card-icon">
      {root && icon ? <img src={media+icon} alt="" loading="lazy"/> : <Icon aria-hidden="true" size={27}/>}
    </span>
  </div>;
}
