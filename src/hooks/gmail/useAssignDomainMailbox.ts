import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { assignDomainMailbox } from '@/api/gmail';

/**
 * step8 (2026-12-15), ADMIN: give a company `<localPart>@email.cygfinance.com`. It replaces a
 * connected Gmail / Outlook, so every mailbox query is refetched (the useDisconnectGmail set).
 */
export function useAssignDomainMailbox(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { localPart: string; displayName?: string }) =>
      assignDomainMailbox(token!, companyId, body),
    onSuccess: () => {
      for (const key of [
        ['gmail-account', companyId],
        ['gmail-emails', companyId],
        ['gmail-chats', companyId],
        ['gmail-unread-count', companyId],
        ['gmail-uncompleted-count', companyId],
        ['inbox-summary'],
      ]) {
        void qc.invalidateQueries({ queryKey: key });
      }
    },
  });
}
