import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchContacts } from '@/api/contacts';

/**
 * A company's address book.
 *
 * `enabled` is a parameter rather than always-on because the Add-call picker mounts it
 * inside a dialog: there is no reason to hold an open call's browser to a request for a
 * list nobody has opened yet.
 */
export function useContacts(companyId: number, enabled = true) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['contacts', companyId],
    queryFn: () => fetchContacts(token!, companyId),
    enabled: !!token && !!companyId && enabled,
  });
}
