import { NextResponse } from 'next/server';

type WorldBankRow = { countryiso3code?: string; date?: string; value?: number | null };

async function fetchJson<T>(url: string, revalidate: number): Promise<T> {
  const response = await fetch(url, { next: { revalidate } });
  if (!response.ok) throw new Error(`Provider request failed: ${response.status}`);
  return response.json() as Promise<T>;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const from = (searchParams.get('from') || 'CA').toUpperCase();
  const to = (searchParams.get('to') || 'ZW').toUpperCase();
  const fxFrom = (searchParams.get('fxFrom') || 'CAD').toUpperCase();
  const fxTo = (searchParams.get('fxTo') || 'USD').toUpperCase();
  try {
    const [fx, fromPpp, toPpp, fromCpi, toCpi] = await Promise.all([
      fetchJson<{ date: string; rates: Record<string, number> }>(`https://api.frankfurter.app/latest?from=${fxFrom}&to=${fxTo}`, 86400),
      fetchJson<[WorldBankRow[], WorldBankRow[]]>(`https://api.worldbank.org/v2/country/${from}/indicator/PA.NUS.PPP?format=json&per_page=10`, 31536000),
      fetchJson<[WorldBankRow[], WorldBankRow[]]>(`https://api.worldbank.org/v2/country/${to}/indicator/PA.NUS.PPP?format=json&per_page=10`, 31536000),
      fetchJson<[WorldBankRow[], WorldBankRow[]]>(`https://api.worldbank.org/v2/country/${from}/indicator/FP.CPI.TOTL?format=json&per_page=10`, 31536000),
      fetchJson<[WorldBankRow[], WorldBankRow[]]>(`https://api.worldbank.org/v2/country/${to}/indicator/FP.CPI.TOTL?format=json&per_page=10`, 31536000),
    ]);
    const origin = fromPpp[1]?.find(row => row.value != null);
    const target = toPpp[1]?.find(row => row.value != null);
    if (!origin?.value || !target?.value) throw new Error('PPP data unavailable for one of these countries');
    const originCpi = fromCpi[1]?.find(row => row.value != null);
    const targetCpi = toCpi[1]?.find(row => row.value != null);
    const cpiAdjustment = originCpi?.value && targetCpi?.value ? targetCpi.value / originCpi.value : 1;
    const fxRate = Object.values(fx.rates)[0] ?? null;
    const pppRatio = target.value / origin.value;
    return NextResponse.json({
      ok: true,
      origin: { iso3: from, ppp: origin.value, year: origin.date },
      target: { iso3: to, ppp: target.value, year: target.date },
      fx: { rate: fxRate, date: fx.date, source: 'Frankfurter / ECB reference rates' },
      buyingPowerRatio: pppRatio * cpiAdjustment,
      pppRatio,
      cpiAdjustment,
      fxEquivalentRatio: fxRate,
      inflation: { origin: originCpi?.value ?? null, target: targetCpi?.value ?? null, year: originCpi?.date ?? targetCpi?.date ?? null },
      sources: [
        { name: 'World Bank ICP PPP conversion factor', cadence: 'annual', updated: origin.date },
        { name: 'World Bank Consumer Price Index', cadence: 'annual', updated: originCpi?.date ?? targetCpi?.date },
        { name: 'Frankfurter / ECB reference exchange rate', cadence: 'daily', updated: fx.date },
      ],
    }, { headers: { 'Cache-Control': 's-maxage=86400, stale-while-revalidate=604800' } });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : 'Live market data unavailable' }, { status: 502 });
  }
}

