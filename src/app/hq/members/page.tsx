import { Suspense } from "react";
import Link from "next/link";
import { Bot, ChevronRight, Layers, Users } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, EmptyState, MemberCell, PageHeader, Pagination, Skeleton, StatCard, TableSkeleton, table } from "@/components/hq/ui";
import { loadPlatformBotStats } from "@/lib/hq/bot-platform-stats";
import { SearchBox } from "@/components/hq/controls";
import { dateTime, php, safeSearch } from "@/lib/hq/format";
import { stripMemberCodePrefix } from "@/lib/member-id";
import { getHqTimeContext } from "@/lib/hq/now";

const PAGE_SIZE = 25;

type Params = { q?: string; page?: string };

type Row = {
  id: string;
  member_code: string;
  display_name: string | null;
  avatar_url: string | null;
  city_municipality: string | null;
  province: string | null;
  created_at: string;
  wallets: { deposit_balance: number; withdrawal_balance: number } | null;
};

function hrefWith(params: Params, page: number) {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (page > 1) sp.set("page", String(page));
  const qs = sp.toString();
  return `/hq/members${qs ? `?${qs}` : ""}`;
}

async function BotSummary() {
  const stats = await loadPlatformBotStats();
  return (
    <div className="mb-5 grid grid-cols-2 gap-3">
      <StatCard
        label="Total bots"
        value={stats.totalBots.toLocaleString()}
        hint={`${stats.activeBots.toLocaleString()} active`}
        icon={Bot}
        tone="violet"
      />
      <StatCard label="Total bot investment" value={php(stats.totalInvestment)} icon={Layers} tone="sky" />
    </div>
  );
}

function locationLabel(city: string | null, province: string | null): string {
  const c = city?.trim();
  const p = province?.trim();
  if (c && p) return `${c}, ${p}`;
  if (c) return c;
  if (p) return p;
  return "—";
}

async function MembersTable({ searchParams }: { searchParams: Promise<Params> }) {
  const t = await getHqTimeContext();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const q = safeSearch(params.q);

  let query = createAdminClient()
    .from("profiles")
    .select(
      "id, member_code, display_name, avatar_url, city_municipality, province, created_at, wallets(deposit_balance, withdrawal_balance)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (q) {
    const code = stripMemberCodePrefix(q);
    query = query.or(`member_code.ilike.%${code}%,display_name.ilike.%${q}%,referral_code.ilike.%${q}%`);
  }

  const { data, count, error } = await query;
  if (error) return <EmptyState title="Couldn't load members" text={error.message} />;
  const rows = (data ?? []) as unknown as Row[];
  if (!rows.length) return <EmptyState icon={Users} title="No members found" text={q ? "Try a different search." : undefined} />;

  return (
    <>
      <div className={table.wrap}>
        <table className={table.table}>
          <thead className={table.head}>
            <tr>
              <th className={table.th}>Member</th>
              <th className={table.th}>Location</th>
              <th className={`${table.th} text-right`}>Withdrawable</th>
              <th className={`${table.th} text-right`}>Deposit</th>
              <th className={table.th}>Joined</th>
              <th className={table.th} />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={table.row}>
                <td className={table.td}>
                  <MemberCell name={r.display_name} code={r.member_code} avatar={r.avatar_url} href={`/hq/members/${r.id}`} />
                </td>
                <td className={`${table.td} text-sm text-slate-300`}>
                  {locationLabel(r.city_municipality, r.province)}
                </td>
                <td className={`${table.td} text-right tabular-nums`}>{php(r.wallets?.withdrawal_balance)}</td>
                <td className={`${table.td} text-right tabular-nums text-slate-400`}>{php(r.wallets?.deposit_balance)}</td>
                <td className={`${table.td} text-xs text-slate-400`} title={dateTime(r.created_at)}>
                  {t.relative(r.created_at)}
                </td>
                <td className={`${table.td} text-right`}>
                  <Link href={`/hq/members/${r.id}`} className="text-xs font-semibold text-sky-300 hover:text-sky-200">
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className={table.list}>
        {rows.map((r) => (
          <li key={r.id}>
            <Link href={`/hq/members/${r.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-white/[0.03]">
              <span className="min-w-0 flex-1">
                <MemberCell name={r.display_name} code={r.member_code} avatar={r.avatar_url} />
              </span>
              <span className="text-right">
                <span className="block text-sm font-semibold text-white tabular-nums">{php(r.wallets?.withdrawal_balance)}</span>
                <span className="block text-[11px] text-slate-500">
                  {locationLabel(r.city_municipality, r.province)}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 text-slate-600" />
            </Link>
          </li>
        ))}
      </ul>
      <Pagination page={page} pageSize={PAGE_SIZE} total={count ?? 0} hrefFor={(p) => hrefWith(params, p)} />
    </>
  );
}

export default function MembersPage({ searchParams }: { searchParams: Promise<Params> }) {
  return (
    <>
      <PageHeader title="Members" description="Search accounts, check balances and open a member's full history." />
      <Suspense
        fallback={
          <div className="mb-5 grid grid-cols-2 gap-3">
            {Array.from({ length: 2 }, (_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
        }
      >
        <BotSummary />
      </Suspense>
      <div className="mb-4 flex flex-wrap gap-2">
        <Suspense fallback={null}>
          <SearchBox placeholder="Search name, member ID or referral code" />
        </Suspense>
      </div>
      <Card padded={false}>
        <Suspense fallback={<TableSkeleton />}>
          <MembersTable searchParams={searchParams} />
        </Suspense>
      </Card>
    </>
  );
}