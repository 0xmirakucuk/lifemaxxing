import { Redirect } from 'expo-router';
import { useSession } from '../stores/session';

/** Entry route: sends the user to the right place for their session state. */
export default function Index() {
  const status = useSession((s) => s.status);
  const onboarded = useSession((s) => s.onboarded);
  if (status !== 'ready') return <Redirect href="/welcome" />;
  return <Redirect href={onboarded ? '/home' : '/onboarding/areas'} />;
}
