import { randomUUID } from "node:crypto";
import { ZodError, type ZodType } from "zod";

export class CommerceError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
  }
}

export async function readBody(request: Request, maxBytes: number) {
  if (!request.body) throw new CommerceError(400, "invalid_body", "Faltan los datos de la solicitud.");
  if (Number(request.headers.get("content-length")) > maxBytes) {
    throw new CommerceError(413, "body_too_large", "La solicitud supera el tamaño permitido.");
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new CommerceError(413, "body_too_large", "La solicitud supera el tamaño permitido.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, size);
}

export async function readJSON<T>(request: Request, schema: ZodType<T>, maxBytes = 24_576) {
  if (request.headers.get("content-type")?.split(";", 1)[0].trim() !== "application/json") {
    throw new CommerceError(415, "invalid_content_type", "Se esperan datos en formato JSON.");
  }
  const body = await readBody(request, maxBytes);
  let data: unknown;
  try {
    data = JSON.parse(body.toString("utf8"));
  } catch {
    throw new CommerceError(400, "invalid_json", "La solicitud contiene JSON inválido.");
  }
  return schema.parse(data);
}

export async function respond(operation: () => Promise<Response>) {
  try {
    const response = await operation();
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    const requestId = randomUUID();
    const problem = error instanceof CommerceError
      ? error
      : error instanceof ZodError
        ? new CommerceError(400, "validation_failed", "Revisa los datos de la solicitud.")
        : new CommerceError(500, "internal_error", "No pudimos completar la solicitud.");

    if (problem.status === 500) console.error("Commerce request failed", { requestId });
    return Response.json({ code: problem.code, message: problem.message, error: problem.message, requestId }, {
      status: problem.status,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
