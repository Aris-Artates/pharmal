import type { Branch, BranchUpdate, NewBranch } from '@pharmal/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { usePharmacy } from '../session/portal-shell';

export function useBranches() {
  const { id } = usePharmacy();
  return useQuery({ queryKey: ['branches', id], queryFn: () => api.branches(id) });
}

/** Saves a new branch, or changes to the one with this id. */
export function useSaveBranch() {
  const { id: pharmacyId } = usePharmacy();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: { id?: undefined; details: NewBranch } | { id: string; details: BranchUpdate }) =>
      change.id === undefined
        ? api.addBranch(pharmacyId, change.details)
        : api.updateBranch(pharmacyId, change.id, change.details),
    onSuccess: (saved) => {
      queryClient.setQueryData<Branch[]>(
        ['branches', pharmacyId],
        (branches) =>
          branches &&
          [...branches.filter((b) => b.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name)),
      );
    },
  });
}
