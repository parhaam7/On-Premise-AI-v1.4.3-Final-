import React from 'react';

declare const __STANDALONE_INLINE_ASSETS__: Record<string, string>;

export interface NextImageShimProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string | { src: string };
  alt: string;
  width?: number | string;
  height?: number | string;
  fill?: boolean;
  priority?: boolean;
  quality?: number;
  placeholder?: string;
  blurDataURL?: string;
  unoptimized?: boolean;
}

const Image: React.FC<NextImageShimProps> = ({
  src,
  alt,
  fill: _fill,
  priority: _priority,
  quality: _quality,
  placeholder: _placeholder,
  blurDataURL: _blurDataURL,
  unoptimized: _unoptimized,
  ...rest
}) => {
  const rawSrc = typeof src === 'string' ? src : src.src;
  const inlineMap =
    typeof __STANDALONE_INLINE_ASSETS__ !== 'undefined' ? __STANDALONE_INLINE_ASSETS__ : {};
  const resolvedSrc = inlineMap[rawSrc] ?? rawSrc;
  return <img src={resolvedSrc} alt={alt} {...rest} />;
};

export default Image;
