import type { ChannelFileSource } from '@/api/companyFiles';
import { sendToQbReceipts } from '@/api/quickbooksReceipts';
import { useQbMutation } from './useQbMutation';

export const useSendToQbReceipts = (companyId: number) =>
  useQbMutation(companyId, (source: ChannelFileSource) => sendToQbReceipts(companyId, source));
