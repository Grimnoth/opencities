/** The few things the site asks of its database, Google's Firestore, over plain web requests. Only the server uses it, and the database refuses every browser (`firestore.rules`). */
export type Value = string | number;
export type Data = Record<string, Value>;
export type Write =
  /** Writes a document that must not be there yet. */ | { add: string; data: Data }
  /** Changes some fields of a document that must be there. */ | { set: string; data: Data }
  /** Deletes a document that must be there. */ | { drop: string }
  /** Counts up or down, and makes the document if it is missing. */ | { count: string; by: number; data?: Data };
export type Store = {
  get(path: string): Promise<Data | null>;
  find(list: string, field: string, is: "EQUAL" | "LESS_THAN" | "GREATER_THAN", value: Value, limit: number, most?: boolean): Promise<{ id: string; data: Data }[]>;
  /** How many documents a list has. Google counts them, so none is read. */
  size(list: string): Promise<number>;
  /** Does all of it or none. Gives the new number of each count, or null when a document was there that must not be, or the other way round. */
  commit(writes: Write[]): Promise<number[] | null>;
};

/** Whether these settings name a database and a way in: the site's own, through Google, or an emulator. next.config.ts asks too, so a page never offers what the server can't keep. */
export const hasDatabase = ({ FIRESTORE_PROJECT: project, FIRESTORE_HOST: host, GOOGLE_AUDIENCE: audience, GOOGLE_ACCOUNT: account }: Record<string, string | undefined>) => Boolean(project && (host || (audience && account)));

const pack = (data: Data) => Object.fromEntries(Object.entries(data).map(([k, v]) => [k, typeof v === "number" ? { integerValue: String(v) } : { stringValue: v }]));
type Packed = Record<string, { integerValue?: string; stringValue?: string }>;
const unpack = (fields: Packed = {}): Data => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v.integerValue !== undefined ? Number(v.integerValue) : v.stringValue ?? ""]));

/** `token` gives a pass that Google accepts. `host` is another address for tests, such as the emulator's. */
export function firestore(project: string, token: () => Promise<string>, host = "https://firestore.googleapis.com"): Store {
  const root = `projects/${project}/databases/(default)/documents`;
  const ask = async (path: string, body?: unknown) => fetch(`${host}/v1/${root}${path}`, { method: body ? "POST" : "GET", headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined, cache: "no-store", signal: AbortSignal.timeout(10_000) });
  const failed = async (r: Response) => new Error(`The database answered ${r.status}`);
  return {
    async get(path) {
      const r = await ask(`/${path}`);
      if (r.status === 404) return null;
      if (!r.ok) throw await failed(r);
      return unpack(((await r.json()) as { fields?: Packed }).fields);
    },
    async find(list, field, is, value, limit, most) {
      const r = await ask(":runQuery", { structuredQuery: { from: [{ collectionId: list }], where: { fieldFilter: { field: { fieldPath: field }, op: is, value: pack({ v: value }).v } }, ...(most && { orderBy: [{ field: { fieldPath: field }, direction: "DESCENDING" }] }), limit } });
      if (!r.ok) throw await failed(r);
      return ((await r.json()) as { document?: { name: string; fields?: Packed } }[]).flatMap(({ document: d }) => (d ? [{ id: d.name.split("/").at(-1)!, data: unpack(d.fields) }] : []));
    },
    async size(list) {
      const r = await ask(":runAggregationQuery", { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: list }] }, aggregations: [{ alias: "n", count: {} }] } });
      if (!r.ok) throw await failed(r);
      const n = Number(((await r.json()) as { result?: { aggregateFields?: Packed } }[])[0]?.result?.aggregateFields?.n?.integerValue);
      if (!Number.isInteger(n)) throw new Error("The database gave no number");
      return n;
    },
    async commit(writes) {
      const r = await ask(":commit", { writes: writes.map((w) =>
        "add" in w ? { update: { name: `${root}/${w.add}`, fields: pack(w.data) }, currentDocument: { exists: false } }
        : "set" in w ? { update: { name: `${root}/${w.set}`, fields: pack(w.data) }, updateMask: { fieldPaths: Object.keys(w.data) }, currentDocument: { exists: true } }
        : "drop" in w ? { delete: `${root}/${w.drop}`, currentDocument: { exists: true } }
        : { update: { name: `${root}/${w.count}`, fields: pack(w.data ?? {}) }, updateMask: { fieldPaths: Object.keys(w.data ?? {}) }, updateTransforms: [{ fieldPath: "n", increment: { integerValue: String(w.by) } }] }) });
      if (r.ok) return ((await r.json()) as { writeResults: { transformResults?: { integerValue?: string }[] }[] }).writeResults.flatMap((w) => (w.transformResults ? [Number(w.transformResults[0].integerValue)] : []));
      const { error } = (await r.json().catch(() => ({}))) as { error?: { status?: string } };
      if (["ALREADY_EXISTS", "NOT_FOUND", "FAILED_PRECONDITION"].includes(error?.status ?? "")) return null;
      throw await failed(r);
    },
  };
}
