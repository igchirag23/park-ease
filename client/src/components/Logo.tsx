import { Car } from 'lucide-react';

interface LogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

export function Logo({ variant = 'dark', size = 'md' }: LogoProps) {
  const iconBox =
    size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-11 w-11 rounded-xl' : 'h-9 w-9 rounded-xl';
  const iconSize = size === 'sm' ? 17 : size === 'lg' ? 22 : 19;
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconBox} bg-blue-600 text-white flex items-center justify-center shadow-sm shadow-blue-600/30`}
      >
        <Car size={iconSize} strokeWidth={2.2} />
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`${textSize} font-bold tracking-tight ${
            variant === 'light' ? 'text-white' : 'text-slate-900'
          }`}
        >
          Park<span className="text-blue-500">Ease</span>
        </span>
        <span
          className={`text-[10px] font-medium tracking-wider uppercase mt-0.5 ${
            variant === 'light' ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          Smart Parking
        </span>
      </div>
    </div>
  );
}
