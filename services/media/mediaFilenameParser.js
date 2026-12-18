import { resolveCollectionCodeStrict } from "../../lib/collectionCodes.js";

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const ALLOWED_ENTITY_TYPES = new Set(["collection", "character", "item", "boss"]);
const ENTITY_MARKERS = ["collection", "character", "item", "boss", "metadata", "lore"];
const MEDIA_STATE_MARKERS = ["form", "appearance"];

const STABLE_MEDIA_CODE_ALIASES = {
  DSG: "COL-02-DS",
};

function resolveMediaCollectionCode(codeInput, expectedCollectionCode) {
  const clean = String(codeInput || "").trim().toUpperCase();
  const direct = resolveCollectionCodeStrict(clean);
  if (direct) return direct;

  const stable = clean.match(/^COL-([A-Z0-9]+)$/);
  if (stable) return STABLE_MEDIA_CODE_ALIASES[stable[1]] || resolveCollectionCodeStrict(stable[1]);

  // Unregistered codes are accepted only in the context of an exact collection
  // already selected by the caller, never inferred from the filename alone.
  const expected = typeof expectedCollectionCode === "string" ? expectedCollectionCode.trim().toUpperCase() : "";
  return clean === expected && /^COL-[0-9]{2}-[A-Z0-9][A-Z0-9_-]*$/.test(clean) ? clean : null;
}

function parseMediaState(slug = "") {
  const clean = String(slug || "").trim().toLowerCase();
  if (!clean) return { baseSlug: "", stateType: null, stateSlug: null };

  for (const marker of MEDIA_STATE_MARKERS) {
    const token = `_${marker}_`;
    const index = clean.indexOf(token);
    if (index > 0) {
      const baseSlug = clean.slice(0, index);
      const stateSlug = clean.slice(index + token.length);
      if (baseSlug && stateSlug) {
        return { baseSlug, stateType: marker, stateSlug };
      }
    }
  }

  return { baseSlug: clean, stateType: null, stateSlug: null };
}

function baseResult(rawFilename = "") {
  return {
    valid: false,
    originalFilename: String(rawFilename || ""),
    collectionCodeInput: null,
    collectionCodeCanonical: null,
    entityType: null,
    slug: null,
    baseSlug: null,
    stateType: null,
    stateSlug: null,
    extension: null,
    isLegacyCollectionAlias: false,
    namingStyle: null,
    error: null,
  };
}

function sanitizePath(filename) {
  if (typeof filename !== "string") return { cleanName: "", hasTraversal: false };
  const raw = filename.trim();
  const hasTraversal = raw.includes("..") || raw.startsWith("/") || raw.startsWith("\\");
  const parts = raw.split(/[/\\]/);
  return { cleanName: parts[parts.length - 1] || "", hasTraversal };
}

function splitMediaStem(stem) {
  const legacyParts = stem.split("__");
  if (legacyParts.length === 3 && legacyParts.every(Boolean)) {
    return {
      codeInput: legacyParts[0].trim(),
      entityType: legacyParts[1].trim().toLowerCase(),
      slug: legacyParts[2].trim().toLowerCase(),
      namingStyle: "double-underscore-legacy",
    };
  }

  for (const marker of ENTITY_MARKERS) {
    const token = `_${marker}_`;
    const markerIndex = stem.indexOf(token);
    if (markerIndex > 0) {
      const codeInput = stem.slice(0, markerIndex).trim();
      const slug = stem.slice(markerIndex + token.length).trim().toLowerCase();
      if (codeInput && slug) {
        return { codeInput, entityType: marker, slug, namingStyle: "single-underscore-canonical" };
      }
    }
  }
  return null;
}

export function parseMediaFilename(rawFilename = "", { expectedCollectionCode } = {}) {
  const result = baseResult(rawFilename);
  if (typeof rawFilename !== "string" || !rawFilename.trim()) return { ...result, error: "FILENAME_EMPTY" };

  const { cleanName, hasTraversal } = sanitizePath(rawFilename);
  if (hasTraversal) return { ...result, error: "PATH_TRAVERSAL_ATTEMPT" };
  if (cleanName.startsWith(".") || rawFilename.includes("__MACOSX") || cleanName === ".DS_Store") {
    return { ...result, error: "SYSTEM_OR_HIDDEN_FILE_IGNORED" };
  }

  const lastDotIndex = cleanName.lastIndexOf(".");
  if (lastDotIndex <= 0) return { ...result, error: "MISSING_EXTENSION" };

  const extension = cleanName.slice(lastDotIndex).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(extension)) return { ...result, extension, error: "INVALID_EXTENSION" };

  const stem = cleanName.slice(0, lastDotIndex);
  const parsed = splitMediaStem(stem);
  if (!parsed) return { ...result, extension, error: "MALFORMED_FILENAME" };

  const { codeInput, entityType, slug, namingStyle } = parsed;
  const mediaState = parseMediaState(slug);
  const partial = {
    ...result,
    extension,
    collectionCodeInput: codeInput,
    entityType,
    slug,
    baseSlug: mediaState.baseSlug,
    stateType: mediaState.stateType,
    stateSlug: mediaState.stateSlug,
    namingStyle,
  };

  if (entityType === "metadata" || entityType === "lore") {
    return { ...partial, error: "METADATA_NOT_ACCEPTED" };
  }
  if (!ALLOWED_ENTITY_TYPES.has(entityType)) return { ...partial, error: "INVALID_ENTITY_TYPE" };

  const canonicalCode = resolveMediaCollectionCode(codeInput, expectedCollectionCode);
  if (!canonicalCode) return { ...partial, error: "COLLECTION_CODE_UNKNOWN" };

  if (entityType === "collection" && slug !== "cover") {
    return {
      ...partial,
      collectionCodeCanonical: canonicalCode,
      isLegacyCollectionAlias: codeInput.toUpperCase() !== canonicalCode,
      error: "COLLECTION_SLUG_MUST_BE_COVER",
    };
  }

  if (entityType === "collection" && mediaState.stateType) {
    return {
      ...partial,
      collectionCodeCanonical: canonicalCode,
      isLegacyCollectionAlias: codeInput.toUpperCase() !== canonicalCode,
      error: "COLLECTION_STATE_NOT_ALLOWED",
    };
  }

  return {
    ...partial,
    valid: true,
    collectionCodeCanonical: canonicalCode,
    isLegacyCollectionAlias: codeInput.toUpperCase() !== canonicalCode,
    error: null,
  };
}

export { parseMediaState };
export default { parseMediaFilename, parseMediaState };
