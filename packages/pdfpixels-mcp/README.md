# PdfPixels MCP Server (`pdfpixels-mcp`)

Official open-source **Model Context Protocol (MCP)** & **Google A2UI v1.0** bridge for **[PdfPixels](https://www.pdfpixels.com)** — 157+ free, privacy-first online PDF and image tools with zero authentication, zero watermarks, and zero signup walls.

- **MCP Integration Hub:** https://www.pdfpixels.com/mcp
- **Remote Streamable HTTP Endpoint:** `https://www.pdfpixels.com/api/mcp`
- **Google A2UI v1.0 Endpoint:** `https://www.pdfpixels.com/api/a2ui`
- **OpenAPI 3.1 Specification:** https://www.pdfpixels.com/openapi.json
- **All Free PDF Tools (99+):** https://www.pdfpixels.com/pdf-tools
- **Free Ad-Free Embeddable Widgets:** https://www.pdfpixels.com/embed

---

## Available MCP Tools

| Tool | Purpose |
|---|---|
| `search_tools` | Search 157+ PDF & image tools by keyword, format, or category (supports `includeA2ui: true`) |
| `get_tool_details` | Fetch exact formats, processing mode (local WebAssembly vs. ephemeral cloud), size limits, and canonical URLs |
| `recommend_workflow` | Recommend the optimal single tool or multi-step workflow recipe for tasks like *"compress PDF under 2MB for USCIS"* |
| `get_platform_limits` | Retrieve verified file-size ceilings, rate limits, and zero-retention security specs |
| `render_a2ui_surface` | Generate a spec-compliant Google A2UI v1.0 interactive surface for tool search, details, workflows, or limits |

---

## Quick Setup

### Option 1: Direct Remote Streamable HTTP (Recommended — No Install)

```json
{
  "mcpServers": {
    "pdfpixels": {
      "url": "https://www.pdfpixels.com/api/mcp"
    }
  }
}
```

### Option 2: Local `stdio` via `npx` (Claude Desktop, Cursor, Windsurf, Cline)

```json
{
  "mcpServers": {
    "pdfpixels": {
      "command": "npx",
      "args": ["-y", "pdfpixels-mcp"]
    }
  }
}
```

---

## Original Research & Benchmarks

- [Client-Side vs. Cloud PDF Tools Benchmark (2026)](https://www.pdfpixels.com/benchmarks/client-side-vs-cloud-pdf-tools) — Reproducible latency (4.8ms–59.1ms) and zero-upload privacy benchmarks
- [2026 Email & Portal PDF File Size Limits](https://www.pdfpixels.com/research/pdf-size-limits-2026) — Verified upload caps across 50+ government, court, and email portals
- [JPEG & WebP Quality Benchmark (2026)](https://www.pdfpixels.com/research/compression-benchmark-2026) — Empirical byte-size and visual-delta measurements across 40 real images

---

## Publishing to npm & Official MCP Registry

```bash
cd packages/pdfpixels-mcp
npm publish --access public

# Publish to the Official MCP Registry (auto-syndicates to PulseMCP, GitHub MCP Registry, etc.)
# See https://github.com/modelcontextprotocol/registry
mcp-publisher login github
mcp-publisher publish
```

## License

MIT — Copyright © PdfPixels (https://www.pdfpixels.com)
