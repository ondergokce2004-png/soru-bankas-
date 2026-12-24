import type { User } from 'firebase/auth';

export interface CreditConsumeSuccess {
  ok: true;
  charged: boolean;
  alreadyCharged?: boolean;
  skippedReason?: 'disabled' | 'mode_disabled' | 'free';
  amount: number;
  balance: number;
  totalGranted?: number;
  totalUsed?: number;
}

export interface CreditConsumeFailure {
  ok: false;
  code?: 'INSUFFICIENT_CREDITS' | 'TARGET_NOT_FOUND' | string;
  required?: number;
  balance?: number;
  message: string;
}

export type CreditConsumeResult = CreditConsumeSuccess | CreditConsumeFailure;

export async function consumeCreditOnServer(
  user: User,
  targetType: 'question' | 'test',
  targetId: string
): Promise<CreditConsumeResult> {
  const idToken = await user.getIdToken();
  const res = await fetch('/api/credits/consume', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ targetType, targetId }),
  });

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    return {
      ok: false,
      message: 'Kredi sunucusundan geçerli bir yanıt alınamadı. Lütfen tekrar deneyin.',
    };
  }

  const parsed = (data ?? {}) as {
    ok?: boolean;
    charged?: boolean;
    alreadyCharged?: boolean;
    skippedReason?: 'disabled' | 'mode_disabled' | 'free';
    amount?: number;
    balance?: number;
    totalGranted?: number;
    totalUsed?: number;
    code?: string;
    required?: number;
    message?: string;
  };
  if (res.ok && parsed.ok === true) {
    return {
      ok: true,
      charged: Boolean(parsed.charged),
      alreadyCharged: parsed.alreadyCharged,
      skippedReason: parsed.skippedReason,
      amount: typeof parsed.amount === 'number' ? parsed.amount : 0,
      balance: typeof parsed.balance === 'number' ? parsed.balance : 0,
      totalGranted: parsed.totalGranted,
      totalUsed: parsed.totalUsed,
    };
  }

  return {
    ok: false,
    code: parsed.code,
    required: parsed.required,
    balance: parsed.balance,
    message:
      typeof parsed.message === 'string' && parsed.message
        ? parsed.message
        : 'Kredi işlemi gerçekleştirilemedi.',
  };
}
