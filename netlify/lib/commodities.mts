// Commodity series (IMF Primary Commodity Prices on FRED) and the HS codes they relate to.
export const SERIES: Record<string, { id: string; l: string; u: string; hs: string[] }> = {
  cocoa:     { id: "PCOCOUSDM",    l: "Cocoa",              u: "US$/tonne", hs: ["1801", "1802", "1803", "1804", "1805", "1806"] },
  coffee:    { id: "PCOFFOTMUSDM", l: "Coffee (arabica)",   u: "US¢/lb",    hs: ["0901"] },
  robusta:   { id: "PCOFFROBUSDM", l: "Coffee (robusta)",   u: "US¢/lb",    hs: [] },
  cotton:    { id: "PCOTTINDUSDM", l: "Cotton",             u: "US¢/lb",    hs: ["5201", "5203"] },
  sugar:     { id: "PSUGAISAUSDM", l: "Sugar",              u: "US¢/lb",    hs: ["1701"] },
  palmoil:   { id: "PPOILUSDM",    l: "Palm oil",           u: "US$/tonne", hs: ["1511"] },
  rubber:    { id: "PRUBBUSDM",    l: "Rubber",             u: "US¢/lb",    hs: ["4001"] },
  maize:     { id: "PMAIZMTUSDM",  l: "Maize",              u: "US$/tonne", hs: ["1005"] },
  wheat:     { id: "PWHEAMTUSDM",  l: "Wheat",              u: "US$/tonne", hs: ["1001"] },
  rice:      { id: "PRICENPQUSDM", l: "Rice",               u: "US$/tonne", hs: ["1006"] },
  soybeans:  { id: "PSOYBUSDM",    l: "Soybeans",           u: "US$/tonne", hs: ["1201"] },
  copper:    { id: "PCOPPUSDM",    l: "Copper",             u: "US$/tonne", hs: ["7402", "7403"] },
  aluminium: { id: "PALUMUSDM",    l: "Aluminium",          u: "US$/tonne", hs: ["7601"] },
  ironore:   { id: "PIORECRUSDM",  l: "Iron ore",           u: "US$/tonne", hs: ["2601"] },
  beef:      { id: "PBEEFUSDM",    l: "Beef",               u: "US¢/lb",    hs: ["0201", "0202"] },
  brent:     { id: "POILBREUSDM",  l: "Crude oil (Brent)",  u: "US$/bbl",   hs: ["2709", "2710"] },
};
