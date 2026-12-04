export const sponsorMinimumBudget = 500;
export const sponsorMaxInteger = 2_147_483_647;
const formatInr = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});

export function sponsorMoney(amount:number | bigint) {
  return formatInr.format(amount);
}

export function sponsorBudgetText(cash:number|null, description:string) {
  return cash === null ? description : sponsorMoney(cash)+' per creator';
}

export const connectPack = {connects:2,priceInr:10,maxPacks:100} as const;

// Leave room within the database brief limit for the deliverables summary.
export const sponsorBriefMaxLength = 1900;
