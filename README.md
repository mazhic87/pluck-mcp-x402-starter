# Pluck MCP + x402 Ecommerce & TikTok Shop Starter

Zero-dependency Node.js starter template for building autonomous ecommerce and TikTok Shop workflows on [Pluck](https://plucklive.com) (`com.plucklive/pluck`), covering all 23 Streamable HTTP MCP tools and pay-per-call x402 v2 (Base USDC) / Tempo MPP endpoints.

See the full API reference at [plucklive.com/agents](https://plucklive.com/agents).

## Quick Install (MCP)

### Claude Code
```bash
claude mcp add --transport http pluck https://plucklive.com/api/mcp
```

### Cursor / MCP JSON
Included at [`.cursor/mcp.json`](./.cursor/mcp.json):
```json
{
  "mcpServers": {
    "pluck": {
      "url": "https://plucklive.com/api/mcp"
    }
  }
}
```

## Run the Live Agent Demo

Requires Node.js 20+ (zero `npm install` needed):

```bash
node src/demo.mjs
```

Pass a custom Shopify product URL and TikTok opening hook:

```bash
node src/demo.mjs "https://www.allbirds.com/products/mens-tree-runners" "Three reasons your skincare routine stops working after week two, and the 10-second fix"
```

Optional environment variables:
- `PLUCK_API_KEY`: attach a free 30-day trial key (`https://plucklive.com/api/keys/free`) or Pro Pass `x-pluck-key`.
- `PRINT_JSON=1`: print the full structured JSON report to stdout.
- `SAVE_EXAMPLE=1`: update [`examples/live-output.json`](./examples/live-output.json).

Run unit tests:
```bash
node --test test/client.test.mjs
```

## What the Demo Runs

1. **MCP handshake & discovery**: calls `initialize` and `tools/list` on `https://plucklive.com/api/mcp` (`pluck-mcp@1.5.1`, 23 read-only tools).
2. **TikTok 3-second hook scoring**: runs `score_tiktok_hook` (`gemini-decision-1` engine).
3. **SEO / GEO readiness audit**: runs `audit_seo_geo_meta` on a storefront URL.
4. **Shopify product extraction & URL-to-Markdown**: runs `extract_shopify_product` and `extract_url_markdown`.
5. **x402 v2 & Tempo MPP negotiation**: calls `GET /api/x402/url-markdown` and decodes the `Payment-Required` base64 challenge (`eip155:8453` Base USDC `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`, `2000` base units = `$0.002`) alongside the `WWW-Authenticate` Tempo MPP header.

## Captured Live Output (`2026-12-11`)

Full saved artifact: [`examples/live-output.json`](./examples/live-output.json)

```json
{
  "capturedAt": "2026-12-11T04:06:29.811Z",
  "mcpServer": {
    "name": "pluck-mcp",
    "version": "1.5.1"
  },
  "toolCount": 23,
  "sampleTools": [
    "extract_url_markdown",
    "detect_store_tech_stack",
    "classify_buyer_intent",
    "audit_seo_geo_meta",
    "verify_email",
    "inspect_domain_intel"
  ],
  "hookScore": {
    "hook": "Three reasons your skincare routine stops working after week two, and the 10-second fix",
    "score": 2.21,
    "verdict": "strong",
    "engine": "gemini-decision-1",
    "latencyMs": 223,
    "x402Endpoint": "https://plucklive.com/api/x402/score-hook"
  },
  "seoGeoAudit": {
    "url": "https://plucklive.com/",
    "seoGeoScore": 76,
    "grade": "B",
    "h1Count": 1,
    "hasOpenGraph": true
  },
  "shopifyProduct": {
    "sourceUrl": "https://www.allbirds.com/products/mens-tree-runners",
    "title": "Allbirds Men's Shoes | Shop Sustainable Footwear for Men",
    "brand": "Allbirds",
    "isProductPage": true,
    "factsCount": 2
  },
  "urlMarkdown": {
    "url": "https://plucklive.com/",
    "title": "Pluck | TikTok Shop Compliance Guard & 23 Ecommerce Agent APIs",
    "headings": [
      "# Pluck: TikTok Shop US Compliance Guard, AHR & SPS Appeal Generators, and 23 Ecommerce MCP / x402 APIs"
    ],
    "markdownLength": 446
  },
  "x402Challenge": {
    "status": 402,
    "x402Version": 2,
    "accepts": [
      {
        "scheme": "exact",
        "network": "eip155:8453",
        "amount": "2000",
        "asset": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"
      }
    ],
    "hasTempoMppChallenge": true
  }
}
```

## License

[MIT](./LICENSE)

---

Built as an open-source example for a Pluck Taskmarket bounty.
