import { NextRequest, NextResponse } from 'next/server';
import firebaseConfig from '@/firebase-applet-config.json';
import { verifyFirebaseIdToken } from '@/lib/import/verify-firebase-teacher';
import { ID_PATTERN, LIMITS } from '@/lib/firebase/schema-constants';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ChargeTargetType = 'question' | 'test';

interface FirestoreRestValue {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
}

interface FirestoreRestDoc {
  name: string;
  fields?: Record<string, FirestoreRestValue>;
  updateTime?: string;
}

function getDbPaths() {
  const projectId = firebaseConfig.projectId;
  const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
  const docRoot = `projects/${projectId}/databases/${dbId}/documents`;
  const apiBase = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(dbId)}/documents`;
  return { docRoot, apiBase };
}

function readBool(fields: Record<string, FirestoreRestValue> | undefined, key: string): boolean {
  return fields?.[key]?.booleanValue === true;
}

function readString(fields: Record<string, FirestoreRestValue> | undefined, key: string): string {
  const val = fields?.[key]?.stringValue;
  return typeof val === 'string' ? val : '';
}

function readNumber(fields: Record<string, FirestoreRestValue> | undefined, key: string): number | null {
  const v = fields?.[key];
  if (!v) return null;
  if (typeof v.integerValue === 'string') {
    const parsed = Number.parseInt(v.integerValue, 10);
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (typeof v.doubleValue === 'number' && Number.isFinite(v.doubleValue)) {
    return v.doubleValue;
  }
  return null;
}

function clampStr(value: string, maxLen: number): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

async function fetchRestDoc(
  apiBase: string,
  relativePath: string,
  idToken: string
): Promise<{ doc: FirestoreRestDoc | null; errorStatus?: number; errorStatusText?: string }> {
  const url = `${apiBase}/${relativePath}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    cache: 'no-store',
  });
  if (res.status === 404) {
    return { doc: null };
  }
  if (!res.ok) {
    return { doc: null, errorStatus: res.status, errorStatusText: res.statusText };
  }
  const doc = (await res.json()) as FirestoreRestDoc;
  return { doc };
}

async function attemptAtomicConsume(params: {
  uid: string;
  idToken: string;
  targetType: ChargeTargetType;
  targetId: string;
}): Promise<NextResponse | 'RETRY'> {
  const { uid, idToken, targetType, targetId } = params;
  const { docRoot, apiBase } = getDbPaths();
  const chargeId = `${targetType}_${targetId}`;
  const txId = `${uid}_${chargeId}`;

  const encodedUid = encodeURIComponent(uid);
  const encodedTargetId = encodeURIComponent(targetId);
  const encodedChargeId = encodeURIComponent(chargeId);

  const targetRelativePath =
    targetType === 'question'
      ? `questions/${encodedTargetId}`
      : `tests/${encodedTargetId}`;

  // 1. Read authoritative documents using authenticated REST GET calls
  // (avoids :beginTransaction which requires IAM and returns 403 for user tokens on Enterprise Edition).
  const [settingsRes, userRes, walletRes, ledgerRes, targetRes] = await Promise.all([
    fetchRestDoc(apiBase, 'creditSettings/global', idToken),
    fetchRestDoc(apiBase, `users/${encodedUid}`, idToken),
    fetchRestDoc(apiBase, `creditWallets/${encodedUid}`, idToken),
    fetchRestDoc(apiBase, `users/${encodedUid}/creditLedger/${encodedChargeId}`, idToken),
    fetchRestDoc(apiBase, targetRelativePath, idToken),
  ]);

  if (settingsRes.errorStatus || walletRes.errorStatus || ledgerRes.errorStatus) {
    return NextResponse.json(
      { ok: false, message: 'Kredi bilgileri okunamadı. Lütfen oturumunuzu yenileyip tekrar deneyin.' },
      { status: 502 }
    );
  }

  const settingsDoc = settingsRes.doc;
  const userDoc = userRes.doc;
  const walletDoc = walletRes.doc;
  const ledgerDoc = ledgerRes.doc;
  const targetDoc = targetRes.doc;

  const walletBalance = readNumber(walletDoc?.fields, 'balance') ?? 0;
  const walletGranted = readNumber(walletDoc?.fields, 'totalGranted') ?? 0;
  const walletUsed = readNumber(walletDoc?.fields, 'totalUsed') ?? 0;

  // Master switch: if settings doc does not exist or enabled is false, NEVER charge.
  if (!settingsDoc || !readBool(settingsDoc.fields, 'enabled')) {
    return NextResponse.json({
      ok: true,
      charged: false,
      skippedReason: 'disabled',
      amount: 0,
      balance: walletBalance,
      totalGranted: walletGranted,
      totalUsed: walletUsed,
    });
  }

  const modeEnabled =
    targetType === 'question'
      ? readBool(settingsDoc.fields, 'questionChargingEnabled')
      : readBool(settingsDoc.fields, 'testChargingEnabled');

  if (!modeEnabled) {
    return NextResponse.json({
      ok: true,
      charged: false,
      skippedReason: 'mode_disabled',
      amount: 0,
      balance: walletBalance,
      totalGranted: walletGranted,
      totalUsed: walletUsed,
    });
  }

  if (targetRes.errorStatus === 403 || !targetDoc) {
    return NextResponse.json(
      {
        ok: false,
        code: 'TARGET_NOT_FOUND',
        message: targetType === 'question' ? 'Soru bulunamadı veya erişim izniniz yok.' : 'Test bulunamadı veya erişim izniniz yok.',
      },
      { status: targetRes.errorStatus === 403 ? 403 : 404 }
    );
  }

  // Idempotency check: if this question or test was already paid for, NEVER double-charge.
  if (ledgerDoc) {
    return NextResponse.json({
      ok: true,
      charged: false,
      alreadyCharged: true,
      amount: 0,
      balance: walletBalance,
      totalGranted: walletGranted,
      totalUsed: walletUsed,
    });
  }

  // Compute authoritative cost from Firestore docs (never trust client amount).
  let cost = 0;
  let description = '';
  if (targetType === 'question') {
    cost = Math.max(0, Math.round(readNumber(settingsDoc.fields, 'questionCreditCost') ?? 0));
    description = 'Soru bankası soru çözümü';
  } else {
    const testSpecific = readNumber(targetDoc.fields, 'creditCost');
    const defaultTestCost = readNumber(settingsDoc.fields, 'testCreditCost') ?? 0;
    cost = Math.max(0, Math.round(testSpecific !== null ? testSpecific : defaultTestCost));
    const title = clampStr(readString(targetDoc.fields, 'title'), 120);
    description = title ? `Test girişi: ${title}` : 'Test girişi';
  }
  description = clampStr(description, LIMITS.CREDIT_DESC_MAX);

  if (cost <= 0) {
    return NextResponse.json({
      ok: true,
      charged: false,
      skippedReason: 'free',
      amount: 0,
      balance: walletBalance,
      totalGranted: walletGranted,
      totalUsed: walletUsed,
    });
  }

  if (!walletDoc || walletBalance < cost) {
    return NextResponse.json(
      {
        ok: false,
        code: 'INSUFFICIENT_CREDITS',
        required: cost,
        balance: walletBalance,
        message: `Yetersiz kredi. Bu işlem için ${cost} kredi gerekiyor, kalan krediniz ${walletBalance}. Lütfen yöneticinizle iletişime geçin.`,
      },
      { status: 402 }
    );
  }

  const nextUsed = walletUsed + cost;
  const nextBalance = walletBalance - cost;
  const studentDisplayName = clampStr(
    readString(userDoc?.fields, 'displayName') || 'Öğrenci',
    LIMITS.DISPLAY_NAME_MAX
  );
  const studentClassName = clampStr(
    readString(userDoc?.fields, 'className'),
    LIMITS.CLASS_NAME_MAX
  );

  const walletName = `${docRoot}/creditWallets/${uid}`;
  const ledgerName = `${docRoot}/users/${uid}/creditLedger/${chargeId}`;
  const txDocName = `${docRoot}/creditTransactions/${txId}`;

  const ledgerFields: Record<string, FirestoreRestValue> = {
    id: { stringValue: chargeId },
    uid: { stringValue: uid },
    direction: { stringValue: 'debit' },
    type: { stringValue: 'spend' },
    amount: { integerValue: String(cost) },
    balanceAfter: { integerValue: String(nextBalance) },
    targetType: { stringValue: targetType },
    targetId: { stringValue: targetId },
    description: { stringValue: description },
    actorUid: { stringValue: uid },
    actorName: { stringValue: studentDisplayName },
  };

  const txFields: Record<string, FirestoreRestValue> = {
    ...ledgerFields,
    studentName: { stringValue: studentDisplayName },
    ...(studentClassName ? { studentClassName: { stringValue: studentClassName } } : {}),
  };

  // 2. Single atomic :commit with optimistic concurrency preconditions:
  // - ledger entry must NOT already exist (prevents double-charging atomically)
  // - audit tx entry must NOT already exist
  // - wallet must match its observed updateTime (prevents race conditions atomically)
  const commitRes = await fetch(`${apiBase}:commit`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      writes: [
        {
          update: {
            name: ledgerName,
            fields: ledgerFields,
          },
          currentDocument: { exists: false },
          updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }],
        },
        {
          update: {
            name: txDocName,
            fields: txFields,
          },
          currentDocument: { exists: false },
          updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }],
        },
        {
          update: {
            name: walletName,
            fields: {
              uid: { stringValue: uid },
              totalGranted: { integerValue: String(walletGranted) },
              totalUsed: { integerValue: String(nextUsed) },
              balance: { integerValue: String(nextBalance) },
              lastChargeId: { stringValue: chargeId },
            },
          },
          currentDocument: walletDoc.updateTime
            ? { updateTime: walletDoc.updateTime }
            : { exists: true },
          updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }],
        },
      ],
    }),
    cache: 'no-store',
  });

  if (commitRes.status === 409) {
    return 'RETRY';
  }

  if (!commitRes.ok) {
    const errText = await commitRes.text().catch(() => '');
    if (/ALREADY_EXISTS|ABORTED|FAILED_PRECONDITION/i.test(errText)) {
      return 'RETRY';
    }
    return NextResponse.json(
      { ok: false, message: 'Kredi düşme işlemi tamamlanamadı. Lütfen tekrar deneyin.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    charged: true,
    alreadyCharged: false,
    amount: cost,
    balance: nextBalance,
    totalGranted: walletGranted,
    totalUsed: nextUsed,
  });
}

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) {
    return NextResponse.json(
      { ok: false, message: 'Kredi işlemi için giriş yapmanız gerekiyor.' },
      { status: 401 }
    );
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    return NextResponse.json(
      { ok: false, message: 'Oturum belirteci eksik.' },
      { status: 401 }
    );
  }

  let verified;
  try {
    verified = await verifyFirebaseIdToken(idToken);
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        message: err instanceof Error ? err.message : 'Oturum doğrulanamadı.',
      },
      { status: 401 }
    );
  }

  let body: { targetType?: unknown; targetId?: unknown };
  try {
    body = (await request.json()) as { targetType?: unknown; targetId?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, message: 'Geçersiz istek gövdesi.' },
      { status: 400 }
    );
  }

  const targetType = body.targetType;
  const targetId = typeof body.targetId === 'string' ? body.targetId.trim() : '';

  if (targetType !== 'question' && targetType !== 'test') {
    return NextResponse.json(
      { ok: false, message: 'Geçersiz kredi hedef türü.' },
      { status: 400 }
    );
  }

  if (!targetId || targetId.length > LIMITS.ID_MAX || !ID_PATTERN.test(targetId)) {
    return NextResponse.json(
      { ok: false, message: 'Geçersiz soru veya test kimliği.' },
      { status: 400 }
    );
  }

  try {
    const firstTry = await attemptAtomicConsume({
      uid: verified.uid,
      idToken,
      targetType,
      targetId,
    });
    if (firstTry !== 'RETRY') return firstTry;

    // On concurrent double-click/precondition conflict, re-read fresh docs so idempotency returns alreadyCharged cleanly.
    const secondTry = await attemptAtomicConsume({
      uid: verified.uid,
      idToken,
      targetType,
      targetId,
    });
    if (secondTry !== 'RETRY') return secondTry;

    return NextResponse.json(
      { ok: false, message: 'İşlem çakışması oluştu. Lütfen sayfayı yenileyip tekrar deneyin.' },
      { status: 409 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, message: 'Sunucu kredi işlemi sırasında beklenmeyen bir hata oluştu.' },
      { status: 500 }
    );
  }
}
