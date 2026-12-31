import { FileText, Image as ImageIcon } from 'lucide-react';

export function BrandMark({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <span
      className={`icon-tile-solid relative inline-flex items-center justify-center rounded-[11px] text-white ${className}`}
      aria-hidden="true"
    >
      <FileText className="h-[46%] w-[46%] -translate-x-[8%]" strokeWidth={2.2} />
      <ImageIcon className="absolute bottom-[18%] right-[16%] h-[34%] w-[34%]" strokeWidth={2.2} />
    </span>
  );
}
