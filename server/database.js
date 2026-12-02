import { randomUUID } from "node:crypto";
import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { ENTITY_KEYS, getDependencies, RECORD_FIELDS } from "../public/js/config/schema.js";
import { isId, sameId, validateRecord } from "../public/js/utils/validators.js";

export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateStoredData(data) {
  if (!isObject(data)) throw new Error("message.json debe contener un objeto.");
  for (const entity of ENTITY_KEYS) {
    if (!Array.isArray(data[entity])) throw new Error("Falta la colección " + entity + " en message.json.");
    const ids = new Set();
    for (const record of data[entity]) {
      if (!isObject(record) || !isId(record.id) || ids.has(record.id)) {
        throw new Error("Hay un registro con un identificador inválido o repetido en " + entity + ".");
      }
      ids.add(record.id);
    }
  }

  for (const entity of ENTITY_KEYS) {
    const allowed = new Set(["id", ...RECORD_FIELDS[entity].map(({ name }) => name)]);
    for (const record of data[entity]) {
      const unknownField = Object.keys(record).some((key) => !allowed.has(key));
      const { errors } = validateRecord(entity, record, data, record);
      if (unknownField || Object.keys(errors).length) {
        const fields = unknownField ? "campos desconocidos" : Object.keys(errors).join(", ");
        throw new Error("Revisa " + entity + "/" + record.id + " en message.json (" + fields + ").");
      }
    }
  }
}

function ensurePayload(entity, payload) {
  if (!isObject(payload) || !Object.keys(payload).length) {
    throw new ApiError(400, "Envía un objeto JSON con al menos un campo.");
  }
  const allowed = new Set(RECORD_FIELDS[entity].map(({ name }) => name));
  if (Object.keys(payload).some((key) => !allowed.has(key))) {
    throw new ApiError(400, "El JSON contiene campos desconocidos o de solo lectura, como id.");
  }
}

export async function openDatabase(file) {
  let data = JSON.parse((await readFile(file, "utf8")).replace(/^\uFEFF/, ""));
  validateStoredData(data);
  let writes = Promise.resolve();

  function get(entity, id) {
    if (id === undefined) return data[entity];
    const record = data[entity].find((item) => sameId(item.id, id));
    if (!record) throw new ApiError(404, "El registro solicitado no existe.");
    return record;
  }

  async function persist(entity, rows) {
    const next = { ...data, [entity]: rows };
    const temp = file + "." + randomUUID() + ".tmp";
    try {
      await writeFile(temp, JSON.stringify(next, null, 2) + "\n", { encoding: "utf8", flag: "wx" });
      await rename(temp, file);
    } catch (error) {
      await rm(temp, { force: true }).catch(() => {});
      throw error;
    }
    data = next;
  }

  function mutate(method, entity, id, payload) {
    const operation = writes.then(async () => {
      const current = method === "POST" ? null : get(entity, id);
      const rows = data[entity];

      if (method === "DELETE") {
        const dependencies = getDependencies(data, entity, id);
        if (Object.keys(dependencies).length) {
          const counts = Object.entries(dependencies).map(([key, records]) => records.length + " en " + key);
          throw new ApiError(409, "Este registro tiene vínculos: " + counts.join(", ") + ". Resuelve sus vínculos antes de eliminarlo.");
        }
        await persist(entity, rows.filter((item) => item !== current));
        return current;
      }

      ensurePayload(entity, payload);
      const candidate = method === "PATCH" ? { ...current, ...payload } : payload;
      const { errors, value, conflict } = validateRecord(entity, candidate, data, current);
      if (Object.keys(errors).length) {
        throw new ApiError(conflict ? 409 : 422, Object.values(errors)[0], errors);
      }

      const record = { id: current?.id ?? randomUUID(), ...value };
      await persist(entity, current ? rows.map((item) => item === current ? record : item) : [...rows, record]);
      return record;
    });
    writes = operation.catch(() => {});
    return operation;
  }

  return { get, mutate };
}
