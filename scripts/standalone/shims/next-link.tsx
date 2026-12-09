import React from 'react';

export interface NextLinkShimProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string | { pathname?: string };
  prefetch?: boolean;
  replace?: boolean;
  scroll?: boolean;
}

const Link = React.forwardRef<HTMLAnchorElement, NextLinkShimProps>(
  ({ href, prefetch: _prefetch, replace: _replace, scroll: _scroll, ...rest }, ref) => {
    const resolvedHref = typeof href === 'string' ? href : (href?.pathname ?? '#');
    return <a ref={ref} href={resolvedHref} {...rest} />;
  }
);

Link.displayName = 'StandaloneNextLinkShim';

export default Link;
