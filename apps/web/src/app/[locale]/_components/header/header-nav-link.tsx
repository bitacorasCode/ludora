'use client';

import { type ComponentProps, type ReactNode, Suspense } from 'react';

import { SideMenuClose } from '@/components/overlays/side-menu';
import { buttonVariants } from '@/components/ui/button';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

type HeaderNavLinkProps = {
  href: ComponentProps<typeof Link>['href'];
  children: ReactNode;
  isSideMenu?: boolean;
};

export function HeaderNavLink(props: HeaderNavLinkProps) {
  return (
    <Suspense fallback={<HeaderNavLinkContent {...props} />}>
      <HeaderNavLinkWithActiveState {...props} />
    </Suspense>
  );
}

function HeaderNavLinkWithActiveState(props: HeaderNavLinkProps) {
  const pathname = usePathname();

  return <HeaderNavLinkContent {...props} isActive={pathname === props.href} />;
}

function HeaderNavLinkContent({
  href,
  children,
  isSideMenu,
  isActive = false,
}: HeaderNavLinkProps & { isActive?: boolean }) {
  const link = (
    <Link
      href={href}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        buttonVariants({ variant: isActive ? 'secondary' : 'ghost', size: 'sm' }),
        isSideMenu && 'h-auto min-h-8 justify-start py-1',
        isActive &&
          '[&_[data-slot=header-nav-label]]:underline [&_[data-slot=header-nav-label]]:decoration-2 [&_[data-slot=header-nav-label]]:underline-offset-4',
      )}
    >
      {typeof children === 'string' ? (
        <span data-slot='header-nav-label'>{children}</span>
      ) : (
        children
      )}
    </Link>
  );

  return isSideMenu ? <SideMenuClose asChild>{link}</SideMenuClose> : link;
}
