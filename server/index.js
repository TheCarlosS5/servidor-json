import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ENTITY_KEYS } from "../public/js/config/schema.js";
import { isId } from "../public/js/utils/validators.js";
import { ApiError, openDatabase } from "./database.js";

const defaultFile = fileURLToPath(new URL("../message.json", import.meta.url));
const publicDir = fileURLToPath(new URL("../public/", import.meta.url));
const bodyLimit = 16 * 1024;
const urlLimit = 256;
const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function send(response, status, type, body, head = false) {
  response.writeHead(status, {
    "Content-Type": type,
    "Content-Length": Buffer.byteLength(body),
    "X-Content-Type-Options": "nosniff",
  });
  response.end(head ? undefined : body);
}

function json(response, status, body, head = false) {
  response.setHeader("Cache-Control", "no-store");
  send(response, status, "application/json; charset=utf-8", JSON.stringify(body), head);
}

function readJson(request) {
  const type = request.headers["content-type"]?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json" || request.headers["content-encoding"]) {
    throw new ApiError(415, "Envía el cuerpo en formato application/json sin compresión.");
  }

  const oversized = () => new ApiError(413, "El cuerpo JSON admite hasta 16 KiB.");
  if (Number(request.headers["content-length"]) > bodyLimit) throw oversized();

  return new Promise((resolveBody, rejectBody) => {
    const chunks = [];
    let size = 0;
    function collect(chunk) {
      size += chunk.length;
      if (size > bodyLimit) {
        request.off("data", collect);
        chunks.length = 0;
        rejectBody(oversized());
      } else {
        chunks.push(chunk);
      }
    }
    request.on("data", collect);
    request.on("error", rejectBody);
    request.on("end", () => {
      if (size > bodyLimit) return;
      try {
        const text = new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
        resolveBody(JSON.parse(text));
      } catch {
        rejectBody(new ApiError(400, "El cuerpo debe contener JSON válido en UTF-8."));
      }
    });
  });
}

function pathParts(rawUrl) {
  if (rawUrl.length > urlLimit) throw new ApiError(414, "La URL excede 256 caracteres.");
  let path;
  try {
    path = decodeURIComponent(rawUrl.split("?", 1)[0]);
  } catch {
    throw new ApiError(400, "La URL contiene caracteres inválidos.");
  }
  if (!path.startsWith("/") || !/^[/A-Za-z0-9_.-]+$/.test(path)) throw new ApiError(400, "La URL contiene caracteres inválidos.");
  const parts = path.replace(/\/$/, "").slice(1).split("/");
  if (parts.some((part) => part === "." || part === "..")) throw new ApiError(400, "La ruta no es válida.");
  return parts;
}

async function servePublic(parts, response, head) {
  const [root] = parts;
  const name = root ? parts.join("/") : "index.html";
  const canServe = name === "index.html" || ["css", "js", "assets"].includes(root);
  const type = contentTypes[extname(name)];
  if (!canServe || !type) throw new ApiError(404, "La ruta solicitada no existe.");
  let contents;
  try {
    contents = await readFile(join(publicDir, name));
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") throw new ApiError(404, "El archivo solicitado no existe.");
    throw error;
  }
  send(response, 200, type, contents, head);
}

function methodNotAllowed(response, allowed) {
  response.setHeader("Allow", allowed.join(", "));
  throw new ApiError(405, "Método no permitido para este recurso.");
}

export async function createAcademicServer({ file = defaultFile, log = console.log } = {}) {
  const database = await openDatabase(file);
  return createServer({ requestTimeout: 15_000, maxHeaderSize: 8 * 1024 }, async (request, response) => {
    const { method, url } = request;
    const head = method === "HEAD";
    response.on("finish", () => log(method + " " + url.replace(/[\r\n]/g, "").slice(0, urlLimit) + " " + response.statusCode));

    try {
      const [entity, id, ...extra] = pathParts(url);
      if (!ENTITY_KEYS.includes(entity)) {
        if (!["GET", "HEAD"].includes(method)) methodNotAllowed(response, ["GET", "HEAD"]);
        await servePublic([entity, ...(id === undefined ? [] : [id, ...extra])], response, head);
        return;
      }
      if (extra.length) throw new ApiError(404, "La ruta solicitada no existe.");
      if (id !== undefined && !isId(id)) throw new ApiError(400, "El identificador de la ruta no es válido.");

      const allowed = id === undefined ? ["GET", "HEAD", "POST"] : ["GET", "HEAD", "PATCH", "PUT", "DELETE"];
      if (!allowed.includes(method)) methodNotAllowed(response, allowed);
      if (["GET", "HEAD", "DELETE"].includes(method) &&
          (Number(request.headers["content-length"]) > 0 || request.headers["transfer-encoding"])) {
        throw new ApiError(400, "Este método no acepta un cuerpo.");
      }
      if (method === "GET" || head) {
        json(response, 200, database.get(entity, id), head);
        return;
      }

      const payload = method === "DELETE" ? undefined : await readJson(request);
      const record = await database.mutate(method, entity, id, payload);
      if (method === "POST") response.setHeader("Location", "/" + entity + "/" + record.id);
      json(response, method === "POST" ? 201 : 200, record);
    } catch (error) {
      if (!request.complete) {
        response.setHeader("Connection", "close");
        request.resume();
      }
      if (!(error instanceof ApiError)) console.error(error);
      json(response, error.status ?? 500, {
        message: error instanceof ApiError ? error.message : "No se pudo completar la operación.",
        ...(error.fields && Object.keys(error.fields).length ? { fields: error.fields } : {}),
      }, head);
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const port = Number(process.env.PORT ?? 3000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT debe ser un entero entre 1 y 65535.");
    const server = await createAcademicServer();
    server.on("error", (error) => {
      console.error("No se pudo iniciar la API: " + error.message);
      process.exitCode = 1;
    });
    server.listen(port, "127.0.0.1", () => console.log("Gestión académica en http://localhost:" + port));
  } catch (error) {
    console.error("No se pudo iniciar la API: " + error.message);
    process.exitCode = 1;
  }
}
