import React from 'react';
import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ size = 'md', message = null, className = '' }) {
  const sizeMap = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
  };

  return (
    <div className={`flex flex-col items-center justify-center p-6 text-[#274245] ${className}`}>
      <Loader2 className={`${sizeMap[size] || sizeMap.md} animate-spin text-[#274245]`} />
      {message && <p className="mt-3 text-sm font-medium text-[#274245]/80">{message}</p>}
    </div>
  );
}

export default LoadingSpinner;
