import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import {
  mergeCustomerItems,
  removeCustomerItemRule,
  removeCustomerNameRule,
  saveCustomerItemRule,
  saveCustomerNameRule,
  type CustomerRulesView,
  type RuleMatchType,
} from '@/api/customerRules';

/** One manager change to a customer rule — every route answers the fresh view. */
export type CustomerRuleChange =
  | {
      action: 'save-name';
      matchType: RuleMatchType;
      matchKey: string;
      name: string | null;
      category: string | null;
    }
  | { action: 'remove-name'; matchType: RuleMatchType; matchKey: string }
  | { action: 'save-item'; itemKey: string; category: string }
  | { action: 'remove-item'; itemKey: string }
  | { action: 'merge-items'; from: string; into: string };

export function useChangeCustomerRule(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (c: CustomerRuleChange): Promise<CustomerRulesView> => {
      switch (c.action) {
        case 'save-name':
          return saveCustomerNameRule(token!, companyId, {
            matchType: c.matchType,
            matchKey: c.matchKey,
            name: c.name,
            category: c.category,
          });
        case 'remove-name':
          return removeCustomerNameRule(token!, companyId, {
            matchType: c.matchType,
            matchKey: c.matchKey,
          });
        case 'save-item':
          return saveCustomerItemRule(token!, companyId, {
            itemKey: c.itemKey,
            category: c.category,
          });
        case 'remove-item':
          return removeCustomerItemRule(token!, companyId, { itemKey: c.itemKey });
        case 'merge-items':
          return mergeCustomerItems(token!, companyId, { from: c.from, into: c.into });
      }
    },
    onSuccess: (view) => {
      qc.setQueryData(['customer-rules', companyId], view);
      // 2026-12-01: the Receipt items are paged (`useItemsPages`).
      void qc.invalidateQueries({ queryKey: ['customer-rules', companyId, 'items-page'] });
      // A rename / new category moves the name in the Names list and the Bank tab too.
      void qc.invalidateQueries({ queryKey: ['customer-names', companyId] });
      void qc.invalidateQueries({ queryKey: ['customer-names-full', companyId] });
      void qc.invalidateQueries({ queryKey: ['bank-transactions', companyId] });
    },
  });
}
