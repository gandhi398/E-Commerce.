import { useEffect, useState } from 'react';
import type { ProductCategory } from '../types/marketplace';

interface ProductMediaProps {
  src?: string;
  alt: string;
  category?: ProductCategory | string;
  brand?: string;
  fallbackTone?: string;
  className?: string;
}

const CATEGORY_DEFAULT_PHOTO: Record<string, string> = {
  Audio: '/src/assets/images/product_flagship_headphones_1797844587810.jpg',
  Fashion: '/src/assets/images/product_festive_kurta_1797844590182.jpg',
  Watches: '/src/assets/images/product_smartwatch_pro_1797844589825.jpg',
  'Home & Decor': '/src/assets/images/product_brass_decor_1797844590247.jpg',
  Cameras: '/src/assets/images/product_mirrorless_camera_1797844588199.jpg',
  Electronics: '/src/assets/images/product_electronics_charger_1797846250579.jpg',
  Beauty: '/src/assets/images/product_beauty_parfum_1797846248954.jpg',
};

function resolveRealPhoto(src?: string, alt = '', category = ''): string {
  if (src && src.trim().length > 0) return src;
  const hay = alt.toLowerCase();

  if (hay.includes('earbud') || hay.includes('in-ear') || hay.includes('neckband') || hay.includes('earphone')) {
    return '/src/assets/images/product_audio_earbuds_1797846249134.jpg';
  }
  if (hay.includes('soundbar')) {
    return '/src/assets/images/product_electronics_soundbar_1797846246753.jpg';
  }
  if (hay.includes('speaker') || hay.includes('mic') || hay.includes('karaoke')) {
    return '/src/assets/images/product_audio_speaker_1797846597643.jpg';
  }
  if (hay.includes('saree') || hay.includes('dupatta') || hay.includes('stole')) {
    return '/src/assets/images/product_fashion_saree_1797846249411.jpg';
  }
  if (hay.includes('shirt') || hay.includes('linen') || hay.includes('cotton kurta')) {
    return '/src/assets/images/product_fashion_shirt_1797846598607.jpg';
  }
  if (hay.includes('kurta') || hay.includes('jacket') || hay.includes('sherwani') || hay.includes('bandi')) {
    return '/src/assets/images/product_festive_kurta_1797844590182.jpg';
  }
  if (hay.includes('smartwatch') || hay.includes('smart band')) {
    return '/src/assets/images/product_smartwatch_pro_1797844589825.jpg';
  }
  if (hay.includes('chronograph') || hay.includes('watch')) {
    return '/src/assets/images/product_watch_chronograph_1797846251290.jpg';
  }
  if (hay.includes('copper') || hay.includes('jug') || hay.includes('carafe') || hay.includes('urli')) {
    return '/src/assets/images/product_decor_copper_1797846598421.jpg';
  }
  if (hay.includes('lamp') || hay.includes('diya') || hay.includes('lantern')) {
    return '/src/assets/images/product_brass_decor_1797844590247.jpg';
  }
  if (hay.includes('lens') || hay.includes('filter') || hay.includes('tripod') || hay.includes('gimbal')) {
    return '/src/assets/images/product_camera_lens_1797846598953.jpg';
  }
  if (hay.includes('camera')) {
    return '/src/assets/images/product_mirrorless_camera_1797844588199.jpg';
  }
  if (hay.includes('keyboard') || hay.includes('mouse') || hay.includes('monitor') || hay.includes('ssd') || hay.includes('hub')) {
    return '/src/assets/images/product_electronics_keyboard_1797846598805.jpg';
  }
  if (hay.includes('charger') || hay.includes('power bank') || hay.includes('router')) {
    return '/src/assets/images/product_electronics_charger_1797846250579.jpg';
  }
  if (hay.includes('serum') || hay.includes('oil') || hay.includes('mask') || hay.includes('moisturizer') || hay.includes('sunscreen')) {
    return '/src/assets/images/product_beauty_serum_1797846598386.jpg';
  }
  if (hay.includes('parfum') || hay.includes('perfume') || hay.includes('mist') || hay.includes('balm')) {
    return '/src/assets/images/product_beauty_parfum_1797846248954.jpg';
  }

  return CATEGORY_DEFAULT_PHOTO[category] || '/src/assets/images/product_flagship_headphones_1797844587810.jpg';
}

export function ProductMedia({
  src,
  alt,
  category = '',
  className = '',
}: ProductMediaProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveRealPhoto(src, alt, category);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`w-full h-full bg-[#EFECE6] flex items-center justify-center p-4 text-center ${className}`}
      >
        <span className="text-xs font-medium text-[#52525B] line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
