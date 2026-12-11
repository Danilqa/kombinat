import { useOptimistic, useTransition } from 'react';
import type { MutateFunctionRest, UseMutationResult } from '@tanstack/react-query';

export function useTransitionMutation<Data, Variables, OnMutateResult>(
  mutation: UseMutationResult<Data, Error, Variables, OnMutateResult>,
) {
  const [isPending, startTransition] = useTransition();
  const [pendingVariables, setPendingVariables] = useOptimistic<Variables | undefined>(undefined);

  function mutate(...rest: MutateFunctionRest<Data, Error, Variables, OnMutateResult>) {
    if (isPending) return;
    startTransition(async () => {
      setPendingVariables(rest[0]);
      await mutation.mutateAsync(...rest).catch(() => undefined);
    });
  }

  return { ...mutation, isPending, pendingVariables, mutate };
}
