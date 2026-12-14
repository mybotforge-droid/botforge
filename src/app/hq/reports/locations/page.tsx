import { Suspense } from "react";
import { PageHeader, Skeleton } from "@/components/hq/ui";
import { LocationReportView } from "@/components/hq/LocationReportView";
import {
  buildProvinceRollup,
  loadLocationSummary,
} from "@/lib/hq/location-report";
import { requireSuperAdmin } from "@/lib/hq/auth";

async function LocationReportContent() {
  await requireSuperAdmin();
  const summary = await loadLocationSummary();
  const provinces = buildProvinceRollup(summary.rows);
  return <LocationReportView summary={summary} provinces={provinces} />;
}

function LocationReportSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-80" />
    </div>
  );
}

export default function HqMemberLocationsPage() {
  return (
    <>
      <PageHeader
        title="Member locations"
        description="Counts by city or municipality from signup (staff excluded)."
        back={{ href: "/hq", label: "Dashboard" }}
      />
      <Suspense fallback={<LocationReportSkeleton />}>
        <LocationReportContent />
      </Suspense>
    </>
  );
}