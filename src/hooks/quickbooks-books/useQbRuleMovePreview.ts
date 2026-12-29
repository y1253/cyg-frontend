import { useQuery } from '@tanstack/react-query';
import { previewQbRuleMove } from '@/api/quickbooksBooks';
import { qbKey } from './keys';

/** What giving a description to `name` would move; '' = nothing asked. */
export function useQbRuleMovePreview(companyId: number, ruleId: number, name: string) {
  return useQuery({
    queryKey: [...qbKey(companyId), 'rule-move-preview', ruleId, name],
    queryFn: () => previewQbRuleMove(companyId, ruleId, name),
    enabled: !!ruleId && !!name,
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
}
