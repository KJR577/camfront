export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#2563eb" />
      <path d="M24 10 8 18l16 8 16-8-16-8Z" fill="#fff" />
      <path d="M14 23v7c0 2.5 4.5 5 10 5s10-2.5 10-5v-7l-10 5-10-5Z" fill="#bfdbfe" />
      <circle cx="40" cy="20" r="2" fill="#fff" />
    </svg>
  );
}
export default function Logo({ light = false, size = 'h-9 w-9', text = 'text-xl' }) {
  return <span className="inline-flex items-center gap-2.5"><LogoMark className={size} /><span className={`${text} font-extrabold tracking-tight ${light ? 'text-white' : 'text-navy-800'}`}>Campus<span className="text-brand-500">360</span></span></span>;
}
