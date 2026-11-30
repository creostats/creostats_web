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
export const campaignConnectTiers = [
  {min:500,max:4_999,cost:2},
  {min:5_000,max:9_999,cost:4},
  {min:10_000,max:24_999,cost:6},
  {min:25_000,max:49_999,cost:8},
  {min:50_000,max:100_000,cost:10},
  {min:100_001,max:null,cost:15},
] as const;
