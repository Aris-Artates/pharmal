import type { Metadata } from 'next';
import { SignIn } from '@/features/session/sign-in';

export const metadata: Metadata = { title: 'Sign in' };

export default function SignInPage() {
  return <SignIn />;
}
