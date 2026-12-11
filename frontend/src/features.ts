// The 10 nucleus properties and the 3 ways each is summarised (10 x 3 = 30 features).
export const PROPERTIES = [
  { key: "radius", label: "Radius", hint: "Mean distance from centre to edge" },
  { key: "texture", label: "Texture", hint: "Variation in grey-scale intensity" },
  { key: "perimeter", label: "Perimeter", hint: "Length of the nucleus outline" },
  { key: "area", label: "Area", hint: "Size of the nucleus" },
  { key: "smoothness", label: "Smoothness", hint: "Local variation in radius lengths" },
  { key: "compactness", label: "Compactness", hint: "Perimeter² / area − 1" },
  { key: "concavity", label: "Concavity", hint: "Depth of inward dents in the outline" },
  { key: "concave_points", label: "Concave points", hint: "Number of inward dents" },
  { key: "symmetry", label: "Symmetry", hint: "How mirror-symmetric the nucleus is" },
  { key: "fractal_dimension", label: "Fractal dimension", hint: "Roughness of the outline" },
] as const;

export const GROUPS = [
  { key: "mean", label: "Average", description: "Average over all nuclei in the image" },
  { key: "error", label: "Spread", description: "Standard error: how much the nuclei differ from each other" },
  { key: "worst", label: "Largest three", description: "Average of the three most extreme nuclei" },
] as const;

export type GroupKey = (typeof GROUPS)[number]["key"];

export function featureName(group: GroupKey, property: string): string {
  if (group === "mean") return `mean_${property}`;
  if (group === "error") return `${property}_error`;
  return `worst_${property}`;
}

export const ALL_FEATURES = GROUPS.flatMap((g) => PROPERTIES.map((p) => featureName(g.key, p.key)));

/** "worst_concave_points" -> "Concave points (largest three)" */
export function readableName(feature: string): string {
  for (const g of GROUPS) {
    for (const p of PROPERTIES) {
      if (featureName(g.key, p.key) === feature) return `${p.label} (${g.label.toLowerCase()})`;
    }
  }
  return feature;
}

export function groupOf(feature: string): GroupKey {
  if (feature.startsWith("mean_")) return "mean";
  if (feature.endsWith("_error")) return "error";
  return "worst";
}
