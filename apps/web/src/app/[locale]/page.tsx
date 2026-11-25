import { unstable_rethrow } from 'next/navigation';
import { Suspense } from 'react';

import { HomePageContent } from '@/features/home';
import { LOGOUT_NOTICE, LogoutNotice } from '@/features/logout';
import { getCurrentUser } from '@/lib/auth';
import { getRefreshToken, getSessionToken } from '@/lib/session';

import { SessionRecovery } from './_components/auth/session-recovery';

async function HomeLogoutNotice({ searchParams }: Pick<PageProps<'/[locale]'>, 'searchParams'>) {
  const query = await searchParams;

  if (query[LOGOUT_NOTICE.param] !== LOGOUT_NOTICE.value) return null;
  if ((await getSessionToken()) || (await getRefreshToken())) return null;

  return <LogoutNotice />;
}

async function HomeSessionRecovery() {
  if (!(await getRefreshToken())) return null;

  try {
    if (await getCurrentUser()) return null;
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }

  return <SessionRecovery />;
}

export default function Home({ searchParams }: PageProps<'/[locale]'>) {
  return (
    <>
      <HomePageContent />
      <Suspense fallback={null}>
        <HomeLogoutNotice searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <HomeSessionRecovery />
      </Suspense>
    </>
  );
}
