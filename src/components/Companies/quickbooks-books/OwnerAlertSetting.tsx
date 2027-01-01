import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import type { SupportSettings } from '@/api/aiSupport';
import { useSaveSupportSettings } from '@/hooks/ai-support/useSaveSupportSettings';
import { useSupportSettings } from '@/hooks/ai-support/useSupportSettings';

const BY: Record<SupportSettings['alertChannel'], string> = {
  SMS: 'text message',
  WHATSAPP: 'WhatsApp',
  EMAIL: 'email',
};

/** Request #93: the owner hears about new bank transactions from the AI support line. */
export function OwnerAlertSetting({ companyId }: { companyId: number }) {
  const settings = useSupportSettings(companyId);
  const save = useSaveSupportSettings(companyId);
  const now = settings.data && { ...settings.data, ...(save.isPending ? save.variables : {}) };
  const error = (settings.error ?? save.error) as Error | null;
  const id = `owner-alerts-${companyId}`;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Switch
          id={id}
          checked={!!now?.bankAlerts}
          disabled={!now || save.isPending}
          onCheckedChange={(bankAlerts) => save.mutate({ bankAlerts })}
        />
        <Label htmlFor={id} className="text-xs font-normal">
          Tell the owner about new bank transactions by
        </Label>
        <Select
          items={BY}
          value={now?.alertChannel ?? null}
          disabled={!now || save.isPending}
          onValueChange={(v) => v && save.mutate({ alertChannel: v as SupportSettings['alertChannel'] })}
        >
          <SelectTrigger size="sm" aria-label="How the owner is told">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(BY).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {now?.bankAlerts && now.alertChannel === 'WHATSAPP' && (
        <p className="text-xs text-muted-foreground">
          WhatsApp only allows it within 24 hours of the owner&rsquo;s last WhatsApp message;
          otherwise it goes as a text.
        </p>
      )}
      {error && <p className="text-xs text-destructive">{error.message}</p>}
    </div>
  );
}
