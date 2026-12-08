const CAR_IMAGE_RULES: Array<{ match: RegExp; src: string }> = [
  { match: /nexon/i, src: '/cars/nexon.jpg' },
  { match: /creta/i, src: '/cars/creta.jpg' },
  { match: /seltos/i, src: '/cars/seltos.jpg' },
  { match: /scorpio/i, src: '/cars/scorpio.jpg' },
  { match: /3xo|xuv/i, src: '/cars/xuv3xo.jpg' },
  { match: /vitara/i, src: '/cars/vitara.jpg' },
  { match: /harrier/i, src: '/cars/harrier.jpg' },
  { match: /punch/i, src: '/cars/punch.jpg' },
  { match: /elevate/i, src: '/cars/elevate.jpg' },
];

export function getCarImageUrl(model?: string | null): string {
  if (!model) return '/cars/nexon.jpg';
  for (const rule of CAR_IMAGE_RULES) {
    if (rule.match.test(model)) return rule.src;
  }
  return '/cars/creta.jpg';
}
