import type { ComponentProps } from 'react';

/**
 * Forms submit through JavaScript. Before hydration the browser would submit natively with
 * GET and put every field, passwords included, in the URL; POST keeps them out of it.
 */
export function Form(props: Omit<ComponentProps<'form'>, 'method' | 'action'>) {
  return <form {...props} method='post' />;
}
