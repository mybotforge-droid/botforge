import { createAdminClient } from "@/lib/supabase/admin";
import { listStaff } from "@/lib/hq/users";

const PAGE = 1000;
const MAX_PAGES = 50;

export type LocationSummaryRow = {
  province: string;
  city_municipality: string;
  member_count: number;
};

export type LocationSummary = {
  rows: LocationSummaryRow[];
  total_members: number;
  total_places: number;
  unknown_count: number;
};

export type LocationMemberRow = {
  id: string;
  member_code: string;
  display_name: string | null;
  plan_slug: string;
  agent_status: string;
  created_at: string;
  city_municipality: string;
  province: string;
};

function normPlace(value: string | null | undefined): string {
  const t = value?.trim();
  return t ? t : "Unknown";
}

function isUnknownLocation(
  city: string | null | undefined,
  province: string | null | undefined,
): boolean {
  return !city?.trim() && !province?.trim();
}

async function staffIdSet(): Promise<Set<string>> {
  const staff = await listStaff();
  return new Set(staff.map((u) => u.id));
}

async function fetchAllMemberLocations(
  exclude: Set<string>,
): Promise<{ id: string; city_municipality: string | null; province: string | null }[]> {
  const admin = createAdminClient();
  const out: { id: string; city_municipality: string | null; province: string | null }[] = [];

  for (let page = 0; page < MAX_PAGES; page++) {
    const from = page * PAGE;
    const to = from + PAGE - 1;
    const { data, error } = await admin
      .from("profiles")
      .select("id, city_municipality, province")
      .range(from, to);
    if (error) throw new Error(error.message);
    for (const row of data ?? []) {
      if (!exclude.has(row.id)) out.push(row);
    }
    if (!data || data.length < PAGE) break;
  }

  return out;
}

export async function loadLocationSummary(): Promise<LocationSummary> {
  const exclude = await staffIdSet();
  const members = await fetchAllMemberLocations(exclude);

  let unknown_count = 0;
  const counts = new Map<string, LocationSummaryRow>();

  for (const m of members) {
    if (isUnknownLocation(m.city_municipality, m.province)) unknown_count += 1;
    const province = normPlace(m.province);
    const city_municipality = normPlace(m.city_municipality);
    const key = `${province}|${city_municipality}`;
    const prev = counts.get(key);
    if (prev) {
      prev.member_count += 1;
    } else {
      counts.set(key, { province, city_municipality, member_count: 1 });
    }
  }

  const rows = [...counts.values()].sort((a, b) => {
    if (b.member_count !== a.member_count) return b.member_count - a.member_count;
    const p = a.province.localeCompare(b.province);
    if (p !== 0) return p;
    return a.city_municipality.localeCompare(b.city_municipality);
  });

  return {
    rows,
    total_members: members.length,
    total_places: rows.length,
    unknown_count,
  };
}

export async function loadLocationMembers(input: {
  province: string;
  city?: string | null;
  limit: number;
  offset: number;
}): Promise<{ total: number; rows: LocationMemberRow[] }> {
  const province = input.province.trim();
  if (!province) throw new Error("Province is required");

  const cityFilter =
    input.city === undefined || input.city === null || input.city === ""
      ? null
      : input.city.trim();

  const exclude = await staffIdSet();
  const admin = createAdminClient();
  const lim = Math.min(Math.max(input.limit, 1), 200);
  const off = Math.max(input.offset, 0);

  let query = admin
    .from("profiles")
    .select(
      "id, member_code, display_name, plan_slug, agent_status, created_at, city_municipality, province",
      { count: "exact" },
    );

  if (province === "Unknown") {
    query = query.or("province.is.null,province.eq.");
  } else {
    query = query.eq("province", province);
  }
  if (cityFilter !== null) {
    if (cityFilter === "Unknown") {
      query = query.or("city_municipality.is.null,city_municipality.eq.");
    } else {
      query = query.eq("city_municipality", cityFilter);
    }
  }
  if (exclude.size > 0) {
    query = query.not("id", "in", `(${[...exclude].join(",")})`);
  }

  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .range(off, off + lim - 1);

  if (error) throw new Error(error.message);

  const rows: LocationMemberRow[] = (data ?? []).map((row) => ({
    id: row.id,
    member_code: row.member_code,
    display_name: row.display_name,
    plan_slug: row.plan_slug,
    agent_status: row.agent_status,
    created_at: row.created_at,
    city_municipality: normPlace(row.city_municipality),
    province: normPlace(row.province),
  }));

  return { total: count ?? rows.length, rows };
}

export type ProvinceRollup = {
  province: string;
  member_count: number;
  cities: LocationSummaryRow[];
};

export function buildProvinceRollup(rows: LocationSummaryRow[]): ProvinceRollup[] {
  const byProvince = new Map<string, ProvinceRollup>();
  for (const row of rows) {
    let rollup = byProvince.get(row.province);
    if (!rollup) {
      rollup = { province: row.province, member_count: 0, cities: [] };
      byProvince.set(row.province, rollup);
    }
    rollup.member_count += row.member_count;
    rollup.cities.push(row);
  }
  return [...byProvince.values()].sort((a, b) => b.member_count - a.member_count);
}