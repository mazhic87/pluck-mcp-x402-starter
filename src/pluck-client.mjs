/**
 * Zero-dependency client for Pluck's Streamable HTTP MCP server
 * (https://plucklive.com/api/mcp) and x402 v2 / Tempo MPP endpoints.
 */

export const PLUCK_ORIGIN = process.env.PLUCK_ORIGIN || 'https://plucklive.com';
export const PLUCK_MCP_URL = `${PLUCK_ORIGIN}/api/mcp`;

let nextRpcId = 1;

/**
 * Send a JSON-RPC 2.0 request to Pluck's MCP endpoint.
 * Optionally attaches x-pluck-key if PLUCK_API_KEY is set.
 */
export async function mcpCall(method, params = {}, apiKey = process.env.PLUCK_API_KEY) {
  const headers = {
    'content-type': 'application/json',
    accept: 'application/json, text/event-stream',
  };
  if (apiKey) headers['x-pluck-key'] = apiKey;

  const res = await fetch(PLUCK_MCP_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({ jsonrpc: '2.0', id: nextRpcId++, method, params }),
  });

  if (!res.ok) {
    throw new Error(`Pluck MCP HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  const payload = await res.json();
  if (payload.error) {
    throw new Error(`Pluck MCP RPC error ${payload.error.code}: ${payload.error.message}`);
  }
  return payload.result;
}

/**
 * Call a named MCP tool and parse its JSON text payload when available.
 */
export async function callPluckTool(name, args = {}, apiKey = process.env.PLUCK_API_KEY) {
  const result = await mcpCall('tools/call', { name, arguments: args }, apiKey);
  const text = result?.content?.find((c) => c.type === 'text')?.text;
  if (typeof text !== 'string') return result;
  try {
    return JSON.parse(text);
  } catch {
    return { text };
  }
}

/**
 * Decode a base64-encoded x402 v2 PAYMENT-REQUIRED header.
 */
export function decodePaymentRequiredHeader(headerValue) {
  if (!headerValue) return null;
  try {
    return JSON.parse(Buffer.from(headerValue, 'base64').toString('utf8'));
  } catch {
    return null;
  }
}

/**
 * Call a Pluck /api/x402/* endpoint.
 * When unpaid (HTTP 402), returns the decoded x402 v2 (Base USDC) and
 * Tempo MPP (WWW-Authenticate) payment challenges so an agent wallet can settle.
 */
export async function callX402Endpoint(pathWithQuery, { apiKey = process.env.PLUCK_API_KEY, paymentHeader } = {}) {
  const url = `${PLUCK_ORIGIN}${pathWithQuery}`;
  const headers = { accept: 'application/json' };
  if (apiKey) headers['x-pluck-key'] = apiKey;
  if (paymentHeader) headers['payment-signature'] = paymentHeader;

  const res = await fetch(url, { method: 'GET', headers });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = { raw: text.slice(0, 400) };
  }

  if (res.status === 402) {
    return {
      status: 402,
      paymentRequired: decodePaymentRequiredHeader(res.headers.get('payment-required')),
      wwwAuthenticate: res.headers.get('www-authenticate'),
      body,
    };
  }

  return {
    status: res.status,
    freeRemaining: res.headers.get('x-pluck-free-remaining'),
    paymentReceipt: res.headers.get('payment-receipt') || res.headers.get('payment-response'),
    body,
  };
}
