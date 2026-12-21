import { useEffect, useState } from 'react';
import { fetchBlob } from '../services/api';

export default function Avatar({ name = '', hasPhoto, size = 'h-10 w-10', text = 'text-sm', version = 0 }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let url, dead = false;
    if (hasPhoto) fetchBlob('/auth/photo').then((b) => { if (!dead) { url = URL.createObjectURL(b); setSrc(url); } }).catch(() => {});
    else setSrc(null);
    return () => { dead = true; if (url) URL.revokeObjectURL(url); };
  }, [hasPhoto, version]);
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return src ? <img src={src} alt={name} className={`${size} rounded-full object-cover ring-2 ring-white`} /> : <span className={`${size} ${text} grid shrink-0 place-items-center rounded-full bg-brand-600 font-bold text-white ring-2 ring-white`}>{initials || '?'}</span>;
}
