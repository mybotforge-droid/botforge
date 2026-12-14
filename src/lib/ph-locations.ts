import locationsJson from "@/data/ph-locations.json";

export type PhLocation = {
  city: string;
  province: string;
};

export type PhLocationOption = PhLocation & {
  label: string;
};

const ALL = locationsJson as PhLocation[];

export function locationLabel(loc: PhLocation): string {
  return `${loc.city}, ${loc.province}`;
}

/** Case-insensitive search by city or province; returns up to `limit` matches. */
export function searchLocations(query: string, limit = 20): PhLocationOption[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return ALL.slice(0, limit).map((loc) => ({
      ...loc,
      label: locationLabel(loc),
    }));
  }

  const scored: { loc: PhLocation; score: number }[] = [];
  for (const loc of ALL) {
    const city = loc.city.toLowerCase();
    const province = loc.province.toLowerCase();
    const label = `${city}, ${province}`;
    if (!city.includes(q) && !province.includes(q) && !label.includes(q)) {
      continue;
    }
    let score = 100;
    if (city.startsWith(q)) score = 0;
    else if (city.includes(q)) score = 1;
    else if (province.startsWith(q)) score = 2;
    else if (province.includes(q)) score = 3;
    else score = 4;
    scored.push({ loc, score });
  }

  scored.sort((a, b) => {
    if (a.score !== b.score) return a.score - b.score;
    return a.loc.city.localeCompare(b.loc.city);
  });

  return scored.slice(0, limit).map(({ loc }) => ({
    ...loc,
    label: locationLabel(loc),
  }));
}

export function findExactLocation(
  city: string,
  province: string,
): PhLocation | null {
  const c = city.trim().toLowerCase();
  const p = province.trim().toLowerCase();
  return (
    ALL.find(
      (loc) =>
        loc.city.toLowerCase() === c && loc.province.toLowerCase() === p,
    ) ?? null
  );
}