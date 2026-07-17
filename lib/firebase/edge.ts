/**
 * Edge-compatible Firestore reads via the REST API.
 *
 * Public SSR/ISR pages and middleware run on the Cloudflare edge, where the
 * Admin SDK (Node-only) can't run. This module reads documents with `fetch`
 * against the Firestore REST endpoint using the public web API key, so it works
 * in the edge runtime. Reads only — every write stays in a Cloud Function.
 *
 * Access is still governed by Firestore security rules, exactly like the client
 * Web SDK. Only publicly-readable documents (e.g. `site_config/global`, public
 * profile/listing data) should be fetched here.
 */
import { firebaseConfig, FIREBASE_PROJECT_ID } from "./config";

const BASE = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents`;

/** Firestore REST typed-value → plain JS. */
type FsValue = Record<string, unknown>;

function decodeValue(v: FsValue): unknown {
  if (v == null) return null;
  if ("nullValue" in v) return null;
  if ("stringValue" in v) return v.stringValue as string;
  if ("booleanValue" in v) return v.booleanValue as boolean;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue as number;
  if ("timestampValue" in v) return new Date(v.timestampValue as string);
  if ("referenceValue" in v) return v.referenceValue as string;
  if ("mapValue" in v) {
    return decodeFields((v.mapValue as { fields?: Record<string, FsValue> }).fields);
  }
  if ("arrayValue" in v) {
    const values = (v.arrayValue as { values?: FsValue[] }).values ?? [];
    return values.map(decodeValue);
  }
  // geoPointValue, bytesValue, etc. are rare here — return raw.
  return v;
}

function decodeFields(fields?: Record<string, FsValue>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields) return out;
  for (const [k, v] of Object.entries(fields)) out[k] = decodeValue(v);
  return out;
}

function encodeValue(v: unknown): FsValue {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") {
    return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  }
  return { stringValue: String(v) };
}

export interface EdgeGetOptions {
  /** Cache TTL hint (seconds) for the underlying fetch. Default 30s. */
  revalidate?: number;
}

/**
 * Fetch a single document as a typed plain object, or `null` if it doesn't
 * exist / isn't readable. `path` is collection/doc, e.g. `site_config/global`.
 */
export async function edgeGetDoc<T = Record<string, unknown>>(
  path: string,
  opts: EdgeGetOptions = {},
): Promise<T | null> {
  const url = `${BASE}/${path}?key=${firebaseConfig.apiKey}`;
  const res = await fetch(url, {
    next: { revalidate: opts.revalidate ?? 30 },
  });
  if (res.status === 404 || res.status === 403) return null;
  if (!res.ok) return null;
  const json = (await res.json()) as { fields?: Record<string, FsValue> };
  return decodeFields(json.fields) as T;
}

export interface EdgeQueryFilter {
  field: string;
  op:
    | "EQUAL"
    | "NOT_EQUAL"
    | "GREATER_THAN"
    | "GREATER_THAN_OR_EQUAL"
    | "LESS_THAN"
    | "LESS_THAN_OR_EQUAL"
    | "ARRAY_CONTAINS";
  value: unknown;
}

export interface EdgeQueryOptions {
  /** Equality/comparison filters, AND-combined. */
  where?: EdgeQueryFilter[];
  orderBy?: { field: string; direction?: "ASCENDING" | "DESCENDING" };
  limit?: number;
  revalidate?: number;
}

/** A decoded document with its Firestore id attached. */
export type WithId<T> = T & { id: string };

/**
 * Run a structured query against one collection via the Firestore REST API.
 * Edge-safe; reads only publicly-readable collections. Returns [] on any error
 * or empty result — callers render honest empty states, never fabricated data.
 */
export async function edgeRunQuery<T = Record<string, unknown>>(
  collectionId: string,
  opts: EdgeQueryOptions = {},
): Promise<WithId<T>[]> {
  const structuredQuery: Record<string, unknown> = { from: [{ collectionId }] };

  if (opts.where?.length) {
    const filters = opts.where.map((f) => ({
      fieldFilter: {
        field: { fieldPath: f.field },
        op: f.op,
        value: encodeValue(f.value),
      },
    }));
    structuredQuery.where =
      filters.length === 1
        ? filters[0]
        : { compositeFilter: { op: "AND", filters } };
  }
  if (opts.orderBy) {
    structuredQuery.orderBy = [
      {
        field: { fieldPath: opts.orderBy.field },
        direction: opts.orderBy.direction ?? "DESCENDING",
      },
    ];
  }
  if (opts.limit) structuredQuery.limit = opts.limit;

  const url = `${BASE}:runQuery?key=${firebaseConfig.apiKey}`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ structuredQuery }),
      next: { revalidate: opts.revalidate ?? 30 },
    });
  } catch {
    return [];
  }
  if (!res.ok) return [];

  const rows = (await res.json()) as {
    document?: { name: string; fields?: Record<string, FsValue> };
  }[];

  const out: WithId<T>[] = [];
  for (const row of rows) {
    if (!row.document) continue; // readTime-only rows
    const id = row.document.name.split("/").pop() ?? "";
    out.push({ id, ...(decodeFields(row.document.fields) as T) });
  }
  return out;
}
