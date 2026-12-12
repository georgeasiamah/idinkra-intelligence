/* iDINKRA knowledge base: product profiles, standards checklists and buyer leads.
   Reviewed 12 Dec 2026. Indicative only: exporters must confirm requirements with official sources
   and their buyers before shipping. */
(function(){
const REVIEWED = '12 Dec 2026';
const set = s => new Set(s.split(' '));
const EU = set('AUT BEL BGR HRV CYP CZE DNK EST FIN FRA DEU GRC HUN IRL ITA LVA LTU LUX MLT NLD POL PRT ROU SVK SVN ESP SWE');
const EFTA = set('NOR ISL LIE CHE');
const GCC = set('SAU ARE QAT KWT BHR OMN');
const ECOWAS = set('NGA GHA CIV SEN BEN TGO CPV GMB GIN GNB LBR SLE');
const AU = set('DZA AGO BEN BWA BFA BDI CPV CMR CAF TCD COM COG COD CIV DJI EGY GNQ SWZ ETH GAB GMB GHA GIN GNB KEN LSO LBR LBY MDG MWI MLI MRT MUS MAR MOZ NAM NER NGA RWA STP SEN SYC SLE SOM ZAF SSD SDN TZA TGO TUN UGA ZMB ZWE');

function group(iso){
  if(EU.has(iso)) return 'EU';
  if(EFTA.has(iso)) return 'EFTA';
  if(iso==='GBR') return 'UK';
  if(iso==='USA') return 'US';
  if(iso==='CHN') return 'CN';
  if(GCC.has(iso)) return 'GCC';
  if(ECOWAS.has(iso)) return 'ECOWAS';
  if(AU.has(iso)) return 'AFCFTA';
  return 'OTHER';
}
const GROUP_LABEL = {EU:'European Union', EFTA:'EFTA (Switzerland, Norway, Iceland, Liechtenstein)', UK:'United Kingdom', US:'United States', CN:'China', GCC:'Gulf states', ECOWAS:'ECOWAS', AFCFTA:'African Continental Free Trade Area', OTHER:'Other markets'};

/* Product families. HS codes are HS 2022 headings/subheadings. */
const FAMILIES = {
  cocoa:  {l:'Cocoa & cocoa products', hs:/^(18)/, re:/cocoa|chocolate/i},
  nuts:   {l:'Nuts & kernels', hs:/^(0801|0802|1202)/, re:/cashew|\bnut|groundnut|peanut/i},
  shea:   {l:'Shea', hs:/^(120799|151590)/, re:/shea/i},
  fresh:  {l:'Fresh fruit & vegetables', hs:/^(07|08)/, re:/pineapple|mango|banana|papaya|avocado|citrus|orange|fresh|vegetable|yam|chilli|pepper/i},
  flour:  {l:'Flours, starches & processed staples', hs:/^(1106|1108|1903|0714)/, re:/cassava|gari|flour|starch|tapioca|yam/i},
  spice:  {l:'Spices & herbs', hs:/^(09|1211)/, re:/ginger|spice|pepper|turmeric|moringa|hibiscus|herb/i},
  fish:   {l:'Fish & seafood', hs:/^(03|1604|1605)/, re:/fish|tuna|shrimp|prawn|seafood/i},
  food:   {l:'Processed food & drink', hs:/^(16|17|19|20|21|22)/, re:/juice|sauce|snack|biscuit|beverage|drink|honey|jam|food/i},
  cosm:   {l:'Cosmetics & personal care', hs:/^(33|3401)/, re:/cosmetic|soap|lotion|skin|hair|beauty|black soap|cream/i},
  metal:  {l:'Metals', hs:/^(72|73|76)/, re:/alumin(i)?um|\bsteel\b/i},
  text:   {l:'Textiles & apparel', hs:/^(5[0-9]|6[0-3]|64)/, re:/textile|apparel|garment|fabric|kente|clothing|shoe/i}
};
function families(product, hs){
  const out=[];
  for(const k in FAMILIES){ const f=FAMILIES[k]; if((hs&&f.hs.test(hs))||f.re.test(product||'')) out.push(k); }
  if(window.IDK_RULES&&window.IDK_RULES.cbamSector&&window.IDK_RULES.cbamSector(hs, hs?'':product)) out.push('cbam');
  if(out.includes('shea')&&!/butter|cosmetic|soap|lotion|cream/i.test(product||'')&&hs!=='151590') { /* shea nuts: food/feed oilseed */ }
  if(out.some(k=>['cocoa','nuts','shea','fresh','flour','spice','fish','food'].includes(k))&&!out.includes('food')) out.push('foodgen');
  return out;
}

/* Checklist items: {t, d, who, law} — who: 'exporter' | 'importer' | 'buyer' (private standard) */
const I = (t,d,who,law,link) => ({t,d,who:who||'exporter',law:law||'',link:link||''});

const ORIGIN_GH = {
  all:[
    I('Register as an exporter with GEPA','Register with the Ghana Export Promotion Authority to export and to access GEPA market support and trade fairs.','exporter','GEPA','https://www.gepaghana.org/'),
    I('Customs export declaration','Lodge the export declaration through the Ghana single window (ICUMS) with the commercial invoice, packing list and certificates.','exporter','Ghana Revenue Authority, Customs')
  ],
  foodgen:[
    I('Food safety and export certification','Obtain the Food and Drugs Authority (FDA Ghana) export certificate or health certificate where the buyer or destination requires it, and Ghana Standards Authority testing where specified.','exporter','FDA Ghana / GSA'),
    I('Phytosanitary certificate','For plant products, book inspection with the Plant Protection and Regulatory Services Directorate (PPRSD) of MoFA for a phytosanitary certificate.','exporter','PPRSD (MoFA)')
  ],
  cocoa:[I('COCOBOD rules for cocoa','Raw cocoa beans are marketed through Ghana Cocoa Board (COCOBOD) channels; processors and exporters of cocoa products need the relevant COCOBOD licence and quality certification.','exporter','Ghana Cocoa Board')],
  nuts:[I('Tree Crops Development Authority (TCDA) registration','Cashew exporters, processors and buyers must register with the TCDA and obtain an export permit for each consignment.','exporter','Tree Crops Development Authority Act 2019 (Act 1010)')],
  shea:[I('Tree Crops Development Authority (TCDA) registration','Shea is a TCDA-regulated tree crop: register and obtain the export permit.','exporter','Tree Crops Development Authority Act 2019 (Act 1010)')],
  cbamPlant:[I('Measure your plant\'s emissions','Set up a monitoring plan for direct (and, for cement and fertilisers, indirect) emissions per tonne of product, following the EU CBAM methodology. Without it, buyers must use EU default values with mark-ups, which usually cost more.','exporter','EU CBAM implementing rules on calculation methodology'),
    I('Have emissions verified','From the definitive period, actual emissions must be verified by an accredited verifier before an EU importer can use them.','exporter','Regulation (EU) 2023/956 as amended'),
    I('Record any carbon price paid','Document any carbon tax or ETS price paid in the country of production: it can be deducted from the CBAM bill.','exporter','Regulation (EU) 2023/956, Art. 9')],
  fresh:[I('Exporter and packhouse registration','Fresh-produce exporters and packhouses register with PPRSD; EU-bound horticulture is subject to Ghana\'s export inspection regime for plant health.','exporter','PPRSD (MoFA)')]
};

const MARKET = {
  EU:{
    foodgen:[
      I('EU food law and traceability','The EU importer is responsible for safety, but must be able to trace one step back to you: keep batch-level records from farm or supplier to shipment.','importer','Regulation (EC) 178/2002'),
      I('Pesticide residue limits (MRLs)','Every lot must meet EU maximum residue levels; residues of pesticides not approved in the EU default to 0.01 mg/kg. Test before shipping.','exporter','Regulation (EC) 396/2005','https://food.ec.europa.eu/plants/pesticides/eu-pesticides-database_en'),
      I('Contaminant limits','Meet EU limits for contaminants such as aflatoxins (nuts, spices, groundnuts), cadmium (cocoa products), PAHs and heavy metals.','exporter','Regulation (EU) 2023/915'),
      I('Border controls and increased checks','Check whether your product and origin are on the list for increased official controls or special conditions, which require pre-shipment testing certificates.','importer','Regulations (EU) 2017/625 and 2019/1793'),
      I('Labelling in the language of sale','Name, ingredients, allergens, net quantity, best-before date, operator and origin where required.','importer','Regulation (EU) 1169/2011'),
      I('Organic claims need EU-recognised certification','Organic products need certification by a control body recognised for your country and a certificate of inspection in TRACES.','exporter','Regulation (EU) 2018/848'),
      I('Buyer food-safety certification','Most EU retailers and processors expect GFSI-benchmarked certification (BRCGS, IFS or FSSC 22000) for processors.','buyer','Private standard')
    ],
    fresh:[
      I('Phytosanitary certificate and plant-health checks','Most fresh fruit and vegetables need a phytosanitary certificate; consignments are notified in TRACES and checked at the border control post.','exporter','Regulation (EU) 2016/2031'),
      I('Marketing standards','Fresh produce must meet EU marketing standards (quality class, size, labelling).','exporter','Regulation (EU) 2023/2429'),
      I('GLOBALG.A.P. farm certification','Expected by almost all EU supermarket buyers of fresh produce.','buyer','Private standard')
    ],
    cocoa:[
      I('EU Deforestation Regulation (EUDR)','EU operators must file a due-diligence statement proving cocoa is deforestation-free and legally produced, with geolocation of every production plot. Applies from 30 Dec 2026 for large and medium operators and 30 Jun 2027 for micro and small. Supply plot coordinates and legality evidence to your buyer.','importer','Regulation (EU) 2023/1115'),
      I('Cadmium limits','EU sets maximum cadmium levels for chocolate and cocoa powder sold to consumers.','exporter','Regulation (EU) 2023/915'),
      I('Sustainability certification','Many buyers require Rainforest Alliance, Fairtrade or company programme verification.','buyer','Private standard')
    ],
    nuts:[I('Aflatoxin limits and sampling','Nuts face strict aflatoxin limits with official sampling; rejections are published in RASFF. Control drying and storage moisture.','exporter','Regulation (EU) 2023/915')],
    shea:[I('Food-grade or cosmetic-grade specification','Specify grade: food-grade shea butter follows EU food law; cosmetic-grade follows the EU Cosmetics Regulation.','exporter','')],
    cosm:[
      I('EU Responsible Person and safety report','Cosmetics need an EU-based Responsible Person, a Cosmetic Product Safety Report and a Product Information File.','importer','Regulation (EC) 1223/2009'),
      I('CPNP notification','Notify each product on the Cosmetic Products Notification Portal before sale; label in the local language with INCI ingredients.','importer','Regulation (EC) 1223/2009')
    ],
    cbam:[
      I('Authorised CBAM declarant','The EU importer must hold authorised CBAM declarant status to import CBAM goods, unless it imports less than 50 tonnes a year of cement, iron and steel, fertilisers and aluminium combined (hydrogen and electricity have no threshold).','importer','Regulation (EU) 2023/956 as amended by Regulation (EU) 2025/2083'),
      I('Embedded emissions data per shipment','Supply the importer with emissions per tonne for each installation and production route, ideally verified actual values; otherwise EU default values apply.','exporter','Regulation (EU) 2023/956'),
      I('Certificates and annual declaration','Certificates for 2026 imports are bought from February 2027 and surrendered with the annual declaration by 30 September 2027; from 2027 importers hold certificates for at least 50% of embedded emissions each quarter.','importer','Regulation (EU) 2023/956 as amended'),
      I('Price the CBAM cost into contracts','Agree who bears the CBAM cost (Incoterms and price clauses) and share emissions data that lowers it. The payable share rises each year as EU free allocation is phased out to 2034.','buyer','Commercial practice')
    ],
    text:[I('Textile labelling and chemicals','Fibre-composition labelling and REACH chemical restrictions (e.g. azo dyes).','importer','Regulation (EU) 1007/2011; REACH')]
  },
  UK:{
    foodgen:[
      I('GB pesticide residue limits','Great Britain sets its own MRLs, which can differ from EU limits.','exporter','Assimilated Regulation 396/2005 (GB)','https://secure.pesticides.gov.uk/MRLs/'),
      I('Contaminant limits (GB)','GB contaminant limits (aflatoxins, cadmium, heavy metals) still follow the assimilated version of Regulation 1881/2006.','exporter','Assimilated Regulation 1881/2006 (GB)'),
      I('Import pre-notification in IPAFFS','High-risk food, feed and plant products must be pre-notified by the importer in IPAFFS under the Border Target Operating Model.','importer','UK Border Target Operating Model'),
      I('UK labelling','Labels must show a UK or EU address for the food business operator and meet UK food information rules.','importer','Food Information Regulations 2014'),
      I('Duty-free access','Ghanaian goods meeting the rules of origin enter duty-free under the UK–Ghana Trade Partnership Agreement: include an origin statement.','exporter','UK–Ghana TPA'),
      I('Buyer food-safety certification','UK retailers expect BRCGS or another GFSI-benchmarked standard.','buyer','Private standard')
    ],
    fresh:[I('Phytosanitary certificate','Most fresh produce needs a phytosanitary certificate and is risk-categorised for checks.','exporter','UK plant health rules')],
    cbam:[
      I('UK CBAM registration and returns','From 1 January 2027, UK importers bringing in £50,000 or more a year of in-scope aluminium, cement, fertiliser, hydrogen, and iron and steel goods register with HMRC and pay CBAM quarterly on embodied emissions at the published sector rate.','importer','UK CBAM legislation'),
      I('Embodied emissions evidence','Provide verified actual emissions to cut the UK CBAM bill versus default values; overseas carbon prices paid can be relieved.','exporter','UK CBAM legislation')
    ],
    cosm:[I('UK Responsible Person and SCPN','Cosmetics need a UK Responsible Person, a safety report and notification on the Submit Cosmetic Product Notification service.','importer','UK Cosmetics Regulation (Schedule 34)')]
  },
  US:{
    foodgen:[
      I('FDA food facility registration','Every facility that makes, packs or holds food for the US must register with the FDA and renew every two years.','exporter','FD&C Act; Bioterrorism Act'),
      I('Prior Notice','Every food shipment needs FDA Prior Notice before arrival.','importer','21 CFR 1 Subpart I'),
      I('Foreign Supplier Verification (FSVP)','The US importer must verify that you meet US safety standards: expect requests for hazard analysis, test results and audits.','importer','FSMA, 21 CFR 1 Subpart L'),
      I('US labelling','Nutrition Facts panel, allergen declaration and English labelling.','importer','21 CFR 101'),
      I('Tariffs','Check AGOA eligibility and whether the extra Section 301 duties in force since 24 Jul 2026 apply to your origin.','importer','')
    ],
    fresh:[I('USDA APHIS admissibility','Fresh fruit and vegetables enter only if listed as admissible for your country (check the FAVIR database) and may need a permit and treatment.','importer','7 CFR 319','https://epermits.aphis.usda.gov/manual')],
    cosm:[I('MoCRA registration and listing','Cosmetics facilities must register and products must be listed with the FDA; safety substantiation and adverse-event reporting apply.','exporter','Modernization of Cosmetics Regulation Act 2022')]
  },
  CN:{
    foodgen:[
      I('GACC registration of overseas producers','Foreign food manufacturers must be registered with China Customs (GACC) before export.','exporter','GACC registration rules (Decree 248 as amended)'),
      I('Market-access protocol','Plant and animal products can only enter where China and the exporting country have agreed a protocol: check the GACC list for your product.','exporter',''),
      I('Chinese labelling','Chinese-language labels meeting GB 7718 and nutrition labelling rules.','importer','GB 7718')
    ],
    cosm:[I('NMPA registration or filing','Imported cosmetics need NMPA registration or filing via a domestic responsible agent.','importer','Cosmetics Supervision and Administration Regulation')]
  },
  GCC:{
    foodgen:[
      I('Product registration and labelling','Most Gulf states require food product registration with the importing emirate or authority and Arabic labelling under GSO standards.','importer','GSO 9 and national rules'),
      I('Halal requirements','Meat and many processed foods need halal certification from a body recognised in the importing country.','exporter','GSO 2055')
    ]
  },
  ECOWAS:{
    foodgen:[
      I('ETLS origin for duty-free trade','Register the product under the ECOWAS Trade Liberalisation Scheme and ship with an ECOWAS certificate of origin.','exporter','ECOWAS Trade Liberalisation Scheme'),
      I('Destination product registration','Packaged foods usually need registration with the destination regulator (e.g. NAFDAC in Nigeria) before sale.','importer','')
    ]
  },
  AFCFTA:{
    foodgen:[
      I('AfCFTA certificate of origin','Claim AfCFTA preferential tariffs with an AfCFTA certificate of origin where both countries apply their schedules.','exporter','AfCFTA Rules of Origin'),
      I('SPS certificates','Phytosanitary or health certificates as required by the importing country.','exporter','')
    ]
  },
  EFTA:{
    foodgen:[I('Swiss and Norwegian food law','Rules are closely aligned with the EU but registrations and labelling are national; Switzerland requires its own labelling languages.','importer','')]
  },
  OTHER:{
    foodgen:[I('Destination SPS and registration rules','Check import permits, phytosanitary or health certificates and product registration with the destination authority.','importer','')]
  }
};

function checklist(target, exporter, product, hs){
  const fams = families(product, hs), g = group(target), out = [];
  const add = (sect, arr) => arr && arr.forEach(x=>out.push({...x, sect}));
  if(exporter==='GHA'){
    add('Ghana (export side)', ORIGIN_GH.all);
    fams.forEach(f=>add('Ghana (export side)', ORIGIN_GH[f]));
  }
  if(fams.includes('cbam')&&(g==='EU'||g==='UK')) add('Your production plant (CBAM)', ORIGIN_GH.cbamPlant);
  const m = MARKET[g]||{};
  fams.forEach(f=>add(GROUP_LABEL[g], m[f]));
  // de-duplicate by title
  const seen=new Set(); return {group:g, groupLabel:GROUP_LABEL[g], families:fams, items:out.filter(x=>{ const k=x.sect+x.t; if(seen.has(k)) return false; seen.add(k); return true; })};
}

/* Buyer leads: import-promotion programmes, directories and trade fairs. Dates move: always check the organiser site. */
const L = (t,d,url,tags) => ({t,d,url,tags:tags||[]});
const PROGRAMMES = [
  L('CBI (Netherlands)','Export coaching, market studies and buyer introductions for SMEs from developing countries selling to Europe. Signed an MoU with GEPA in July 2026.','https://www.cbi.eu/',['EU','UK','EFTA']),
  L('Import Promotion Desk (Germany)','Matches exporters from partner countries with German and EU importers, including in cocoa, cashew and natural ingredients.','https://www.importpromotiondesk.de/en/',['EU']),
  L('SIPPO (Switzerland)','Swiss Import Promotion Programme: trade-fair support and buyer links for selected countries and sectors.','https://www.sippo.ch/',['EFTA','EU']),
  L('Open Trade Gate Sweden','Free information service on Swedish and EU import rules for exporters from developing countries.','https://www.kommerskollegium.se/en/open-trade-gate-sweden/',['EU']),
  L('EU Access2Markets','Official EU tool for tariffs, rules of origin and product requirements by HS code.','https://trade.ec.europa.eu/access-to-markets/en/home',['EU']),
  L('UK Trade Tariff and Check how to import','Official UK tariffs, preferences and import requirements by commodity code.','https://www.trade-tariff.service.gov.uk/',['UK']),
  L('ITC SheTrades Ghana Hub','GEPA and ITC hub for women-led exporters: training, market linkages and buyer events.','https://www.shetrades.com/',['ALL']),
  L('AfCFTA Secretariat and Ghana National AfCFTA Coordination Office','Guided Trade Initiative, rules of origin and certificates for intra-African trade.','https://au-afcfta.org/',['AFCFTA','ECOWAS']),
  L('Afreximbank','Trade finance and the Intra-African Trade Fair for African exporters.','https://www.afreximbank.com/',['AFCFTA','ECOWAS']),
  L('US Customs and FDA import guidance','FDA import program pages and CBP guidance for first-time exporters to the US.','https://www.fda.gov/industry/import-program-food-and-drug-administration-fda',['US'])
];
const DIRECTORIES = [
  L('ITC Trade Map','Importers and exporters by product and country, with company lists (registration needed).','https://www.trademap.org/'),
  L('Europages','European B2B directory: search importers and distributors by product.','https://www.europages.co.uk/'),
  L('Kompass','Global company directory with importer filters (paid tiers).','https://www.kompass.com/')
];
const FAIRS = {
  cocoa:[L('Salon du Chocolat (Paris)','Annual chocolate and cocoa show, usually late October.','https://www.salon-du-chocolat.com/'),L('ISM Cologne','Sweets and snacks trade fair, usually early in the year, with ISM Ingredients.','https://www.ism-cologne.com/'),L('Chocoa (Amsterdam)','Cocoa trade and sustainability conference and fair.','https://www.chocoa.nl/')],
  nuts:[L('INC World Nut & Dried Fruit Congress','Annual meeting of the global nut trade.','https://www.nutfruit.org/'),L('Anuga (Cologne)','Major food fair, odd-numbered years.','https://www.anuga.com/'),L('SIAL Paris','Major food fair, even-numbered years.','https://www.sialparis.com/')],
  shea:[L('Global Shea Alliance conference','Annual industry conference for the shea value chain.','https://globalshea.com/'),L('in-cosmetics Global','Personal-care ingredients fair.','https://www.in-cosmetics.com/global/'),L('BIOFACH (Nuremberg)','World organic trade fair, usually February.','https://www.biofach.com/')],
  fresh:[L('Fruit Logistica (Berlin)','Leading fresh-produce trade fair, usually February.','https://www.fruitlogistica.com/'),L('Fruit Attraction (Madrid)','Fresh-produce fair, usually October.','https://www.ifema.es/en/fruit-attraction')],
  flour:[L('Gulfood (Dubai)','Large food trade fair for Gulf, African and South Asian buyers.','https://www.gulfood.com/'),L('SIAL Paris','Major food fair, even-numbered years.','https://www.sialparis.com/')],
  spice:[L('BIOFACH (Nuremberg)','World organic trade fair.','https://www.biofach.com/'),L('Anuga (Cologne)','Major food fair, odd-numbered years.','https://www.anuga.com/')],
  fish:[L('Seafood Expo Global (Barcelona)','Leading seafood trade fair.','https://www.seafoodexpo.com/global/')],
  food:[L('Gulfood (Dubai)','Large food trade fair.','https://www.gulfood.com/'),L('Summer Fancy Food Show (New York)','Specialty food fair for US buyers.','https://www.specialtyfood.com/')],
  cosm:[L('in-cosmetics Global','Personal-care ingredients fair.','https://www.in-cosmetics.com/global/'),L('Cosmoprof Worldwide (Bologna)','Beauty industry trade fair.','https://www.cosmoprof.com/')],
  metal:[L('ALUMINIUM (Düsseldorf)','Leading aluminium industry trade fair, held every two years.','https://www.aluminium-exhibition.com/'),L('Made in Steel (Milan)','Steel supply-chain conference and exhibition.','https://www.madeinsteel.it/en/')],
  text:[L('Texworld / Apparel Sourcing (Paris)','Fabric and apparel sourcing fair.','https://texworld-paris.fr.messefrankfurt.com/')],
  any:[L('GEXPO Ghana Export & SME Fair (Accra)','Ghana\'s export and SME fair, first held November 2026.','https://www.gepaghana.org/'),L('Intra-African Trade Fair','Afreximbank\'s continental trade fair.','https://www.intrafricantradefair.com/')]
};
function leads(target, product, hs){
  const g = group(target), fams = families(product, hs).filter(f=>FAIRS[f]);
  const progs = PROGRAMMES.filter(p=>p.tags.includes(g)||p.tags.includes('ALL'));
  const fairs = []; fams.forEach(f=>FAIRS[f].forEach(x=>{ if(!fairs.find(y=>y.t===x.t)) fairs.push(x); }));
  FAIRS.any.forEach(x=>fairs.push(x));
  return {programmes:progs, directories:DIRECTORIES, fairs};
}

/* Ghana and West Africa product showcase */
const PRODUCTS = [
  {id:'cocoa-beans', n:'Cocoa beans', hs:'180100', fam:'cocoa', note:'Ghana\'s flagship export. Bean exports run through COCOBOD channels; the opportunity for private firms is in traceable, certified and specialty supply and in processed products.', watch:['EUDR geolocation and legality evidence for every plot','Cadmium and residue testing for premium buyers','Certification premiums (Rainforest Alliance, Fairtrade)']},
  {id:'cocoa-butter', n:'Cocoa butter', hs:'180400', fam:'cocoa', note:'Higher value than beans and in steady demand from chocolate and cosmetics makers. Ghana has significant grinding capacity in the free zones.', watch:['EUDR applies to cocoa products too','Free-fatty-acid and quality specifications agreed in contract']},
  {id:'cocoa-powder', n:'Cocoa powder', hs:'180500', fam:'cocoa', note:'Sold to food, beverage and bakery manufacturers. Natural and alkalised grades go to different buyers.', watch:['EU cadmium limits for powder sold to consumers','Microbiological specifications','EUDR due diligence']},
  {id:'cashew-shell', n:'Cashew nuts, in shell', hs:'080131', fam:'nuts', note:'Most raw nuts go to processors in Asia. Value is captured by processing locally; check any export restrictions or levies on raw nuts before contracting.', watch:['TCDA export permit','Outturn and nut-count quality tests','Moisture and aflatoxin control in storage']},
  {id:'cashew-kernel', n:'Cashew kernels', hs:'080132', fam:'nuts', note:'Processed kernels sell to Europe, the US and the Middle East, graded (W240, W320 and so on). Food-safety certification decides access to retail buyers.', watch:['Aflatoxin limits and RASFF rejections in the EU','BRCGS or FSSC 22000 for processors','Vacuum or nitrogen-flushed packing']},
  {id:'shea-butter', n:'Shea butter', hs:'151590', fam:'shea', note:'Sold as a food ingredient (cocoa butter equivalent) and as a cosmetic ingredient. Women\'s cooperatives and traceable, organic supply attract premiums.', watch:['Specify food or cosmetic grade','Organic and fair-trade certification','Cosmetics rules if sold as a finished product']},
  {id:'shea-nuts', n:'Shea nuts and kernels', hs:'120799', fam:'shea', note:'Kernels go to large processors for fat fractionation. Margins are thin; aggregation and quality drive price.', watch:['TCDA permit','Free fatty acid and moisture specifications']},
  {id:'pineapple', n:'Fresh pineapple', hs:'080430', fam:'fresh', note:'Ghana ships pineapples to Europe by sea and air. Competes with Costa Rica on MD2 varieties; organic and Fairtrade niches help.', watch:['GLOBALG.A.P. and residue limits','Phytosanitary certificate and EU marketing standards','Cold chain and transit time']},
  {id:'mango', n:'Mangoes (fresh or dried)', hs:'080450', fam:'fresh', note:'Fresh mangoes face fruit-fly controls; dried mango is an easier route into European retail and health-food channels.', watch:['Fruit-fly controls and plant-health checks','Sulphite labelling for dried fruit']},
  {id:'cassava-flour', n:'Cassava flour and gari', hs:'110620', fam:'flour', note:'Diaspora markets in the UK, US and Europe and regional demand across West Africa. High-quality cassava flour also sells as a gluten-free ingredient.', watch:['Cyanide (hydrocyanic acid) limits for cassava products','Labelling and allergen rules','ECOWAS and AfCFTA origin for regional trade']},
  {id:'ginger', n:'Ginger (fresh or dried)', hs:'091011', fam:'spice', note:'Demand for dried and organic ginger in Europe and the Middle East is rising. Consistent drying and cleaning are the main quality issues.', watch:['Residue and contaminant testing','Organic certification','Moisture control']},
  {id:'aluminium', n:'Unwrought aluminium', hs:'760110', fam:'metal', note:'Ghana has a primary smelter and a downstream aluminium industry. Hydropower-based smelting gives a lower carbon footprint than coal-based supply, which matters as carbon border taxes phase in.', watch:['EU CBAM since 1 Jan 2026 and UK CBAM from 1 Jan 2027','Verified emissions data for each shipment','Rules of origin for duty-free access']},
  {id:'black-soap', n:'African black soap', hs:'340111', fam:'cosm', note:'Popular in natural-beauty retail in the UK, US and Europe. Selling finished products means meeting cosmetics rules in each market.', watch:['EU/UK Responsible Person and notification','US MoCRA listing','Ingredient (INCI) labelling']}
];

/* CBAM cost estimator. Indicative only: actual EU liability uses verified or default values per
   installation and deducts free allocation by product benchmark, so plants above benchmark pay more. */
const CBAM = {
  eurPrice: 85, priceNote: 'EU ETS allowance price, approx. Dec 2026: edit to the current price',
  freeShare: {2026:.975, 2027:.95, 2028:.90, 2029:.775, 2030:.515, 2031:.39, 2032:.265, 2033:.14, 2034:0},
  sectors: {
    steel:{l:'Iron & steel', v:1.9, u:'t', note:'tCO2e per tonne; blast-furnace route about 2.2, electric-arc about 0.5'},
    aluminium:{l:'Aluminium', v:1.7, u:'t', note:'tCO2e per tonne, direct emissions of primary aluminium; recycled far lower'},
    cement:{l:'Cement', v:0.6, u:'t', note:'tCO2e per tonne of grey cement including electricity; clinker about 0.85'},
    fertiliser:{l:'Fertilisers', v:2.0, u:'t', note:'tCO2e per tonne; ammonia about 2.4, varies by product and process'},
    hydrogen:{l:'Hydrogen', v:10, u:'t', note:'tCO2e per tonne of grey hydrogen from natural gas'},
    electricity:{l:'Electricity', v:0.5, u:'MWh', note:'tCO2e per MWh; depends on the grid mix'}
  },
  ukRate: {steel:9.69, aluminium:9.79, cement:8.78, fertiliser:1.45, hydrogen:9.24}, // £ per tCO2e, GOV.UK illustrative rates, subject to change before 1 Jan 2027
  calc(o){
    const S=this.sectors[o.sector]; if(!S) return null;
    const E=Math.max(0,+o.qty||0)*Math.max(0,+o.intensity||0);
    if(o.market==='UK'){
      const r=this.ukRate[o.sector]; if(r==null) return {emissions:E, notCovered:true};
      const paidGBP=Math.max(0,+o.paid||0)*0.86;
      const pay=E*Math.max(0,r-paidGBP);
      return {emissions:E, payable:pay, full:null, perUnit:o.qty?pay/o.qty:0, cur:'£', year:Math.max(2027,o.year||2027)};
    }
    const yr=Math.min(2034,Math.max(2026,o.year||2026)), net=Math.max(0,(+o.price||this.eurPrice)-Math.max(0,+o.paid||0));
    const share=1-(this.freeShare[yr]??0), pay=E*net*share, full=E*net;
    return {emissions:E, payable:pay, full, perUnit:o.qty?pay/o.qty:0, fullPerUnit:o.qty?full/o.qty:0, share, cur:'€', year:yr};
  }
};

window.IDK_KB = {CBAM, REVIEWED, group, GROUP_LABEL, families, FAMILIES, checklist, leads, PRODUCTS};
})();
