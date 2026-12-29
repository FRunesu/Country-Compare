import { NextResponse } from 'next/server';
export async function POST() { return NextResponse.json({ ok:true, message:'Sync stub accepted. Cron can refresh exchange rates daily, PPP monthly, tax brackets annually, and job stats monthly.', datasets:[{name:'exchange_rates', cadence:'daily'},{name:'ppp_costs', cadence:'monthly'},{name:'tax_brackets', cadence:'annual'},{name:'job_market', cadence:'monthly'}], syncedAt:new Date().toISOString() }); }

