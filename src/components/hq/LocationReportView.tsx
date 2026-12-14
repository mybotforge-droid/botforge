"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, MapPin, Users } from "lucide-react";
import type {
  LocationSummary,
  LocationSummaryRow,
  ProvinceRollup,
} from "@/lib/hq/location-report";
import { LocationMembersSheet } from "@/components/hq/LocationMembersSheet";
import { Card, EmptyState, StatCard, table } from "@/components/hq/ui";

type Tab = "place" | "province";

type Drill = {
  province: string;
  city: string | null;
  title: string;
};

type Props = {
  summary: LocationSummary;
  provinces: ProvinceRollup[];
};

export function LocationReportView({ summary, provinces }: Props) {
  const [tab, setTab] = useState<Tab>("place");
  const [drill, setDrill] = useState<Drill | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  const rows = summary.rows;

  const toggleProvince = (name: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const openDrill = (province: string, city: string | null) => {
    const title =
      city != null
        ? `${city}, ${province}`
        : `All cities · ${province}`;
    setDrill({ province, city, title });
  };

  const tabClass = (id: Tab) =>
    `rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
      tab === id
        ? "bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40"
        : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
    }`;

  return (
  <>
    <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-3">
      <StatCard
        label="Members (excl. staff)"
        value={summary.total_members.toLocaleString()}
        icon={Users}
        tone="sky"
      />
      <StatCard
        label="City / municipality places"
        value={summary.total_places.toLocaleString()}
        icon={MapPin}
        tone="violet"
      />
      <StatCard
        label="Unknown location"
        value={summary.unknown_count.toLocaleString()}
        hint="Blank city or province"
        icon={MapPin}
        tone="amber"
      />
    </div>

    <div className="mb-4 flex flex-wrap gap-2">
      <button type="button" className={tabClass("place")} onClick={() => setTab("place")}>
        By city / municipality
      </button>
      <button type="button" className={tabClass("province")} onClick={() => setTab("province")}>
        By province
      </button>
    </div>

    {rows.length === 0 ? (
      <EmptyState title="No location data" text="Members will appear here after signup with a location." />
    ) : tab === "place" ? (
      <Card padded={false}>
        <div className={table.wrap}>
          <table className={table.table}>
            <thead className={table.head}>
              <tr>
                <th className={table.th}>City / municipality</th>
                <th className={table.th}>Province</th>
                <th className={`${table.th} text-right`}>Members</th>
                <th className={`${table.th} text-right`} />
              </tr>
            </thead>
            <tbody>
              {rows.map((row: LocationSummaryRow) => (
                <tr key={`${row.province}|${row.city_municipality}`} className={table.row}>
                  <td className={table.td}>{row.city_municipality}</td>
                  <td className={`${table.td} text-slate-400`}>{row.province}</td>
                  <td className={`${table.td} text-right font-semibold tabular-nums text-white`}>
                    {row.member_count}
                  </td>
                  <td className={`${table.td} text-right`}>
                    <button
                      type="button"
                      onClick={() =>
                        openDrill(row.province, row.city_municipality)
                      }
                      className="text-xs font-semibold text-sky-300 hover:text-sky-200"
                    >
                      View members
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    ) : (
      <Card padded={false}>
        <ul className="divide-y divide-white/[0.06]">
          {provinces.map((rollup) => {
            const open = expanded.has(rollup.province);
            return (
              <li key={rollup.province}>
                <ProvinceRowHeader
                  province={rollup.province}
                  open={open}
                  count={rollup.member_count}
                  onToggle={() => toggleProvince(rollup.province)}
                  onViewAll={() => openDrill(rollup.province, null)}
                />
                {open ? (
                  <ul className="border-t border-white/[0.04] bg-black/20">
                    {rollup.cities.map((city) => (
                      <li
                        key={`${city.province}|${city.city_municipality}`}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 pl-10 text-sm"
                      >
                        <span className="text-slate-200">{city.city_municipality}</span>
                        <span className="tabular-nums text-slate-400">{city.member_count}</span>
                        <button
                          type="button"
                          onClick={() =>
                            openDrill(city.province, city.city_municipality)
                          }
                          className="text-xs font-semibold text-sky-300 hover:text-sky-200"
                        >
                          View
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      </Card>
    )}

    <LocationMembersSheet
      open={drill != null}
      onClose={() => setDrill(null)}
      province={drill?.province ?? ""}
      city={drill?.city}
      title={drill?.title ?? ""}
    />
  </>
  );
}

function ProvinceRowHeader({
  province,
  open,
  count,
  onToggle,
  onViewAll,
}: {
  province: string;
  open: boolean;
  count: number;
  onToggle: () => void;
  onViewAll: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 px-4 py-3">
      <button
        type="button"
        onClick={onToggle}
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
      >
        {open ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
        )}
        <span className="font-semibold text-white">{province}</span>
        <span className="text-sm tabular-nums text-slate-400">{count} members</span>
      </button>
      <button
        type="button"
        onClick={onViewAll}
        className="text-xs font-semibold text-sky-300 hover:text-sky-200"
      >
        View all in province
      </button>
    </div>
  );
}