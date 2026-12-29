import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { QbProductsSection } from './QbProductsSection';
import { QbRulesSection } from './QbRulesSection';

/** The Rules tab of a company with its own QuickBooks books: its names, and its products (#70). */
export function QbRulesTab({ companyId, canEdit }: { companyId: number; canEdit: boolean }) {
  return (
    <Tabs defaultValue="names">
      <TabsList>
        <TabsTrigger value="names">Names</TabsTrigger>
        <TabsTrigger value="products">Products</TabsTrigger>
      </TabsList>
      <TabsContent value="names" className="pt-3">
        <QbRulesSection companyId={companyId} canEdit={canEdit} />
      </TabsContent>
      <TabsContent value="products" className="pt-3">
        <QbProductsSection companyId={companyId} canEdit={canEdit} />
      </TabsContent>
    </Tabs>
  );
}
