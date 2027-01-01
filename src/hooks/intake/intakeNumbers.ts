

import type { NumberLine } from '@/api/intakeNumbers';

export const numbersKey = (line: NumberLine) => [`${line}-numbers`] as const;
