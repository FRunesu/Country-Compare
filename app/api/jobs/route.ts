import { NextRequest, NextResponse } from 'next/server';
import { getJobMarket, supportedRoles } from '../../../lib/jobs';
import { locations } from '../../../lib/data';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const role = params.get('role') || 'Software Engineer';
  const origin = params.get('origin') || locations[0].slug;
  const target = params.get('target') || locations[2].slug;
  return NextResponse.json({
    ok: true,
    roles: supportedRoles(),
    origin: getJobMarket(role, origin),
    target: getJobMarket(role, target),
    note: 'Salary provider adapters can replace the seed estimate when an official or licensed feed is configured.',
  });
}