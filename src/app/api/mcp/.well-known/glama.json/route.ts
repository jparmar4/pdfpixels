import { NextResponse } from 'next/server';

export const dynamic = 'force-static';

export function GET() {
  return NextResponse.json(
    {
      $schema: 'https://glama.ai/mcp/schemas/server.json',
      maintainers: ['jparmar4'],
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=86400',
        'Access-Control-Allow-Origin': '*',
      },
    },
  );
}
