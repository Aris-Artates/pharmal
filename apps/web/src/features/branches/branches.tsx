'use client';

import { explainError, type Branch } from '@pharmal/contracts';
import { useState } from 'react';
import { Button } from '@/ui/button';
import { Icon } from '@/ui/icon';
import { LoadState } from '@/ui/load-state';
import { PanelHeader } from '@/ui/panel-header';
import { useToast } from '@/ui/toast';
import { BranchDialog } from './branch-dialog';
import { useBranches, useSaveBranch } from './use-branches';

const STATUS = {
  live: { label: 'Live', look: 'bg-green text-white' },
  draft: { label: 'Draft', look: 'bg-cream text-ink' },
  hidden: { label: 'Hidden', look: 'bg-line text-ink' },
};

export function Branches() {
  const branches = useBranches();
  const [editing, setEditing] = useState<Branch | 'new'>();
  return (
    <>
      <PanelHeader title="Branches">
        {branches.data && (
          <Button look="ink" onClick={() => setEditing('new')} className="justify-between max-sm:w-full sm:min-w-64">
            Add a branch
            <Icon name="plus" />
          </Button>
        )}
      </PanelHeader>
      {!branches.data && <LoadState query={branches} label="Loading branches" />}
      {branches.data?.length === 0 && (
        <p className="px-(--edge) py-8 text-lg">
          Add your first branch and put it on the map, so shoppers can find it.
        </p>
      )}
      <ul>
        {branches.data?.map((branch) => (
          <BranchRow key={branch.id} branch={branch} onEdit={() => setEditing(branch)} />
        ))}
      </ul>
      {editing && (
        <BranchDialog {...(editing !== 'new' && { branch: editing })} onClose={() => setEditing(undefined)} />
      )}
    </>
  );
}

function BranchRow({ branch, onEdit }: { branch: Branch; onEdit: () => void }) {
  const { label, look } = STATUS[branch.status];
  return (
    <li className="grid grid-cols-3 border-b-2 border-ink bg-white lg:grid-cols-[1fr_8rem_7rem_20rem]">
      <div className="px-(--edge) py-5 max-lg:col-span-2">
        <h2 className="font-display text-[2rem] leading-[0.9]">{branch.name}</h2>
        <p className="mt-1.5 text-lg">
          {branch.addressLine}, {branch.city}
        </p>
        {!branch.pin && <p className="text-amber">Needs a map pin before it can go live</p>}
      </div>
      <p className="flex flex-col justify-center px-(--edge) text-right lg:px-0 lg:text-left">
        <span className="font-display text-[2rem] leading-[0.9]">{branch.listings}</span>{' '}
        {branch.listings === 1 ? 'item' : 'items'}
      </p>
      <p className={`flex items-center px-(--edge) py-2 font-bold lg:justify-center lg:px-2 ${look}`}>{label}</p>
      <div className="grid auto-cols-fr grid-flow-col max-lg:col-span-2">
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
      className={isLive ? 'border-l-2 border-white' : ''}
    >
      {isLive ? 'Hide' : 'Go live'}
    </Button>
  );
}
