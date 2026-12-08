import React from 'react';
import { getCarImageUrl } from '@/lib/car-images';

export function CarSilhouette({
  model,
  width,
  height,
  className = '',
}: {
  model?: string;
  color?: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  const src = getCarImageUrl(model);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={model ? `${model} vehicle` : 'Vehicle photo'}
      className={`car-photo ${className}`.trim()}
      style={{
        width: width ? `${width}px` : '100%',
        height: height ? `${height}px` : '100%',
        objectFit: 'cover',
        display: 'block',
      }}
    />
  );
}
