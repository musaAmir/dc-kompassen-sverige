// Källor, projekt, frågor och antaganden. Ändra här när underlaget uppdateras.
// Publik respondentlänk. Svaren och redigeringsvyn hanteras i ett privat Google Kalkylark.
const ENKAT_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfVFFgXujdkSnK15jOiFWI_zAyRhMxuYpz2Sdu9hEVP6x1xmA/viewform';

const KALLOR = [
  { id:'svk', namn:'Kapacitetskarta Transmissionsnät', av:'Svenska kraftnät', datum:'uppdaterad 2026-12-11', url:'https://experience.arcgis.com/experience/c7d86f31bcb347ca98e1f628d2202480/page/Uttag',
    not:'Indikativ kapacitet för uttag per län 2026 samt ansökt, reserverad och tilldelad effekt. Gäller bara stamnätet. Region- och lokalnät kan ha mindre utrymme. Kategorierna får inte läggas ihop eller dras ifrån varandra.' },
  { id:'paus', namn:'Besked om nya stora elanslutningar pausas för att värna elförsörjningen', av:'Svenska kraftnät, pressmeddelande', datum:'2026-12-03', url:'https://via.tt.se/pressmeddelande/4672000/besked-om-nya-stora-elanslutningar-pausas-for-att-varna-elforsorjningen',
    not:'Paus för nya besked om uttag på 50 MW eller mer, till och med 30 juni 2027. Undantag kan ges till projekt som skapar förutsättningar för motsvarande ny elproduktion i samma område.' },
  { id:'energi', namn:'Slutanvändning (MWh) efter län och kommun, förbrukarkategori och bränsletyp', av:'Energimyndigheten och SCB, tabell TAB3654', datum:'publicerad 2026-03-06, avser 2024', url:'https://www.scb.se/EN0203',
    not:'El och fjärrvärme per kommun. Där 2024 är sekretessbelagt visas senaste tillgängliga år, och året skrivs ut.' },
  { id:'natur', namn:'Förvaltare av skyddad natur, antal och areal efter region', av:'SCB, tabell TAB3767, med landareal från TAB628', datum:'publicerad 2026-05-29, avser 2025', url:'https://www.statistikdatabasen.scb.se/pxweb/sv/ssd/START__MI__MI0603__MI0603L/ForvaltareN/',
    not:'Landareal i nationalparker, naturreservat och naturvårdsområden delat med kommunens landareal. Natura 2000 och biotopskydd ingår inte. Måttet säger inget om en enskild tomt.' },
  { id:'folk', namn:'Befolkningsstatistik efter region', av:'SCB, tabell TAB6473', datum:'avser oktober 2026', url:'https://www.statistikdatabasen.scb.se/', not:'Folkmängd per kommun.' },
  { id:'vatten', namn:'Kommunala vattenuttag per typ av vatten, efter region', av:'SCB, tabell TAB4768', datum:'avser 2020', url:'https://www.statistikdatabasen.scb.se/',
    not:'874 miljoner kubikmeter i riket 2020. Delat med folkmängden samma år blir det ungefär 84 kubikmeter per person och år. Används bara som jämförelse.' },
  { id:'natagare', namn:'Områdeskoncessioner för elnät', av:'Energimarknadsinspektionens områden, publicerade via ArcGIS', datum:'hämtad 2026-12-22', url:'https://ei.se/',
    not:'Företagen är sorterade efter hur stor del av kommunens yta deras område täcker. Kontrollera alltid vem som äger nätet på den aktuella platsen.' },
  { id:'granser', namn:'Digitala gränser och RegSO 2025', av:'SCB (CC0)', datum:'2025', url:'https://www.scb.se/hitta-statistik/regional-statistik-och-kartor/regionala-indelningar/digitala-granser/',
    not:'Kommungränserna är sammanslagna från RegSO-områden och förenklade. De duger för översikt, inte för tomtgränser.' },
  { id:'elomr', namn:'Elområdenas ungefärliga gränser', av:'entsoe-py (MIT-licens)', datum:'hämtad 2026-12-22', url:'https://github.com/EnergieID/entsoe-py',
    not:'Kommunens elområde är beräknat från en förenklad karta. Några kommuner ligger i två områden, och då visas båda.' },
  { id:'co2', namn:'Värden för att beräkna utsläppsminskning', av:'Naturvårdsverket, Klimatklivet', datum:'2026-03-25', url:'https://www.naturvardsverket.se/496762/globalassets/amnen/klimatomstallning/klimatklivet/dokument/klimatklivet-varden-for-att-berakna-utslappsminskning.pdf',
    not:'El: 59 g CO2e per kWh, nordisk elmix 2021–2023. Fjärrvärme: 55 g CO2e per kWh, rikssnitt när lokalt värde saknas.' },
  { id:'wsp', namn:'Världens största värmeåtervinningsanläggning från ett datacenter', av:'WSP', datum:'hämtad 2026-12-22', url:'https://www.wsp.com/sv-se/projekt/varldens-storsta-varmeatervinningsanlaggning-fran-ett-datacenter',
    not:'Anläggningen i Stockholm: 10 MW kyla ger 80 GWh återvunnen värme per år. Det motsvarar cirka 91 procent av full drift och används här som teknisk övre gräns.' },
  { id:'wue', namn:'2024 United States Data Center Energy Usage Report', av:'Shehabi m.fl., Lawrence Berkeley National Laboratory', datum:'2024', url:'https://eta-publications.lbl.gov/sites/default/files/2024-12/us_data_center_energy_usage_report_lbnl-2001637.pdf',
    not:'Genomsnitt för USA 2023: 0,36 liter vatten på plats per kWh IT-el och PUE omkring 1,4, enligt genomgången hos Data Center Dynamics. EPRI anger ett spann på 0,1 till 9 liter, så resultatet är bara en storleksordning. Svenska förhållanden kan avvika.' },
  { id:'epri', namn:'Technology Innovation Spotlight om datacenter och vatten', av:'EPRI', datum:'maj 2025', url:'https://restservice.epri.com/publicdownload/000000003002033251/0/Product', not:'Vattenåtgång på plats varierar mellan 0,1 och 9 liter per kWh beroende på kylteknik, storlek och klimat.' },
  { id:'rise', namn:'Energianvändning i datacenter och digitala system', av:'RISE för Energimyndigheten', datum:'avser 2022', url:'https://www.energimyndigheten.se/492f27/contentassets/054d98cfdcd54cb5a802e24b53779452/energianvandning-i-datacenter-och-digitala-system.pdf',
    not:'Alla datacenter i Sverige använde uppskattningsvis 2,8 till 3,2 TWh el under 2022.' },
  { id:'lag', namn:'Lag (2025:570) om offentliggörande av information om datacenters energiprestanda', av:'Sveriges riksdag', datum:'2025', url:'https://data.riksdagen.se/dokument/sfs-2025-570.html',
    not:'Datacenter med minst 500 kW installerat IT-effektbehov ska varje år rapportera sin energiprestanda.' },
  { id:'prop', namn:'Energieffektivitet i företag och i fjärrvärme- och fjärrkylesektorn, prop. 2026/27:20', av:'Regeringen', datum:'2026', url:'https://www.regeringen.se/contentassets/357a211360364d3f9a153184965ef5ed/energieffektivitet-i-foretag-och-i-fjarrvarme-och-fjarrkylesektorn-prop.-20262720.pdf',
    not:'Förslag: kostnads-nyttoanalys för nya eller kraftigt uppgraderade datacenter över 1 MW, och krav på att använda spillvärmen om analysen visar att det går tekniskt och ekonomiskt. Föreslås gälla från 1 april 2027. Kontrollera om riksdagen har beslutat.' },
  { id:'dcs', namn:'Projektregister', av:'DataCenterSweden', datum:'kontrollerat 2026-12-22', url:'https://datacentersweden.se/sv/projects/',
    not:'Privat utgivet register med källor per projekt. Effektuppgifterna mäter olika saker och ska inte jämföras rakt av.' },
  { id:'svtg', namn:'Betydligt färre jobb i framtida AI-center per installerat MW', av:'SVT Nyheter Västernorrland', datum:'2026', url:'https://www.svt.se/nyheter/lokalt/vasternorrland/underlaget-avslojar-jatterisk-med-ai-center-95-procent-farre-jobb-i-framtiden',
    not:'Torsboda: 650 MW i fas ett och möjlighet till 2 000 MW för hela området.' },
  { id:'finwire', namn:'Google överens med Sundsvall och Timrå kring datacenter i Torsboda', av:'Finwire via Placera', datum:'2026-12-09', url:'https://www.placera.se/telegram/alphabet-google-overens-med-sundsvall-och-timra-kring-datacenter-i-torsboda-20261209', not:'Kommunerna får enligt förslaget använda tillgänglig restvärme utan kostnad i 20 år.' },
  { id:'svts', namn:'Har startat namninsamling, vill stoppa Edgeconnex datacenter i Skellefteå', av:'SVT Nyheter Västerbotten', datum:'2026-10-26', url:'https://www.svt.se/nyheter/lokalt/vasterbotten/har-startat-namninsamling-vill-stoppa-edgeconnex-datacenter-i-skelleftea', not:'Från gruppens rapport, hämtad 2026-11-09.' },
  { id:'svtf', namn:'Så används spillvärmen från superdatorerna i Falun', av:'SVT Nyheter Dalarna', datum:'2024', url:'https://www.svt.se/nyheter/lokalt/dalarna/sa-anvands-spillvarmen-fran-superdatorerna-i-falun', not:'Från gruppens rapport, hämtad 2026-11-09.' },
  { id:'sr', namn:'Microsofts nya serverhall slukar el innan den är färdig', av:'Sveriges Radio', datum:'2025', url:'https://www.sverigesradio.se/artikel/microsofts-nya-serverhall-slukar-el-innan-den-ar-fardig', not:'Från gruppens rapport, hämtad 2026-11-09.' },
  { id:'svd', namn:'Brödjätte ville expandera, stoppas av elbrist', av:'Svenska Dagbladet', datum:'2019', url:'https://www.svd.se/a/0nWe9G/brodjatte-ville-expandera-stoppas-av-elbrist', not:'Från gruppens rapport, hämtad 2026-11-09.' },
  { id:'rir', namn:'Statliga insatser för att stimulera investeringar i datacenter', av:'Riksrevisionen', datum:'2022', url:'https://www.riksrevisionen.se/granskningar/granskningsrapporter/2022/statliga-insatser-for-att-stimulera-investeringar-i-datacenter.html', not:'Spillvärme från datacenter har låg temperatur och är svår att flytta långt. Från gruppens rapport, hämtad 2026-11-09.' },
  { id:'svk-metod', namn:'Kapacitetskarta transmissionsnätet', av:'Svenska kraftnät', datum:'2026', url:'https://www.svk.se/aktorsportalen/anslut-till-transmissionsnatet/kapacitetskarta-transmissionsnatet/',
    not:'Kartan ger en länsvis indikation för stamnätet. Elnätsföretaget ansvarar för sin formella anslutningsprocess.' },
  { id:'granser-planet', namn:'Earth beyond six of nine planetary boundaries', av:'Richardson m.fl., Science Advances via Stockholm Resilience Centre', datum:'2023', url:'https://www.stockholmresilience.org/publications/publications/2024-10-12-earth-beyond-six-of-nine-planetary-boundaries.html',
    not:'Vetenskapligt ramverk för globala processer, däribland klimat, biosfärens integritet, förändrad markanvändning och förändringar i färskvatten.' },
  { id:'iea-kyl', namn:'Powering Artificial Intelligence', av:'IEA', datum:'2026, s. 31', url:'https://www.iea.org/files/cd360a30-aaef-43cd-84e6-a125c3a0bc67/PoweringArtificialIntelligence.pdf#page=31',
    not:'Kyltekniker kan innebära en avvägning mellan vattenförbrukning och energianvändning. Lokal vattenstress spelar roll.' }
];

const DCSW = 'https://datacentersweden.se/sv/projects/';
const PROJEKT = [
  { k:'2262', namn:'Google, Torsboda', effekt:'650 MW i första fasen', status:'Beslutat i båda kommunernas fullmäktige i december 2026. Bindande elavtal saknas.', url:DCSW+'google-torsboda-timra/' },
  { k:'2281', namn:'Verda, Almåsen', effekt:'Effekt ej publicerad', status:'Detaljplan antagen 30 november 2026. Kontrollera om den har fått laga kraft.', url:DCSW+'verda-sundsvall-almasen/' },
  { k:'2482', namn:'EdgeConneX, Skellefteå', effekt:'1 000 MW uttalat för hela området', status:'Bygglov för två byggnader sedan 24 september 2026.', url:DCSW+'edgeconnex-skelleftea/' },
  { k:'2380', namn:'Anbud, Verksmon', effekt:'Högst omkring 200 MW diskuteras', status:'Ingen aktör vald. Fullmäktige väntas besluta i februari 2027.', url:DCSW+'verksmon-ostersund/' },
  { k:'2580', namn:'Meta, Luleå', effekt:'Aktuell effekt ej publicerad', status:'I drift.', url:DCSW+'meta-lulea/' },
  { k:'2582', namn:'Hydro66, Boden', effekt:'Effekt okänd', status:'I drift.', url:DCSW+'hydro66-boden/' },
  { k:'2080', namn:'EcoDataCenter, Falun', effekt:'41 MW uttalat vid utgången av 2025', status:'Delvis i drift, byggs ut.', url:DCSW+'ecodatacenter-falun/' },
  { k:'2181', namn:'Microsoft, Sandviken', effekt:'Effekt ej publicerad', status:'I drift.', url:DCSW+'microsoft-sandviken/' },
  { k:'2180', namn:'Microsoft, Gävle', effekt:'Effekt ej publicerad', status:'I drift.', url:DCSW+'microsoft-gavle/' },
  { k:'2180', namn:'EcoDataCenter, Norrsundet', effekt:'Effekt okänd', status:'Föreslaget. Miljötillstånd prövas, synpunkter senast 12 februari 2027.', url:DCSW+'ecodatacenter-norrsundet/' },
  { k:'0180', namn:'atNorth, Akalla', effekt:'30 MW platseffekt', status:'Under utveckling.', url:DCSW+'atnorth-swe02-akalla/' },
  { k:'0180', namn:'Conapto Stockholm South', effekt:'24 MW platseffekt', status:'I drift.', url:DCSW+'conapto-stockholm-south/' },
  { k:'1480', namn:'Bahnhof Bunker, Göteborg', effekt:'20 MW platseffekt', status:'Under byggnation.', url:DCSW+'bahnhof-bunker-goteborg/' },
  { k:'1230', namn:'Microsoft, Staffanstorp', effekt:'Effekt ej publicerad', status:'I drift.', url:DCSW+'microsoft-staffanstorp/' }
];

const FALL = {
  '2262':{ t:'Google planerar 650 MW i en första fas, och området kan på sikt växa till 2 000 MW. Enligt avtalsförslaget får kommunerna använda restvärmen utan kostnad i 20 år, men Timrås hela fjärrvärmeanvändning är liten jämfört med värmen från ett så stort datacenter.', s:['svtg','finwire','energi'] },
  '2482':{ t:'En lokal namninsamling har startats mot det planerade datacentret. Fallet visar varför dialog med invånarna behövs tidigt.', s:['svts'] },
  '2080':{ t:'Spillvärme från superdatorer används redan. Fallet visar hur ett datacenter kan bli en del av den lokala värmeförsörjningen.', s:['svtf'] },
  '1230':{ t:'Microsofts anläggning har enligt Sveriges Radio tagit omkring en femtedel av lokalnätets kapacitet innan den var färdigbyggd.', s:['sr'] },
  '1280':{ t:'Pågen fick 2019 stoppa en utbyggnad i Malmö eftersom elnätsbolaget inte kunde garantera tillräckligt med el. Fallet visar vad konkurrens om elnätet kan betyda.', s:['svd'] }
};

const FAKTORER = [
  { id:'grid',  namn:'Utrymme i stamnätet', kort:'Stamnät', s:'svk', vikt:90 },
  { id:'ko',    namn:'Lite annan effekt i kö', kort:'Kö', s:'svk', vikt:80 },
  { id:'varme', namn:'Underlag för spillvärme', kort:'Värme', s:'energi', vikt:75 },
  { id:'natur', namn:'Liten andel skyddad natur', kort:'Natur', s:'natur', vikt:70 },
  { id:'vatten',namn:'Vattentillgång', kort:'Vatten', egen:true, vikt:60 },
  { id:'lokal', namn:'Lokal acceptans och infrastruktur', kort:'Lokalt', egen:true, vikt:55 }
];
const PROFILER = {
  balanserad:{ namn:'Balanserad', v:[90,80,75,70,60,55] },
  elnat:{ namn:'Elnät', v:[100,90,40,50,40,40] },
  varme:{ namn:'Spillvärme', v:[60,60,100,55,50,50] },
  natur:{ namn:'Natur och samhälle', v:[55,85,65,100,95,90] }
};

// Frågorna i beslutsunderlaget. {natagare} byts mot företaget i kommunen.
const FRAGOR = [
  { id:'effekt', f:'Vilken effekt behövs i varje etapp, och är det IT-effekt eller total anslutning?', vem:'Sökanden', varfor:'MW-uppgifter betyder olika saker. Utan definition går det inte att räkna på el eller värme.' },
  { id:'nat', f:'Finns det ett skriftligt besked om effekt, plats och år för anslutning?', vem:'{natagare}, regionnätsföretaget och Svenska kraftnät', varfor:'Kartans siffror gäller stamnätet per län. Bara nätägaren kan svara för platsen.', s:['svk'] },
  { id:'paus', f:'Omfattas projektet av pausen för uttag på 50 MW eller mer, eller finns ett undantag?', vem:'Svenska kraftnät', varfor:'Pausen gäller till och med 30 juni 2027.', s:['paus'], om:p=>p.topp>=50 },
  { id:'andra', f:'Vilka andra projekt, bostäder och industrier behöver samma nätkapacitet?', vem:'Kommunens näringslivs- och planenhet', varfor:'Ett stort datacenter kan ta utrymme från annan utveckling.', s:['svd'] },
  { id:'varme', f:'Vem kan ta emot spillvärmen, vid vilken temperatur och under hela året?', vem:'Fjärrvärmebolaget', varfor:'Behovet är lägst på sommaren, och låg temperatur kan kräva värmepump.', s:['rir','prop'] },
  { id:'vatten', f:'Vilken kylteknik används, och hur mycket vatten behövs under en varm sommardag?', vem:'Sökanden och VA-enheten', varfor:'Årsförbrukningen döljer toppar när vattnet kan vara som knappast.', s:['epri'] },
  { id:'natur', f:'Ligger platsen nära skyddad natur, Natura 2000 eller jordbruksmark?', vem:'Miljöenheten och länsstyrelsen', varfor:'Andelen skyddad natur i kommunen säger inget om den enskilda tomten.', s:['natur'] },
  { id:'reserv', f:'Vilken reservkraft används, hur ofta testas den och hur mycket låter anläggningen?', vem:'Sökanden och miljöenheten', varfor:'Reservaggregat och fläktar påverkar närboende genom buller och utsläpp.' },
  { id:'jobb', f:'Hur många fasta jobb utlovas, och vad händer om löftet inte hålls?', vem:'Sökanden och näringslivsenheten', varfor:'Antalet jobb per MW kan bli mycket lågt i nya, täta anläggningar.', s:['svtg'] },
  { id:'dialog', f:'Hur och när får invånarna information och möjlighet att påverka?', vem:'Kommunledningen', varfor:'Frågor om el, buller och nytta kommer oavsett, och är lättare att hantera tidigt.', s:['svts'] },
  { id:'rapport', f:'Går sökanden med på att lämna uppgifter om el, vatten och värme till kommunen varje år?', vem:'Sökanden', varfor:'Datacenter från 500 kW ska redan rapportera till en EU-databas.', s:['lag'] },
  { id:'avslut', f:'Vad händer med mark, byggnader och utrustning om projektet avbryts eller läggs ned?', vem:'Kommunens mark- och exploateringsenhet', varfor:'Mark och nätkapacitet kan annars låsas i många år.' }
];
