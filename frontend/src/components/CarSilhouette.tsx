import React from 'react';

export function CarSilhouette({
  color = '#1E3A8A',
  width = 180,
  height = 80,
}: {
  color?: string;
  width?: number;
  height?: number;
}) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 220 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <ellipse cx="110" cy="84" rx="86" ry="7" fill="rgba(15, 23, 42, 0.14)" />
      <path
        d="M28 58 L38 35 C42 27 51 22 62 22 L126 22 C139 22 150 27 160 36 L186 41 C195 43 200 49 200 57 L200 66 C200 70 197 73 192 73 L32 73 C27 73 24 69 24 64 Z"
        fill={color}
      />
      <path
        d="M54 41 L64 28 L104 28 L104 41 Z M110 28 L128 28 C137 28 144 32 150 41 L110 41 Z"
        fill="#E2E8F0"
        opacity="0.92"
      />
      <circle cx="62" cy="73" r="14" fill="#0F172A" />
      <circle cx="62" cy="73" r="6" fill="#CBD5E1" />
      <circle cx="164" cy="73" r="14" fill="#0F172A" />
      <circle cx="164" cy="73" r="6" fill="#CBD5E1" />
      <rect x="188" y="48" width="10" height="5" rx="2" fill="#FEF08A" />
    </svg>
  );
}
