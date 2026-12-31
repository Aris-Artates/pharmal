'use client';

import { explainError, type Branch, type Place } from '@pharmal/contracts';
import { useQuery } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Field } from '@/ui/field';
import { useToast } from '@/ui/toast';
import { useSaveBranch } from './use-branches';

const PinMap = dynamic(() => import('./pin-map'), {
  ssr: false,
  loading: () => <p className="grid h-64 place-items-center rounded-md bg-ground text-soft">Loading the map</p>,
});

const PHILIPPINES = { lat: 12.3, lng: 122.6, zoom: 4.6 };

/** Adds a branch, or edits the one it is given. */
export function BranchDialog({ branch, onClose }: { branch?: Branch; onClose: () => void }) {
  const save = useSaveBranch();
  const toast = useToast();
  const cities = useQuery({ queryKey: ['cities'], queryFn: api.cities });
  const [city, setCity] = useState(branch?.city ?? '');
  const [pin, setPin] = useState<Place | null>(branch?.pin ?? null);
  const known = cities.data?.find(({ name }) => name.toLowerCase() === city.trim().toLowerCase());

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = new FormData(event.currentTarget);
    const details = {
      name: String(typed.get('name')),
      addressLine: String(typed.get('addressLine')),
      city,
      ...(pin && { pin }),
    };
    save.mutate(branch ? { id: branch.id, details } : { details }, {
      onSuccess: (saved) => {
        const next = saved.status === 'draft' && saved.pin ? ' Go live when it is ready for shoppers.' : '';
        toast({ message: `${saved.name} is saved.${next}` });
        onClose();
      },
    });
  }

  return (
    <Dialog title={branch ? `Edit ${branch.name}` : 'Add a branch'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="name" label="Branch name" defaultValue={branch?.name} required maxLength={80} />
          <Field
            label="City"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            autoComplete="off"
            required
            maxLength={80}
          />
        </div>
        <Field
          name="addressLine"
          label="Street address"
          defaultValue={branch?.addressLine}
          autoComplete="off"
          required
          maxLength={160}
        />
        <div>
          <p className="font-semibold">Map pin</p>
          <p role="status" className="mb-2 text-soft">
            {pin
              ? `At ${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}. Drag it to your front door.`
              : 'Click the map where your front door is.'}
          </p>
          <PinMap
            pin={pin}
            start={known ? { lat: known.lat, lng: known.lng, zoom: 13 } : PHILIPPINES}
            onPlace={setPin}
          />
        </div>
        {save.isError && (
          <p role="alert" className="text-red">
            {explainError(save.error).title}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button look="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending}>
            Save
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
