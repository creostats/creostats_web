'use client';

import { useState } from 'react';
import { uploadCreatorImage } from '../actions';

export function ProductMediaFields({icon,cover}:{icon?:string|null;cover?:string|null}) {
  return <fieldset className="stack featured-controls">
    <legend>Product artwork · Pro</legend>
    <ProductImageField kind="product-icon" initial={icon} name="icon_path" label="Product icon"/>
    <ProductImageField kind="product-cover" initial={cover} name="cover_path" label="Cover image"/>
    <small>PNG, JPEG or WebP up to 900 KB each.</small>
  </fieldset>;
}

function ProductImageField({kind,initial,name,label}:{
  kind:'product-icon'|'product-cover';initial?:string|null;name:string;label:string;
}) {
  const [path,setPath] = useState(initial ?? '');
  const [uploading,setUploading] = useState(false);
  const [error,setError] = useState('');
  return <div className="stack">
    <input type="hidden" name={name} value={path}/>
    <label>{label}<input type="file" disabled={uploading} accept="image/png,image/jpeg,image/webp" onChange={async event=>{
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = '';
      if (!file) return;
      const payload = new FormData();
      payload.set('kind',kind);
      payload.set('file',file);
      setUploading(true);
      setError('');
      try {
        const result = await uploadCreatorImage(payload);
        if (result.path) setPath(result.path);
        else setError(result.error ?? 'Upload failed.');
      } catch {
        setError('Upload failed.');
      } finally {
        setUploading(false);
      }
    }}/></label>
    {uploading && <p role="status">Uploading {label.toLowerCase()}…</p>}
    {error && <p role="alert">{error}</p>}
    {path && <div className="row">
      <img className="store-artwork-preview" src={process.env.NEXT_PUBLIC_SUPABASE_URL+'/storage/v1/object/public/creator-media/'+path} alt={label}/>
      <button type="button" disabled={uploading} onClick={()=>setPath('')}>Remove</button>
    </div>}
  </div>;
}
