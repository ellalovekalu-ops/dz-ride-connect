export const NIGERIA_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno",
  "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT (Abuja)", "Gombe",
  "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos",
  "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto",
  "Taraba", "Yobe", "Zamfara",
] as const;

export type NigeriaState = (typeof NIGERIA_STATES)[number];

export const FEATURED_STATES: NigeriaState[] = ["Lagos", "FCT (Abuja)", "Enugu", "Abia", "Akwa Ibom"];

export const POPULAR_PLACES: Partial<Record<NigeriaState, string[]>> = {
  Lagos: ["Ikeja City Mall", "Lekki Phase 1", "Yaba", "Victoria Island", "Surulere", "Ajah", "MMIA Airport"],
  "FCT (Abuja)": ["Wuse 2", "Garki", "Maitama", "Jabi Lake Mall", "Gwarinpa", "Nnamdi Azikiwe Airport"],
  Enugu: ["Independence Layout", "Ogui Road", "New Haven", "Polo Park Mall", "Trans-Ekulu", "UNEC"],
  Abia: ["Aba Ariaria Market", "Umuahia Main Market", "Ogbor Hill", "Abia Tower", "Osisioma"],
  "Akwa Ibom": ["Ibom Plaza", "Uyo Stadium", "Ewet Housing", "Ikot Ekpene Road", "Eket"],
  Rivers: ["GRA Phase 2", "Rumuokoro", "Trans Amadi", "Port Harcourt Mall", "D-Line"],
  Kano: ["Sabon Gari", "Kantin Kwari", "Nassarawa GRA", "Ado Bayero Mall"],
  Oyo: ["Bodija", "Dugbe", "Ring Road", "UI Gate", "Challenge"],
};

export function placesFor(state: NigeriaState): string[] {
  return POPULAR_PLACES[state] ?? [`${state} Central Market`, `${state} Motor Park`, `${state} Govt House`, `${state} Stadium`];
}
