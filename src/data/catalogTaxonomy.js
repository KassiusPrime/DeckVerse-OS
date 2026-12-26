export const CATALOG_TABS = [
  { id: "all", label: "Todas" },
  { id: "hqs", label: "HQs" },
  { id: "animes-mangas", label: "Animes & Mangás" },
  { id: "games", label: "Games" },
  { id: "cinema", label: "Cinema" },
  { id: "series-tv", label: "Séries & TV" },
  { id: "literatura-mitologia", label: "Literatura & Mitologia" },
];

export const COLLECTION_TAXONOMY = {
  // HQs
  "COL-03-MARVEL": { tab: "hqs", publisher: "Marvel Comics" },
  "COL-03-DC": { tab: "hqs", publisher: "DC Comics" },
  "COL-03-SPAWN": { tab: "hqs", publisher: "Image Comics" },
  "COL-04-INV": { tab: "hqs", publisher: "Image Comics" },
  "COL-03-HELLBOY": { tab: "hqs", publisher: "Dark Horse Comics" },
  "COL-03-BOYS": { tab: "hqs", publisher: "Dynamite Entertainment" },
  "COL-03-VAMP": { tab: "hqs", publisher: "Dynamite Entertainment" },
  "COL-03-LD": { tab: "hqs", publisher: "Coffin / Avatar Press" },
  "COL-03-TF": { tab: "hqs", publisher: "Hasbro / IDW / Skybound" },
  // Animes & Mangás
  "COL-01-KGN": { tab: "animes-mangas", publisher: "Shogakukan" },
  // Games
  "COL-02-PKM": { tab: "games", publisher: "Nintendo / Game Freak" },
  "COL-02-P5": { tab: "games", publisher: "Atlus / Sega" },
  "COL-02-GTA": { tab: "games", publisher: "Rockstar Games" },
  "COL-02-MC": { tab: "games", publisher: "Mojang / Comunidade" },
  "COL-02-LOL": { tab: "games", publisher: "Riot Games" },
  "COL-02-FF": { tab: "games", publisher: "Square Enix" },
  // Cinema
  "COL-03-SW": { tab: "cinema", publisher: "Lucasfilm" },
  // Séries & TV
  "COL-06-SPN": { tab: "series-tv", publisher: "The CW / Warner Bros. TV" },
  "COL-06-TVD": { tab: "series-tv", publisher: "The CW / Warner Bros. TV" },
  "COL-06-SH": { tab: "series-tv", publisher: "Freeform / Constantin" },
  "COL-04-BEN10": { tab: "series-tv", publisher: "Cartoon Network" },
  "COL-04-ARC": { tab: "series-tv", publisher: "Riot / Fortiche" },
  // Literatura & Mitologia
  "COL-07-LIT": { tab: "literatura-mitologia", publisher: "Literatura Clássica & Fantasia" },
};

export function resolveCollectionMeta(collection) {
  const id = collection?.id || "";
  if (COLLECTION_TAXONOMY[id]) return COLLECTION_TAXONOMY[id];
  if (id.startsWith("COL-01-")) return { tab: "animes-mangas", publisher: "Animes & Mangás" };
  if (id.startsWith("COL-02-")) return { tab: "games", publisher: "Games" };
  if (id.startsWith("COL-03-")) return { tab: "hqs", publisher: "HQs" };
  if (id.startsWith("COL-04-")) return { tab: "series-tv", publisher: "Animações & Séries" };
  if (id.startsWith("COL-05-")) return { tab: "cinema", publisher: "Cinema" };
  if (id.startsWith("COL-06-")) return { tab: "series-tv", publisher: "Séries & TV" };
  if (id.startsWith("COL-07-")) return { tab: "literatura-mitologia", publisher: "Literatura & Mitologia" };
  return { tab: "literatura-mitologia", publisher: "Outros" };
}
