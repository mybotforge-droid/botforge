/** Client helper: reconcile pending StarPago top-ups after payment return. */
export async function syncMemberDepositsClient(
  depositId?: string,
): Promise<void> {
  await fetch("/api/wallet/deposits/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(depositId ? { depositId } : {}),
  }).catch(() => {});
}

export function topupReturnDepositId(
  params: Pick<URLSearchParams, "get">,
): string | null {
  const id = params.get("gcash") ?? params.get("maya");
  if (!id?.trim()) return null;
  return id.trim();
}