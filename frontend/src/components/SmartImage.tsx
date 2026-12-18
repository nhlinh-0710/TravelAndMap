import React, { useState } from 'react';
import { MapPin } from 'lucide-react';

interface SmartImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackLabel?: string;
}

export function SmartImage({ fallbackLabel, className = '', alt = '', ...props }: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !props.src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-teal-600 via-emerald-600 to-cyan-700 text-white p-4 text-center ${className}`}
      >
        <MapPin className="w-8 h-8 opacity-80 mb-1.5" />
        <span className="text-xs font-semibold line-clamp-2 opacity-90">{fallbackLabel || alt || 'Travel & Map'}</span>
      </div>
    );
  }

  return <img {...props} alt={alt} className={className} onError={() => setFailed(true)} />;
}
