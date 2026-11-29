import type { ComponentProps } from 'react';

type LocalizedHref = string | { pathname: string; query?: Record<string, string> };

function formatHref(href: LocalizedHref) {
  if (typeof href === 'string') return href;

  const search = new URLSearchParams(href.query).toString();
  return search ? `${href.pathname}?${search}` : href.pathname;
}

/** Test double for next-intl's Link that renders object locations as real URLs. */
export function LocalizedLink({
  href,
  ...props
}: Omit<ComponentProps<'a'>, 'href'> & { href: LocalizedHref }) {
  return <a {...props} href={formatHref(href)} />;
}
