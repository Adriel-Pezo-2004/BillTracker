/** La API respondió 401: hay que volver a iniciar sesión. */
export class SessionExpiredError extends Error {}

/** Cualquier otra respuesta que no es un éxito. `message` es el error que explicó la API. */
export class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
  }
}

export async function requestJson<T>(url: string, init?: { method: string; body?: unknown }): Promise<T> {
  const response = await fetch(url, {
    method: init?.method,
    headers: init?.body === undefined ? undefined : { "Content-Type": "application/json" },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
  })
  if (response.status === 401) throw new SessionExpiredError(url)
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new RequestError(response.status, data?.error ?? `${url} respondió ${response.status}`)
  }
  return response.json()
}
