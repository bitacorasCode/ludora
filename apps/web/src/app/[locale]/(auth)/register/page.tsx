import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { RegisterFormSkeleton, RegisterPageContent } from '@/features/register';
import { AUTH_RETURN_TO_PARAM, getAuthReturnTo } from '@/lib/auth/return-to';

import { GuestOnly } from '../../_components/auth/guest-only';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/register'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Register' });

  return {
    title: t('title'),
    description: t('metadataDescription'),
  };
}

export default async function RegisterPage({
  params,
  searchParams,
}: PageProps<'/[locale]/register'>) {
  const { locale } = await params;
  const content = searchParams.then((query) => {
    const returnTo = getAuthReturnTo(query[AUTH_RETURN_TO_PARAM]);

    return (
      <GuestOnly locale={locale} redirectTo={returnTo} fallback={<RegisterFormSkeleton />}>
        <RegisterPageContent returnTo={returnTo} />
      </GuestOnly>
    );
  });

  return <Suspense fallback={<RegisterFormSkeleton />}>{content}</Suspense>;
}
