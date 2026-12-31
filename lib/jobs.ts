import { getLocation } from './data';

export type JobTier = { label: string; low: number; high: number };
export type JobMarket = {
  role: string;
  location: string;
  currency: string;
  tiers: JobTier[];
  demand: string;
  source: string;
  sourceUrl?: string;
  confidence: 'high' | 'medium' | 'low';
  updated: string;
};

const roles = [
  'Software Engineer', 'Product Manager', 'Data Analyst', 'Nurse',
  'Teacher', 'Accountant', 'Marketing Manager', 'Electrician'
];

const multipliers: Record<string, number> = {
  'software engineer': 1,
  'product manager': 1.08,
  'data analyst': .72,
  nurse: .58,
  teacher: .5,
  accountant: .68,
  'marketing manager': .8,
  electrician: .62,
};

function numbers(range: string) {
  const values = [...range.matchAll(/[\d,.]+\s*([km])?/gi)].map(match => {
    const number = Number(match[0].replace(/,/g, '').replace(/[km]/gi, '').trim());
    const suffix = match[1]?.toLowerCase();
    return number * (suffix === 'm' ? 1_000_000 : suffix === 'k' ? 1_000 : 1);
  });
  return { low: values[0] ?? 0, high: values[1] ?? values[0] ?? 0 };
}

export function supportedRoles() { return roles; }

export function getJobMarket(role: string, slug: string): JobMarket {
  const location = getLocation(slug);
  const normalized = role.trim().toLowerCase();
  const matchedRole = role.trim() || 'Software Engineer';
  const base = numbers(location.job.range);
  const factor = multipliers[normalized] ?? Object.entries(multipliers).find(([name]) => normalized.includes(name))?.[1] ?? 1;
  const low = Math.round(base.low * factor);
  const high = Math.round(base.high * factor);
  const spread = high - low;
  const midLow = Math.round(low + spread * .28);
  const midHigh = Math.round(low + spread * .7);

  return {
    role: matchedRole,
    location: `${location.city}, ${location.region}`,
    currency: location.currency,
    tiers: [
      { label: 'Entry', low: Math.round(low * .72), high: Math.round(midLow) },
      { label: 'Mid', low: midLow, high: midHigh },
      { label: 'Senior', low: Math.round(midHigh), high: Math.round(high * 1.12) },
    ],
    demand: location.job.demand,
    source: 'Planning estimate from seeded market profile',
    confidence: 'low',
    updated: 'Seed profile — replace with provider feed',
  };
}