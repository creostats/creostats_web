export const proPlans = {
  monthly:{label:'Monthly',price:99,period:'month'},
  yearly:{label:'Yearly',price:999,period:'year'},
} as const;

export const proYearlyComparison = proPlans.monthly.price * 12;
export const proYearlySavings = ((1 - proPlans.yearly.price / proYearlyComparison) * 100).toFixed(1);

export const proFeatures = [
  {id:'store',name:'Five digital store listings', description:'List up to five products instead of one. Offer free resources, accept UPI, or link to an external checkout.'},
  {id:'artwork',name:'Custom product artwork', description:'Upload your own cover and icon for each listing.'},
  {id:'type',name:'Premium typography', description:'Choose premium fonts for your profile headings and body text.'},
  {id:'media',name:'Custom header media and banner', description:'Add an image or video to your profile header and a separate banner below your links.'},
  {id:'motion',name:'Profile animations', description:'Choose Gentle Rise, Icon Jiggle, Card Pop, or Soft Fade. All styles respect visitors’ reduced-motion preferences.'},
] as const;
