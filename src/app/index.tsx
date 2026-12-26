import { Redirect } from 'expo-router';
import { useStore } from '@/state/store';

export default function Index() {
  const auth = useStore((s) => !!s.auth);
  const onboarded = useStore((s) => s.onboarded);
  return <Redirect href={!auth ? '/welcome' : onboarded ? '/inicio' : '/onboarding'} />;
}
