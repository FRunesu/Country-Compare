export type Bracket = { upTo: number | null; rate: number };
export type TaxProfile = { federalBrackets: Bracket[]; regionalBrackets: Bracket[]; socialRate: number; socialCap?: number; healthMonthly: number };
export type CostProfile = { fxToUsd: number; pppIndex: number; rentCenter1br: number; rentOuter1br: number; groceries: number; dining: number; transit: number; utilities: number };
export type Lifestyle = { rent: number; groceries: number; dining: number; transport: number; utilities: number };
export type Household = 'single' | 'couple' | 'family';
const taxFromBrackets = (income: number, brackets: Bracket[]) => { let previous = 0, total = 0; for (const b of brackets) { const top = b.upTo ?? income; const taxable = Math.max(0, Math.min(income, top) - previous); total += taxable * b.rate; previous = top; if (income <= top) break; } return total; };
export function calculateTaxes(grossAnnual: number, profile: TaxProfile, household: Household) {
  if (grossAnnual <= 0) return { federal: 0, regional: 0, social: 0, health: 0, total: 0 };
  const allowance = household === 'family' ? 18000 : household === 'couple' ? 12000 : 6000;
  const taxable = Math.max(0, grossAnnual - allowance);
  const federal = taxFromBrackets(taxable, profile.federalBrackets);
  const regional = taxFromBrackets(taxable, profile.regionalBrackets);
  const social = Math.min(grossAnnual * profile.socialRate, profile.socialCap ?? Infinity);
  const health = profile.healthMonthly * 12;
  return { federal, regional, social, health, total: federal + regional + social + health };
}

export function calculateComparison(grossAnnual: number, originTax: TaxProfile, originCosts: CostProfile, targetTax: TaxProfile, targetCosts: CostProfile, lifestyle: Lifestyle, household: Household) {
  const originTaxResult = calculateTaxes(grossAnnual, originTax, household);
  const originNet = Math.max(0, grossAnnual - originTaxResult.total);
  const originExpenses = lifestyle.rent + lifestyle.groceries + lifestyle.dining + lifestyle.transport + lifestyle.utilities;
  const originSavings = originNet / 12 - originExpenses;
  const pppRatio = targetCosts.pppIndex / originCosts.pppIndex;
  const targetExpenses = (targetCosts.rentCenter1br * lifestyle.rent / originCosts.rentCenter1br) + targetCosts.groceries * lifestyle.groceries / 100 + targetCosts.dining * lifestyle.dining / 100 + targetCosts.transit * lifestyle.transport / 100 + targetCosts.utilities * lifestyle.utilities / 100;
  // Zero income has no positive salary equivalent. This also avoids solving against
  // the cost difference and showing a non-zero salary when the input is zero.
  if (grossAnnual <= 0) {
    const zeroTaxes = calculateTaxes(0, targetTax, household);
    return { origin: { gross: 0, netMonthly: 0, expenses: originExpenses, savings: -originExpenses, taxes: originTaxResult }, target: { gross: 0, netMonthly: 0, expenses: targetExpenses, savings: -targetExpenses, taxes: zeroTaxes }, pppRatio };
  }
  const targetNetNeeded = Math.max(0, (originSavings + targetExpenses) * 12);
  let targetGross = targetNetNeeded;
  for (let i = 0; i < 12; i++) {
    const t = calculateTaxes(targetGross, targetTax, household);
    const next = Math.max(0, targetNetNeeded + t.total);
    if (Math.abs(next - targetGross) < 0.01) break;
    targetGross = next;
  }
  const targetTaxResult = calculateTaxes(targetGross, targetTax, household);
  const targetNet = Math.max(0, targetGross - targetTaxResult.total);
  return { origin: { gross: grossAnnual, netMonthly: originNet / 12, expenses: originExpenses, savings: originSavings, taxes: originTaxResult }, target: { gross: targetGross, netMonthly: targetNet / 12, expenses: targetExpenses, savings: targetNet / 12 - targetExpenses, taxes: targetTaxResult }, pppRatio };
}

