import { FileText, Image as ImageIcon } from 'lucide-react';

export function BrandMark({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-[13px] bg-[linear-gradient(145deg,#3b82f6,#1d4ed8_55%,#1e3a8a)] text-white shadow-[0_10px_24px_-12px_rgba(29,78,216,0.9)] ring-1 ring-white/25 ${className}`}
      aria-hidden="true"
    >
      <FileText className="h-[46%] w-[46%] -translate-x-[8%]" strokeWidth={2.2} />
      <ImageIcon className="absolute bottom-[18%] right-[16%] h-[34%] w-[34%]" strokeWidth={2.2} />
    </span>
  );
}
