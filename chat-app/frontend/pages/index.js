import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from './_app';

export default function Home() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user) {
      router.push('/users');
    } else {
      router.push('/signin');
    }
  }, [user, router]);

  return <div>Loading...</div>;
}
