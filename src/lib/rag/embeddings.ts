export const GEMINI_EMBEDDING_MODEL = "gemini-embedding-001";
export const GEMINI_EMBEDDING_DIM = 768;
export const GEMINI_EMBEDDING_TIMEOUT_MS = 2500;

interface GeminiEmbedApiResponse {
  embedding?: {
    values?: unknown;
  };
}

function isValidEmbeddingVector(values: unknown, expectedDim: number): values is number[] {
  if (!Array.isArray(values) || values.length !== expectedDim) {
    return false;
  }
  for (let i = 0; i < values.length; i += 1) {
    const val = values[i];
    if (typeof val !== "number" || !Number.isFinite(val)) {
      return false;
    }
  }
  return true;
}

/**
 * Fetches a 768-dimensional query embedding from Google Gemini (`gemini-embedding-001`)
 * with an AbortController timeout. Returns `null` when `GEMINI_API_KEY` is unset or on
 * any network/HTTP/timeout error so the Rust WASM engine transparently falls back to BM25.
 */
export async function fetchQueryEmbedding(
  query: string,
  timeoutMs: number = GEMINI_EMBEDDING_TIMEOUT_MS
): Promise<number[] | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const trimmedQuery = query.trim();
  if (!apiKey || !trimmedQuery) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_EMBEDDING_MODEL}:embedContent`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        model: `models/${GEMINI_EMBEDDING_MODEL}`,
        taskType: "RETRIEVAL_QUERY",
        outputDimensionality: GEMINI_EMBEDDING_DIM,
        content: {
          parts: [{ text: trimmedQuery }],
        },
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as GeminiEmbedApiResponse;
    const values = payload.embedding?.values;
    if (!isValidEmbeddingVector(values, GEMINI_EMBEDDING_DIM)) {
      return null;
    }

    return values;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
