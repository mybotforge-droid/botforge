import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createAdminClient, appOrigin } from "@/lib/supabase/admin";
import { MAX_TOPUP_PHP, MIN_TOPUP_PHP } from "@/lib/plans";
import {
  STARPAGO_MIN_AMOUNT_PHP,
  createPayinOrder,
  generateMerOrderNo,
  isStarpagoPaidStatus,
  normalizePhMobile,
  parseStarpagoMemberMethod,
  starpagoAppId,
  starpagoConfigured,
  starpagoEwalletFeeForAmount,
  starpagoEwalletLabel,
  starpagoGet,
  starpagoPayMethodFromMember,
  StarpagoRequestError,
  type StarpagoMemberMethod,
  validateGcashPayerName,
  STARPAGO_PAY_METHOD_GCASH,
  STARPAGO_PAY_METHOD_MAYA,
} from "@/lib/starpago";
import { emailDepositAdminNotify } from "@/lib/email";

const DEPOSIT_EXPIRY_MINUTES = 30;

export type WalletBucket = "deposit" | "spending";

function walletReturnUrl(method: StarpagoMemberMethod, depositId: string) {
  const param = method === "maya" ? "maya" : "gcash";
  // Members land on /home ( /wallet redirects away ); keep deposit id for sync on return.
  return `${appOrigin()}/home?${param}=${depositId}`;
}

export async function createMemberStarpagoDeposit(
  user: User,
  body: Record<string, unknown>,
): Promise<Response> {
  const method = parseStarpagoMemberMethod(body.method);
  if (!method) {
    return NextResponse.json({ error: "Invalid payment method." }, { status: 400 });
  }

  const target = String(body.target_bucket ?? "deposit").toLowerCase();
  if (target !== "deposit" && target !== "spending") {
    return NextResponse.json({ error: "Invalid wallet target." }, { status: 400 });
  }

  if (!starpagoConfigured()) {
    return NextResponse.json(
      { error: `${starpagoEwalletLabel(method)} top-up is not available.` },
      { status: 503 },
    );
  }

  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount < MIN_TOPUP_PHP) {
    return NextResponse.json(
      { error: `Minimum top-up is ₱${MIN_TOPUP_PHP}` },
      { status: 400 },
    );
  }
  if (amount > MAX_TOPUP_PHP) {
    return NextResponse.json(
      { error: `Maximum top-up per request is ₱${MAX_TOPUP_PHP.toLocaleString("en-PH")}` },
      { status: 400 },
    );
  }
  if (amount < STARPAGO_MIN_AMOUNT_PHP) {
    return NextResponse.json(
      {
        error: `Minimum ${starpagoEwalletLabel(method)} amount is ₱${STARPAGO_MIN_AMOUNT_PHP}`,
      },
      { status: 400 },
    );
  }

  const mobile = normalizePhMobile(String(body.mobile ?? ""));
  if (!mobile) {
    return NextResponse.json(
      { error: "Enter a valid mobile number (09XXXXXXXXX)" },
      { status: 400 },
    );
  }

  const nameError = validateGcashPayerName(String(body.account_name ?? ""));
  if (nameError) {
    return NextResponse.json({ error: nameError }, { status: 400 });
  }

  const accountName = String(body.account_name).trim();
  const email =
    user.email?.trim() ||
    `${mobile}@${method === "maya" ? "maya" : "gcash"}.local`;
  const depositId = crypto.randomUUID();
  const merOrderNo = generateMerOrderNo();
  const fees = starpagoEwalletFeeForAmount(amount);
  const expiresAt = new Date(
    Date.now() + DEPOSIT_EXPIRY_MINUTES * 60_000,
  ).toISOString();
  const payMethod = starpagoPayMethodFromMember(method);

  let order;
  try {
    order = await createPayinOrder({
      payMethod,
      merOrderNo,
      amountPhp: amount,
      email,
      mobile,
      accountName,
      attach: user.id,
      returnUrl: walletReturnUrl(method, depositId),
    });
  } catch (err) {
    console.error("[starpago/deposits] create order failed", err);
    const debug =
      process.env.NODE_ENV === "development" &&
      err instanceof StarpagoRequestError
        ? err.apiMsg
        : undefined;
    return NextResponse.json(
      {
        error: `${starpagoEwalletLabel(method)} payment could not start.`,
        ...(debug ? { debug } : {}),
      },
      { status: 502 },
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("starpago_deposits")
    .insert({
      id: depositId,
      user_id: user.id,
      target_bucket: target,
      amount,
      fee_rate: fees.fee_rate,
      fee_php: fees.fee_php,
      net_php: fees.net_php,
      status: "pending",
      pay_method: payMethod,
      mer_order_no: merOrderNo,
      order_no: order.orderNo,
      payment_link: order.paymentLink,
      payer_mobile: mobile,
      payer_name: accountName,
      payer_email: email,
      expires_at: expiresAt,
    })
    .select("id, amount, payment_link, expires_at")
    .single();

  if (error) {
    return NextResponse.json({ error: "Could not save deposit" }, { status: 500 });
  }

  return NextResponse.json({
    id: data.id,
    amount: Number(data.amount),
    payment_link: data.payment_link,
    expires_at: data.expires_at,
  });
}

type DepositRow = {
  id: string;
  user_id: string;
  amount: number;
  target_bucket: string;
  pay_method: string | null;
  fee_php: number | null;
  net_php: number | null;
  status: string;
  credited_at: string | null;
  mer_order_no: string;
  payer_email: string | null;
  payer_name: string | null;
  payer_mobile: string | null;
};

function depositPayMethodLabel(payMethod: string | null): string {
  if (payMethod === STARPAGO_PAY_METHOD_MAYA) return "Maya";
  if (payMethod === STARPAGO_PAY_METHOD_GCASH) return "GCash";
  return payMethod?.trim() || "E-wallet";
}

async function notifyDepositAdmin(
  admin: ReturnType<typeof createAdminClient>,
  row: DepositRow,
): Promise<void> {
  const { data: authUser } = await admin.auth.admin.getUserById(row.user_id);
  const memberEmail =
    authUser.user?.email?.trim() || row.payer_email?.trim() || null;
  await emailDepositAdminNotify({
    depositId: row.id,
    memberEmail,
    amount: Number(row.amount),
    feePhp: row.fee_php != null ? Number(row.fee_php) : null,
    netPhp: row.net_php != null ? Number(row.net_php) : null,
    payMethodLabel: depositPayMethodLabel(row.pay_method),
    payerName: row.payer_name,
    payerMobile: row.payer_mobile,
    targetBucket: row.target_bucket,
    merOrderNo: row.mer_order_no,
  });
}

async function depositLedgerExists(
  admin: ReturnType<typeof createAdminClient>,
  userId: string,
  depositId: string,
): Promise<boolean> {
  const { data } = await admin
    .from("wallet_ledger")
    .select("id")
    .eq("user_id", userId)
    .eq("entry_type", "starpago_deposit")
    .eq("reference_id", depositId)
    .maybeSingle();
  return Boolean(data?.id);
}

async function applyDepositWalletCredit(
  admin: ReturnType<typeof createAdminClient>,
  row: DepositRow,
): Promise<boolean> {
  const creditAmount = Number(row.amount);
  const bucket = row.target_bucket as WalletBucket;
  try {
    await admin.rpc("wallet_apply", {
      p_user_id: row.user_id,
      p_bucket: bucket,
      p_delta: creditAmount,
      p_entry_type: "starpago_deposit",
      p_reference_id: row.id,
      p_meta: { pay_method: row.pay_method, net: row.net_php },
    });
    try {
      await notifyDepositAdmin(admin, row);
    } catch (e) {
      console.warn(
        "[starpago] deposit ops email failed",
        row.id,
        e instanceof Error ? e.message : e,
      );
    }
    return true;
  } catch (e) {
    console.error("[starpago] credit failed", e);
    return false;
  }
}

export async function creditStarpagoDeposit(depositId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data: row } = await admin
    .from("starpago_deposits")
    .select("*")
    .eq("id", depositId)
    .maybeSingle();

  if (!row) return false;
  if (await depositLedgerExists(admin, row.user_id, depositId)) return false;

  const typed = row as DepositRow;

  if (typed.status === "paid") {
    return applyDepositWalletCredit(admin, typed);
  }

  if (typed.status !== "pending" || typed.credited_at) return false;

  const now = new Date().toISOString();
  const { data: updated, error: updErr } = await admin
    .from("starpago_deposits")
    .update({
      status: "paid",
      paid_at: now,
      credited_at: now,
    })
    .eq("id", depositId)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();

  if (updErr || !updated) return false;

  const ok = await applyDepositWalletCredit(admin, updated as DepositRow);
  if (!ok) {
    await admin
      .from("starpago_deposits")
      .update({
        status: "pending",
        paid_at: null,
        credited_at: null,
      })
      .eq("id", depositId)
      .eq("status", "paid");
  }
  return ok;
}

type QueryPayinData = {
  merOrderNo?: string;
  orderNo?: string;
  orderStatus?: number;
  message?: string;
};

export async function queryStarpagoPayin(merOrderNo: string) {
  const appId = starpagoAppId();
  if (!appId) throw new Error("not_configured");
  const data = await starpagoGet<QueryPayinData>(
    "/api/v2/payment/order/query",
    { appId, merOrderNo },
  );
  return {
    merOrderNo: data.merOrderNo ?? merOrderNo,
    orderStatus: Number(data.orderStatus ?? 0),
    message: data.message ?? null,
  };
}

async function syncOneStarpagoDeposit(row: DepositRow): Promise<boolean> {
  if (!starpagoConfigured() || !row.mer_order_no) return false;
  if (await depositLedgerExists(createAdminClient(), row.user_id, row.id)) {
    return false;
  }
  try {
    const queried = await queryStarpagoPayin(row.mer_order_no);
    if (!isStarpagoPaidStatus(queried.orderStatus)) return false;
    return creditStarpagoDeposit(row.id);
  } catch (e) {
    console.warn("[starpago] deposit query failed", row.id, e);
    return false;
  }
}

/** Poll StarPago for pending pay-ins (fallback when notify is delayed or blocked). */
export async function syncMemberStarpagoDeposits(
  userId: string,
  focusDepositId?: string,
): Promise<void> {
  const admin = createAdminClient();

  if (focusDepositId) {
    const { data: focus } = await admin
      .from("starpago_deposits")
      .select("*")
      .eq("id", focusDepositId)
      .eq("user_id", userId)
      .maybeSingle();
    if (focus) await syncOneStarpagoDeposit(focus as DepositRow);
  }

  const { data: pending } = await admin
    .from("starpago_deposits")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(8);

  for (const row of pending ?? []) {
    await syncOneStarpagoDeposit(row as DepositRow);
  }

  const { data: paidNoLedger } = await admin
    .from("starpago_deposits")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "paid")
    .order("created_at", { ascending: false })
    .limit(5);

  for (const row of paidNoLedger ?? []) {
    if (!(await depositLedgerExists(admin, row.user_id, row.id))) {
      await creditStarpagoDeposit(row.id);
    }
  }
}
