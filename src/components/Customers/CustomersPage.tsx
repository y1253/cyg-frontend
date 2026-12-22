import { useSearchParams } from 'react-router-dom';
import { PaymentsPanel } from './billing/PaymentsPanel';
import { CustomerSiteShell } from './CustomerSiteShell';
import { CUSTOMER_SITE_TABS, type CustomerSiteTab } from './customer-site-tabs';
import { IntakeNumbersPanel } from './intake/IntakeNumbersPanel';
import { AiInstructionsPanel } from './ai/AiInstructionsPanel';
import { AiRulesPanel } from './ai/AiRulesPanel';
import { FeatureRequestsPanel } from './requests/FeatureRequestsPanel';
import { VoicePanel } from './voice/VoicePanel';
import { ProspectsPanel } from './prospects/ProspectsPanel';
import { CustomerInboxPanel } from './inbox/CustomerInboxPanel';
import { SubscriptionsPanel } from './billing/SubscriptionsPanel';
import { TransactionsPanel } from './billing/TransactionsPanel';
import { PromoCodesPanel } from './billing/PromoCodesPanel';
import { CostsPanel } from './costs/CostsPanel';
import { CustomersList } from './CustomersList';

/**
 * ADMIN: the public site (cygfinance.com) — its customers, the numbers they text receipts
 * to, subscriptions, transactions, promo codes and the old payments. The tab lives in `?tab=` so a link (or a reload) lands on the same one.
 */
export function CustomersPage() {
  const [params] = useSearchParams();
  // Old links: `phone-costs` merged into Costs; `pricing` (pay-per-Generate) became Subscriptions.
  const legacy: Record<string, CustomerSiteTab> = { 'phone-costs': 'costs', pricing: 'subscriptions' };
  const raw = legacy[params.get('tab') ?? ''] ?? params.get('tab');
  const tab: CustomerSiteTab = CUSTOMER_SITE_TABS.some(t => t.key === raw) ? (raw as CustomerSiteTab) : 'customers';
  const current = CUSTOMER_SITE_TABS.find(t => t.key === tab)!;

  return (
    <CustomerSiteShell active={tab} blurb={current.blurb}>
      {tab === 'customers' && <CustomersList />}
      {tab === 'numbers' && <IntakeNumbersPanel />}
      {tab === 'inbox' && <CustomerInboxPanel />}
      {tab === 'ai' && <AiRulesPanel />}
      {tab === 'instructions' && <AiInstructionsPanel />}
      {tab === 'requests' && <FeatureRequestsPanel />}
      {tab === 'voice' && <VoicePanel />}
      {tab === 'prospects' && <ProspectsPanel />}
      {tab === 'subscriptions' && <SubscriptionsPanel />}
      {tab === 'transactions' && <TransactionsPanel />}
      {tab === 'promo' && <PromoCodesPanel />}
      {tab === 'payments' && <PaymentsPanel />}
      {tab === 'costs' && <CostsPanel />}
    </CustomerSiteShell>
  );
}
