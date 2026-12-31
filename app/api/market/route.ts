import { NextResponse } from 'next/server';

type WorldBankRow = { countryiso3code?: string; date?: string; value?: number | null };
const iso3: Record<string,string> = { US:'USA', CA:'CAN', GB:'GBR', DE:'DEU', PT:'PRT', AE:'ARE', AU:'AUS', ZA:'ZAF', ZW:'ZWE', SG:'SGP' };
const pppCurrency: Record<string,string> = { USA:'USD', CAN:'CAD', GBR:'GBP', DEU:'EUR', PRT:'EUR', ARE:'AED', AUS:'AUD', ZAF:'ZAR', ZWE:'ZWL', SGP:'SGD' };

async function fetchJson<T>(url: string, revalidate: number): Promise<T> {
  const response = await fetch(url, { next: { revalidate } });
  if (!response.ok) throw new Error(`Provider request failed: ${response.status}`);
  return response.json() as Promise<T>;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const from = (searchParams.get('from') || 'CAN').toUpperCase();
  const to = (searchParams.get('to') || 'ZWE').toUpperCase();
  const fromWorldBank = iso3[from] || from;
  const toWorldBank = iso3[to] || to;
  const fxFrom = (searchParams.get('fxFrom') || 'CAD').toUpperCase();
  const fxTo = (searchParams.get('fxTo') || 'USD').toUpperCase();
  try {
    const [fx, fromPpp, toPpp, fromCpi, toCpi] = await Promise.all([
      fetchJson<{ time_last_update_utc?: string; rates: Record<string, number> }>(`https://open.er-api.com/v6/latest/${fxFrom}`, 86400),
      fetchJson<[WorldBankRow[], WorldBankRow[]]>(`https://api.worldbank.org/v2/country/${fromWorldBank}/indicator/PA.NUS.PPP?format=json&per_page=10`, 31536000),
      fetchJson<[WorldBankRow[], WorldBankRow[]]>(`https://api.worldbank.org/v2/country/${toWorldBank}/indicator/PA.NUS.PPP?format=json&per_page=10`, 31536000),
      fetchJson<[WorldBankRow[], WorldBankRow[]]>(`https://api.worldbank.org/v2/country/${fromWorldBank}/indicator/FP.CPI.TOTL?format=json&per_page=10`, 31536000),
      fetchJson<[WorldBankRow[], WorldBankRow[]]>(`https://api.worldbank.org/v2/country/${toWorldBank}/indicator/FP.CPI.TOTL?format=json&per_page=10`, 31536000),
    ]);
    const origin = fromPpp[1]?.find(row => row.value != null);
    const target = toPpp[1]?.find(row => row.value != null);
    if (!origin?.value || !target?.value) throw new Error('PPP data unavailable for one of these countries');
    const originCpi = fromCpi[1]?.find(row => row.value != null);
    const targetCpi = toCpi[1]?.find(row => row.value != null);
    const cpiAdjustment = originCpi?.value && targetCpi?.value ? targetCpi.value / originCpi.value : 1;
    const pppRatio = target.value / origin.value;
    const fxRate = fx.rates[fxTo] ?? null;
    if (!fxRate) throw new Error(`FX rate unavailable for ${fxFrom}/${fxTo}`);
    const pppCurrencyCompatible = pppCurrency[fromWorldBank] === fxFrom && pppCurrency[toWorldBank] === fxTo;
    const buyingPowerRatio = pppCurrencyCompatible ? pppRatio : fxRate;
    return NextResponse.json({
      ok: true,
      origin: { iso3: from, ppp: origin.value, year: origin.date },
      target: { iso3: to, ppp: target.value, year: target.date },
      fx: { rate: fxRate, date: fx.time_last_update_utc ?? new Date().toISOString(), source: 'ExchangeRate-API open endpoint' },
      // PPP is already a price-level-adjusted conversion factor. Multiplying it
      // by CPI again double-counts inflation and can produce absurd results.
      buyingPowerRatio,
      buyingPowerMethod: pppCurrencyCompatible ? 'PPP comparison' : 'FX fallback — PPP currency mismatch',
      pppCurrencyCompatible,
      pppRatio,
      cpiAdjustment,
      fxEquivalentRatio: fxRate,
      inflation: { origin: originCpi?.value ?? null, target: targetCpi?.value ?? null, year: originCpi?.date ?? targetCpi?.date ?? null },
      sources: [
        { name: 'World Bank ICP PPP conversion factor', cadence: 'annual', updated: origin.date },
        { name: 'World Bank Consumer Price Index', cadence: 'annual', updated: originCpi?.date ?? targetCpi?.date },
        { name: 'ExchangeRate-API open exchange rate', cadence: 'daily', updated: fx.time_last_update_utc ?? new Date().toISOString() },
      ],
    }, { headers: { 'Cache-Control': 's-maxage=86400, stale-while-revalidate=604800' } });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : 'Live market data unavailable' }, { status: 502 });
  }
}

