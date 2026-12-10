#!/usr/bin/env node

/**
 * pdfpixels-mcp — Zero-dependency stdio-to-Streamable-HTTP MCP bridge for PdfPixels.
 * Connects Claude Desktop, Cursor, Windsurf, Cline, and VS Code to
 * https://www.pdfpixels.com/api/mcp with zero authentication required.
 */

import readline from 'node:readline';

const ENDPOINT = process.env.PDFPIXELS_MCP_URL || 'https://www.pdfpixels.com/api/mcp';

let sessionId = null;

async function forwardJsonRpc(rawLine) {
  const trimmed = rawLine.trim();
  if (!trimmed) return;

  let payload;
  try {
    payload = JSON.parse(trimmed);
  } catch {
    process.stdout.write(
      JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error: invalid JSON input' },
      }) + '\n',
    );
    return;
  }

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    'User-Agent': 'pdfpixels-mcp/1.1.0',
  };
  if (sessionId) {
    headers['Mcp-Session-Id'] = sessionId;
  }

  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const returnedSession = response.headers.get('mcp-session-id');
    if (returnedSession) {
      sessionId = returnedSession;
    }

    // Notifications (no id) or 202 Accepted produce no JSON-RPC response line
    if (response.status === 202 || payload.id === undefined) {
      return;
    }

    const text = await response.text();
    if (!text.trim()) return;

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('text/event-stream')) {
      for (const line of text.split(/\r?\n/)) {
        if (line.startsWith('data:')) {
          const data = line.slice(5).trim();
          if (data) process.stdout.write(data + '\n');
        }
      }
      return;
    }

    process.stdout.write(text.trim() + '\n');
  } catch (err) {
    if (payload.id !== undefined) {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: '2.0',
          id: payload.id,
          error: {
            code: -32603,
            message: `Upstream PdfPixels MCP request failed: ${err instanceof Error ? err.message : String(err)}`,
          },
        }) + '\n',
      );
    }
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on('line', (line) => {
  void forwardJsonRpc(line);
});
