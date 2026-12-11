import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mcpCall, callPluckTool, callX402Endpoint } from './pluck-client.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const storeUrl = process.argv[2] || 'https://www.allbirds.com/products/mens-tree-runners';
const hookText =
  process.argv[3] ||
  'Three reasons your skincare routine stops working after week two, and the 10-second fix';

async function main() {
  const capturedAt = new Date().toISOString();

  // 1. Initialize MCP session & list available read-only tools
  const init = await mcpCall('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'pluck-mcp-x402-starter', version: '1.0.0' },
  });
  const { tools } = await mcpCall('tools/list', {});

  // 2. Run a real ecommerce / TikTok Shop workflow via live Pluck MCP tools
  const [hookScore, seoGeoAudit, shopifyProduct, urlMarkdown] = await Promise.all([
    callPluckTool('score_tiktok_hook', { hook: hookText }),
    callPluckTool('audit_seo_geo_meta', { url: 'https://plucklive.com' }),
    callPluckTool('extract_shopify_product', { url: storeUrl }),
    callPluckTool('extract_url_markdown', { url: 'https://plucklive.com' }),
  ]);

  // 3. Inspect a live x402 v2 / Tempo MPP 402 payment challenge
  const x402Challenge = await callX402Endpoint(
    '/api/x402/url-markdown?url=https%3A%2F%2Fplucklive.com'
  );

  const summary = {
    capturedAt,
    mcpServer: init.serverInfo,
    toolCount: tools.length,
    sampleTools: tools.slice(0, 6).map((t) => t.name),
    hookScore: {
      hook: hookText,
      score: hookScore.score,
      verdict: hookScore.verdict,
      engine: hookScore.engine,
      latencyMs: hookScore.latencyMs,
      x402Endpoint: hookScore.x402Endpoint,
    },
    seoGeoAudit: {
      url: seoGeoAudit.url,
      seoGeoScore: seoGeoAudit.seoGeoScore,
      grade: seoGeoAudit.grade,
      h1Count: seoGeoAudit.h1Count,
      hasOpenGraph: seoGeoAudit.hasOpenGraph,
    },
    shopifyProduct: {
      sourceUrl: shopifyProduct.sourceUrl,
      title: shopifyProduct.title,
      brand: shopifyProduct.brand,
      isProductPage: shopifyProduct.isProductPage,
      factsCount: shopifyProduct.facts?.length ?? 0,
    },
    urlMarkdown: {
      url: urlMarkdown.url,
      title: urlMarkdown.title,
      headings: urlMarkdown.headings?.slice(0, 3) ?? [],
      markdownLength: urlMarkdown.markdown?.length ?? 0,
    },
    x402Challenge: {
      status: x402Challenge.status,
      x402Version: x402Challenge.paymentRequired?.x402Version ?? null,
      accepts: (x402Challenge.paymentRequired?.accepts || []).map((a) => ({
        scheme: a.scheme,
        network: a.network,
        amount: a.amount ?? a.maxAmountRequired,
        asset: a.asset,
      })),
      hasTempoMppChallenge: Boolean(x402Challenge.wwwAuthenticate),
    },
  };

  if (process.env.SAVE_EXAMPLE === '1') {
    const outPath = path.join(__dirname, '..', 'examples', 'live-output.json');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(summary, null, 2) + '\n', 'utf8');
  }

  console.log(`MCP: ${summary.mcpServer.name}@${summary.mcpServer.version} (${summary.toolCount} tools)`);
  console.log(
    `Hook Score: ${summary.hookScore.score}/3 (${summary.hookScore.verdict}, ${summary.hookScore.latencyMs}ms) | SEO/GEO: ${summary.seoGeoAudit.seoGeoScore}/100 (${summary.seoGeoAudit.grade})`
  );
  console.log(
    `Shopify: "${summary.shopifyProduct.title}" | x402 HTTP ${summary.x402Challenge.status} (v${summary.x402Challenge.x402Version}, networks=${summary.x402Challenge.accepts.map((a) => a.network).join(',') || 'see-body'})`
  );
  if (process.env.PRINT_JSON === '1') {
    console.log(JSON.stringify(summary, null, 2));
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
