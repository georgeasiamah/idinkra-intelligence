/* iDINKRA regulatory & market-access rules.
   Rule-based screen of product-specific barriers and preferential access.
   Last reviewed: 17 Nov 2026. Indicative only — clients must confirm with official sources. */
(function(){
const set = s => new Set(s.split(' '));
const EU = set('AUT BEL BGR HRV CYP CZE DNK EST FIN FRA DEU GRC HUN IRL ITA LVA LTU LUX MLT NLD POL PRT ROU SVK SVN ESP SWE');
const EFTA = set('NOR ISL LIE CHE');
const STRICT_SPS = new Set([...EU, ...EFTA, ...set('GBR USA CAN JPN KOR AUS NZL')]);
const GCC_HALAL = set('SAU ARE QAT KWT BHR OMN IDN MYS BRN');
const AU = set('DZA AGO BEN BWA BFA BDI CPV CMR CAF TCD COM COG COD CIV DJI EGY GNQ SWZ ETH GAB GMB GHA GIN GNB KEN LSO LBR LBY MDG MWI MLI MRT MUS MAR MOZ NAM NER NGA RWA STP SEN SYC SLE SOM ZAF SSD SDN TZA TGO TUN UGA ZMB ZWE');
const ECOWAS = set('NGA GHA CIV SEN BEN TGO CPV GMB GIN GNB LBR SLE');
const SSA_EXCL = set('DZA EGY LBY MAR TUN');
const EU_EPA = set('GHA CIV CMR KEN BWA SWZ LSO MOZ NAM MDG MUS SYC ZWE COM ATG BHS BRB BLZ DMA DOM GRD GUY JAM KNA LCA VCT SUR TTO FJI PNG WSM SLB');
const UK_EPA = set('GHA CIV CMR KEN BWA SWZ LSO MOZ NAM ZAF MDG MUS SYC ZWE ATG BHS BRB BLZ DMA DOM GRD GUY JAM KNA LCA VCT SUR TTO FJI PNG WSM SLB');
const LDC = set('BEN BFA BDI CAF TCD COM COD DJI ERI ETH GMB GIN GNB LSO LBR MDG MWI MLI MRT MOZ NER RWA SEN SLE SOM SSD SDN TZA TGO UGA ZMB AFG BGD KHM LAO MMR NPL TLS YEM KIR SLB TUV HTI');
const SANCTION_HIGH = set('RUS BLR IRN PRK');
const SANCTION_MED = {CUB:'US embargo: transactions through US banks or in US dollars are heavily restricted.', VEN:'US sanctions on the government and oil sector; banks apply enhanced checks.', MMR:'Targeted EU, UK and US sanctions; high compliance and payment risk.'};

const CATS = [
  {id:'eudr', l:'Deforestation-risk commodity', re:/cocoa|chocolate|coffee|palm|\bsoy|rubber|cattle|beef|leather|timber|\bwood|furniture|charcoal|plywood/i},
  {id:'agri', l:'Food & agricultural product', re:/food|fruit|vegetable|\bnut|cashew|cocoa|coffee|\btea\b|spice|pepper|ginger|grain|rice|maize|corn|cassava|gari|yam|fish|seafood|shrimp|prawn|meat|beef|poultry|chicken|honey|juice|sauce|flour|\boil\b|shea|sesame|groundnut|peanut|plantain|mango|pineapple|avocado|banana|beans|cowpea|sugar|snack|beverage|drink|chocolate|moringa|hibiscus|soy/i},
  {id:'meat', l:'Animal product', re:/meat|beef|poultry|chicken|goat|lamb|mutton|pork|gelatin|egg|dairy|milk|cheese|fish|seafood|shrimp|honey/i},
  {id:'cosm', l:'Cosmetic / personal care', re:/cosmetic|skin ?care|soap|lotion|shea butter|hair|beauty|perfume|cream|balm|black soap/i},
  {id:'text', l:'Textiles & apparel', re:/textile|apparel|clothing|garment|fabric|kente|batik|fashion|shoe|footwear|bag/i},
  {id:'digi', l:'Digital / data service', re:/software|\bapp\b|fintech|platform|saas|digital|\bdata\b|edtech|\bai\b|artificial intelligence|online|e-?commerce|analytics/i},
  {id:'fin', l:'Financial service', re:/fintech|payment|bank|lending|loan|insurance|crypto|remittance|wallet/i},
  {id:'ai', l:'AI system', re:/\bai\b|artificial intelligence|machine learning/i},
  {id:'cbam', l:'CBAM good (carbon border tax)', re:/\bsteel\b|\biron\b|pig iron|ferro-?alloy|alumin(i)?um|\bcement\b|clinker|fertili[sz]er|\burea\b|ammonia|ammonium nitrate|nitric acid|\bhydrogen\b/i},
  {id:'mine', l:'Minerals & metals', re:/gold|\btin\b|tantalum|tungsten|coltan|diamond|mineral|\bore\b|lithium|bauxite|manganese/i},
  {id:'pharm', l:'Health product', re:/pharma|medicine|drug|herbal|supplement|medical|device|vaccine|nutraceutical/i},
  {id:'serv', l:'Service', re:/consult|service|training|education|tutoring|logistics|tourism|software|saas|app\b/i}
];
/* CBAM scope by HS code (EU Annex I; scrap 7204/7602 excluded). Returns sector or null. */
const CBAM_HS = [
  ['steel', /^(260112|7201|7202|7203|7205|720[6-9]|721\d|722\d|730[1-9]|731[01]|7318|7326)/],
  ['aluminium', /^(7601|760[3-9]|761[0-4]|7616)/],
  ['cement', /^(250700|2523)/],
  ['fertiliser', /^(2808|2814|283421|3102|3105)/],
  ['hydrogen', /^280410/],
  ['electricity', /^2716/]
];
function cbamSector(hs, product){
  if(hs){ if(/^310560/.test(hs)) return null; for(const [k,re] of CBAM_HS) if(re.test(hs)) return k; return null; }
  const p=product||'';
  if(/alumin(i)?um/i.test(p)) return 'aluminium';
  if(/\bcement\b|clinker/i.test(p)) return 'cement';
  if(/fertili[sz]er|\burea\b|ammonia|ammonium nitrate|nitric acid/i.test(p)) return 'fertiliser';
  if(/\bhydrogen\b/i.test(p)) return 'hydrogen';
  if(/\bsteel\b|\biron\b|ferro-?alloy/i.test(p)) return 'steel';
  return null;
}
const CBAM_EU_EXEMPT = new Set(['NOR','ISL','LIE','CHE']);
const CBAM_UK_EXEMPT_FROM_2027 = (iso)=> EU.has(iso)||CBAM_EU_EXEMPT.has(iso);
function detect(product){ return CATS.filter(c=>c.re.test(product||'')).map(c=>c.id); }

/* Barriers for a target market (iso3) given product categories and exporter (iso3).
   Returns {flags:[{lvl,t,d,p}], access:[{t,d,b}], penalty, bonus} */
function assess(target, exporter, cats, exporterIncome){
  const f=[], a=[], has=id=>cats.includes(id), goods = !cats.length || cats.some(c=>!['digi','fin','serv','ai'].includes(c));
  const isEU=EU.has(target), strict=STRICT_SPS.has(target);
  if(target===exporter) return {flags:f,access:a,penalty:0,bonus:0};

  // sanctions — apply to all products
  if(SANCTION_HIGH.has(target)) f.push({lvl:'high',t:'Sanctions',d:'Extensive UN/EU/UK/US sanctions: payments, shipping and insurance are severely restricted. Specialist legal advice needed.',p:30});
  if(SANCTION_MED[target]) f.push({lvl:'med',t:'Sanctions',d:SANCTION_MED[target],p:8});

  // product-specific
  if(has('eudr')){
    if(isEU) f.push({lvl:'high',t:'EU Deforestation Regulation (EUDR)',d:'Applies from 30 Dec 2026 (large/medium operators) and 30 Jun 2027 (micro/small). EU buyers need a due-diligence statement with plot geolocation showing deforestation-free, legal production.',p:10});
    if(target==='GBR') f.push({lvl:'info',t:'UK forest-risk commodity rules',d:'UK due-diligence rules for forest-risk commodities are planned under the Environment Act 2021; check whether they are in force.',p:0});
  }
  if(has('agri')){
    if(target==='CHN') f.push({lvl:'med',t:'China food import registration',d:'Overseas food producers must register with China Customs (GACC, Decree 248) and products need an agreed health/phytosanitary protocol.',p:6});
    else if(strict) f.push({lvl:'med',t:'Strict food safety & plant health (SPS) rules',d:'Tight pesticide-residue limits (MRLs), contaminant checks such as aflatoxin, traceability and phytosanitary certificates; some origins face increased border checks.',p:6});
    else f.push({lvl:'info',t:'SPS certificates',d:'Phytosanitary or health certificates and, for some goods, import permits are required.',p:1});
  }
  if(has('meat')){
    if(strict) f.push({lvl:'high',t:'Approved-country listing for animal products',d:'Exporting country and establishment must be approved for each animal product (residue-monitoring plan, veterinary certification). Many origins are not yet listed.',p:14});
    if(GCC_HALAL.has(target)) f.push({lvl:'med',t:'Halal certification',d:'Halal certification from a body recognised by the importing country is required for meat and many food products.',p:4});
  }
  if(has('cosm')){
    if(isEU||EFTA.has(target)) f.push({lvl:'med',t:'EU Cosmetics Regulation',d:'Needs an EU-based Responsible Person, product safety assessment, labelling in local language and CPNP notification before sale.',p:5});
    if(target==='GBR') f.push({lvl:'med',t:'UK cosmetics rules',d:'UK Responsible Person, safety report and SCPN notification before sale.',p:5});
    if(target==='USA') f.push({lvl:'info',t:'US MoCRA',d:'Cosmetics facility registration and product listing with the FDA; adverse-event reporting.',p:3});
    if(target==='CHN') f.push({lvl:'med',t:'China NMPA cosmetics registration',d:'Imported cosmetics need NMPA registration or filing and a domestic responsible agent.',p:6});
  }
  if(has('text') && (isEU||target==='GBR')) f.push({lvl:'info',t:'Textile labelling & product rules',d:'Fibre-content labelling, chemical limits (REACH) and incoming EU ecodesign/digital product passport rules.',p:2});
  if(has('digi')||has('ai')){
    if(isEU||EFTA.has(target)) f.push({lvl:'med',t:'GDPR'+(has('ai')?' & EU AI Act':''),d:'Lawful basis for personal data, an EU representative if you have no EU office, and restrictions on data transfers.'+(has('ai')?' EU AI Act obligations are phasing in, stricter for high-risk uses such as education and credit scoring.':''),p:4});
    if(target==='GBR') f.push({lvl:'info',t:'UK GDPR',d:'UK data-protection compliance and ICO registration.',p:2});
    if(target==='CHN') f.push({lvl:'high',t:'China data & licensing rules',d:'PIPL personal-data rules, security assessments for cross-border data, ICP licensing and foreign-ownership limits in some digital services.',p:10});
    if(target==='VNM'||target==='IDN') f.push({lvl:'med',t:'Data localisation',d:'Some digital services must store certain data locally or register a local entity.',p:4});
    if(target==='IND') f.push({lvl:'info',t:'India DPDP Act',d:'Digital Personal Data Protection Act obligations on consent and processing.',p:2});
  }
  if(has('fin')) f.push({lvl:'med',t:'Financial licensing',d:'Payments, lending or insurance require a licence or registration with the local financial regulator.',p:5});
  if(has('mine')){
    if(isEU) f.push({lvl:'high',t:'EU Conflict Minerals Regulation',d:'EU importers of tin, tantalum, tungsten and gold must carry out OECD-aligned supply-chain due diligence.',p:6});
    if(target==='USA') f.push({lvl:'info',t:'US conflict-minerals disclosure',d:'US-listed buyers report on 3TG sourcing (Dodd-Frank s.1502).',p:2});
  }
  if(has('pharm')) f.push({lvl:strict?'high':'med',t:'Product registration',d:'Marketing authorisation or notification with the national health-products regulator before sale.',p:strict?8:5});

  // carbon border adjustment (CBAM)
  if(has('cbam')){
    if(isEU && !EU.has(exporter) && !CBAM_EU_EXEMPT.has(exporter)) f.push({lvl:'med',t:'EU CBAM (carbon border tax)',d:'Definitive since 1 Jan 2026: EU importers of steel, aluminium, cement, fertilisers, hydrogen and electricity must be authorised declarants and buy certificates for embedded emissions (first surrender for 2026 imports by 30 Sep 2027). The cost is phased in as EU free allocation falls to zero by 2034. Verified emissions data lower the bill versus default values. See the CBAM estimator below.',p:8,cbam:'EU'});
    if(target==='GBR' && !CBAM_UK_EXEMPT_FROM_2027(exporter)) f.push({lvl:'med',t:'UK CBAM from 1 Jan 2027',d:'UK carbon border tax on aluminium, cement, fertiliser, hydrogen, and iron and steel imports, charged per tonne of embodied emissions at a quarterly sector rate based on the UK ETS price net of free allowances. Applies to importers bringing in £50,000 or more a year. Goods from the EU, EEA and Switzerland are exempt.',p:4,cbam:'UK'});
  }

  // current US tariff regime (goods)
  if(target==='USA' && goods){
    f.push({lvl:'med',t:'Extra US tariffs',d:'Since 24 Jul 2026 the US applies Section 301 duties of 10–12.5% on imports from 60 economies, on top of normal tariffs. Our tariff figures (2022) do not include this; check if your country is covered.',p:5});
  }

  // preferential access
  if(goods){
    if(ECOWAS.has(exporter)&&ECOWAS.has(target)) a.push({t:'ECOWAS free trade',d:'Duty-free for goods meeting ECOWAS origin rules (ETLS registration needed).',b:8});
    else if(AU.has(exporter)&&AU.has(target)) a.push({t:'AfCFTA',d:'Preferential tariffs for originating goods where both countries apply their AfCFTA schedules; check rules of origin.',b:5});
    if(isEU){
      if(EU.has(exporter)) a.push({t:'EU single market',d:'No tariffs or customs checks.',b:10});
      else if(EU_EPA.has(exporter)) a.push({t:'EU Economic Partnership Agreement',d:'Duty-free, quota-free access for originating goods.',b:8});
      else if(LDC.has(exporter)) a.push({t:'EU Everything But Arms',d:'Duty-free, quota-free access for all goods except arms.',b:8});
      else if(exporter==='GBR') a.push({t:'UK–EU Trade & Cooperation Agreement',d:'Zero tariffs for originating goods; customs and SPS checks apply.',b:4});
      else if(exporter==='ZAF') a.push({t:'EU–SADC EPA',d:'Preferential, largely duty-free access for originating goods.',b:5});
      else if(exporterIncome==='low_income'||exporterIncome==='lower_middle_income') a.push({t:'EU GSP',d:'Reduced tariffs on many goods.',b:3});
    }
    if(target==='GBR'){
      if(UK_EPA.has(exporter)) a.push({t:'UK trade agreement',d:'Duty-free, quota-free access for originating goods'+(exporter==='GHA'?' (UK–Ghana Trade Partnership Agreement).':'.'),b:8});
      else if(LDC.has(exporter)) a.push({t:'UK DCTS Comprehensive Preferences',d:'Duty-free access on almost all goods.',b:8});
      else if(EU.has(exporter)) a.push({t:'UK–EU Trade & Cooperation Agreement',d:'Zero tariffs for originating goods; customs and SPS checks apply.',b:4});
      else if(exporterIncome==='low_income'||exporterIncome==='lower_middle_income') a.push({t:'UK DCTS preferences',d:'Reduced or zero tariffs on many goods.',b:4});
    }
    if(target==='USA' && AU.has(exporter) && !SSA_EXCL.has(exporter)) a.push({t:'AGOA (if eligible)',d:'Duty-free on ~1,800 products for eligible sub-Saharan countries, authorised to at least 31 Dec 2026. Does not exempt the extra US tariffs.',b:3});
  }
  const penalty=d3.sum(f,x=>x.p), bonus=d3.sum(a,x=>x.b);
  return {flags:f, access:a, penalty, bonus};
}
window.IDK_RULES = {detect, assess, CATS, cbamSector, reviewed:'12 Dec 2026'};
})();
