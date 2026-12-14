import { PageHeader } from "@/components/hq/ui";
import { LocationReportView } from "@/components/hq/LocationReportView";
import {
  buildProvinceRollup,
  loadLocationSummary,
} from "@/lib/hq/location-report";
import { requireSuperAdmin } from "@/lib/hq/auth";

export default async function HqMemberLocationsPage() {
  await requireSuperAdmin();
  const summary = await loadLocationSummary();
  const provinces = buildProvinceRollup(summary.rows);

  return (
    <>
      <PageHeader
        title="Member locations"
        description="Counts by city or municipality from signup (staff excluded)."
        back={{ href: "/hq", label: "Dashboard" }}
      />
      <LocationReportView summary={summary} provinces={provinces} />
    </>
  );
}