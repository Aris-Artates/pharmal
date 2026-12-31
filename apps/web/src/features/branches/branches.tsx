'use client';

import { explainError, type Branch } from '@pharmal/contracts';
import { useState } from 'react';
import { Badge } from '@/ui/badge';
import { Button } from '@/ui/button';
import { LoadState } from '@/ui/load-state';
import { useToast } from '@/ui/toast';
import { BranchDialog } from './branch-dialog';
import { useBranches, useSaveBranch } from './use-branches';

const STATUS = {
  live: { tone: 'green', label: 'Live' },
  draft: { tone: 'amber', label: 'Draft' },
  hidden: { tone: 'plain', label: 'Hidden' },
} as const;

export function Branches() {
  const branches = useBranches();
  const [editing, setEditing] = useState<Branch | 'new'>();
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Branches</h1>
        {branches.data && <Button onClick={() => setEditing('new')}>Add a branch</Button>}
      </div>
      {!branches.data && <LoadState query={branches} label="Loading branches" />}
      {branches.data?.length === 0 && (
        <p className="mt-6 rounded-lg border border-line bg-white p-6">
          Add your first branch and put it on the map, so shoppers can find it.
        </p>
      )}
      {branches.data && branches.data.length > 0 && (
        <ul className="mt-6 divide-y divide-line rounded-lg border border-line bg-white">
          {branches.data.map((branch) => (
            <BranchRow key={branch.id} branch={branch} onEdit={() => setEditing(branch)} />
          ))}
        </ul>
      )}
      {editing && (
        <BranchDialog {...(editing !== 'new' && { branch: editing })} onClose={() => setEditing(undefined)} />
      )}
    </>
  );
}

function BranchRow({ branch, onEdit }: { branch: Branch; onEdit: () => void }) {
  const { tone, label } = STATUS[branch.status];
  return (
    <li className="grid gap-x-6 gap-y-3 px-4 py-4 md:grid-cols-[1fr_7rem_auto] md:items-center md:px-5">
      <div>
        <h2 className="flex items-center gap-2.5 text-lg font-semibold">
          {branch.name} <Badge tone={tone}>{label}</Badge>
        </h2>
        <p className="text-soft">
          {branch.addressLine}, {branch.city}
        </p>
        {!branch.pin && <p className="text-amber">Needs a map pin before it can go live</p>}
      </div>
      <p className="tabular-nums max-md:-mt-2">{branch.listings === 0 ? 'No items' : `${branch.listings} items`}</p>
      <div className="flex gap-2 md:justify-end">
        <Button look={branch.pin ? 'quiet' : 'solid'} onClick={onEdit} aria-label={`Edit ${branch.name}`}>
          {branch.pin ? 'Edit' : 'Place the pin'}
        </Button>
        {branch.pin && <Visibility branch={branch} />}
      </div>
    </li>
  );
}

/** Shows the branch to shoppers, or takes it out of their search. */
function Visibility({ branch }: { branch: Branch }) {
  const save = useSaveBranch();
  const toast = useToast();
  const isLive = branch.status === 'live';

  function change(status: 'live' | 'hidden') {
    save.mutate(
      { id: branch.id, details: { status } },
      {
        onSuccess: () =>
          toast({
            message:
              status === 'live' ? `Shoppers can find ${branch.name} now.` : `${branch.name} is hidden from shoppers.`,
            action: { label: 'Undo', run: () => change(status === 'live' ? 'hidden' : 'live') },
          }),
        onError: (error) => toast({ tone: 'error', message: `Not saved. ${explainError(error).title}` }),
      },
    );
  }

  return (
    <Button
      look={isLive ? 'quiet' : 'solid'}
      disabled={save.isPending}
      onClick={() => change(isLive ? 'hidden' : 'live')}
      aria-label={isLive ? `Hide ${branch.name}` : `Go live with ${branch.name}`}
      className="min-w-24"
    >
      {isLive ? 'Hide' : 'Go live'}
    </Button>
  );
}
