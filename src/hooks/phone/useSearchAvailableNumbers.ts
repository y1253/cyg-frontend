import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { searchAvailableNumbers } from '@/api/phone';

/**
 * Number search, as a MUTATION rather than a query on purpose.
 *
 * It is user-initiated after the admin types an area code, it is slow, and every call
 * hits a paid provider — so it must never auto-refetch on window focus or remount the
 * way a query would.
 */
export function useSearchAvailableNumbers() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: (params: Parameters<typeof searchAvailableNumbers>[1]) =>
      searchAvailableNumbers(token!, params),
  });
}
