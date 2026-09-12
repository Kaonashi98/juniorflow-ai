import { PublicApiError } from "@/lib/api-errors";

const MAX_REQUEST_BYTES = 20_000;

export async function readJsonBody(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type")
    ?.split(";", 1)[0]
    .trim()
    .toLowerCase();
  if (contentType !== "application/json") {
    throw new PublicApiError(
      "INVALID_INPUT",
      "The request content type must be application/json.",
      415,
      false,
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    throw new PublicApiError(
      "INVALID_INPUT",
      "The request is too large.",
      413,
      false,
    );
  }

  const reader = request.body?.getReader();
  if (!reader) {
    throw new PublicApiError(
      "INVALID_INPUT",
      "The request body must be valid JSON.",
      400,
      false,
    );
  }

  const chunks: Uint8Array[] = [];
  let receivedBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    receivedBytes += value.byteLength;
    if (receivedBytes > MAX_REQUEST_BYTES) {
      await reader.cancel();
      throw new PublicApiError(
        "INVALID_INPUT",
        "The request is too large.",
        413,
        false,
      );
    }
    chunks.push(value);
  }

  const body = new Uint8Array(receivedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
  } catch {
    throw new PublicApiError(
      "INVALID_INPUT",
      "The request body must be valid JSON.",
      400,
      false,
    );
  }

  return value;
}
