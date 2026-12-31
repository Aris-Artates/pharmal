import type { Metadata } from 'next';
import { Branches } from '@/features/branches/branches';

export const metadata: Metadata = { title: 'Branches' };

export default function BranchesPage() {
  return <Branches />;
}
