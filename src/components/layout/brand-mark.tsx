import { FileText, Image as ImageIcon } from 'lucide-react';

export function BrandMark({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-[12px] bg-[#2563eb] text-white shadow-[0_8px_20px_-10px_rgba(37,99,235,0.85)] ${className}`}
      aria-hidden="true"
    >
      <FileText className="h-[46%] w-[46%] -translate-x-[8%]" strokeWidth={2.2} />
      <ImageIcon className="absolute bottom-[18%] right-[16%] h-[34%] w-[34%]" strokeWidth={2.2} />
    </span>
  );
}
