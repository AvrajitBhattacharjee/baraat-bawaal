// Tuning and content shared by the rules (sim.js), the 3D view and the screens.

export const ROAD_HALF = 8;
export const LANES = [-6, -2, 2, 6]; // India drives on the left: the first two lanes go our way

export const CHARS = [
  { id: 'dulha', short: 'Dulha', name: 'DULHA DEEPAK', ride: 'LED waali Ghodi', tag: 'Late by 3 hours. As usual.', speed: 1.0, grip: 1.0, power: 1.0, color: '#ffb300' },
  { id: 'dulhan', short: 'Dulhan', name: 'DULHAN DIVYA', ride: '350cc Bullet', tag: 'Self pickup. No cancellation.', speed: 1.03, grip: 0.94, power: 1.0, color: '#ff2e63' },
  { id: 'phupha', short: 'Phupha ji', name: 'PHUPHA JI', ride: 'Purana Scooter', tag: 'Naraaz since 1987.', speed: 0.98, grip: 0.98, power: 1.35, color: '#c98b4a' },
  { id: 'nani', short: 'Nani', name: 'NITRO NANI', ride: 'Rocket Wheelchair', tag: 'Knees weak. Throttle strong.', speed: 1.02, grip: 1.12, power: 0.8, color: '#7fd4ff' },
  { id: 'bunty', short: 'Bunty', name: 'DJ BUNTY', ride: 'Speaker Scooty', tag: 'Bass first. EMI later.', speed: 1.0, grip: 1.04, power: 0.95, color: '#a06bff' },
  { id: 'pinku', short: 'Pinku', name: 'PHOTOGRAPHER PINKU', ride: 'Candid Scooty', tag: '"Sir thoda left..."', speed: 1.01, grip: 1.08, power: 0.88, color: '#37d39a' },
];

// Each rider's own memes. `say` is what they say at which moment; the page before a race only teases them.
export const MEMES = {
  dulha: { more: 'dukh', mood: 'Dukhi aatma. Pitega, girega, phir bhi seh lega.', say: { red: 'r_dulha', ouch: ['m_seh', 'm_dukh'], near: 'm_seh', fall: 'm_dukh', hole: 'm_dukh', drop: 'm_dukh' } },
  dulhan: { more: 'taane', mood: 'Full attitude. Uske saamne sab bachche hain.', say: { red: 'r_dulhan', hit: 'm_bacchi', near: 'm_bacchi', ouch: 'm_na', drop: 'm_na', hole: 'm_na' } },
  phupha: { more: 'shikayatein', mood: 'Har thappad mein dhokha dikhta hai.', say: { spit: 'r_phupha', hit: 'm_dogla', ouch: 'm_dogla', drop: 'm_loota', fall: 'm_loota', hole: 'm_dogla' } },
  nani: { more: 'shraap', mood: 'Upar waale se direct line. Roz kisi ko uthwati hai.', say: { trip: 'r_nani', hit: 'm_utha', fall: 'm_utha', ouch: 'm_kahan', near: 'm_kahan', hole: 'm_kahan' } },
  bunty: { more: 'bawaal', mood: 'Tapori DJ. Panga pehle, bass baad mein.', say: { smoke: 'u_bunty_sutta', hit: ['u_khopdi', 'm_maza'], ouch: ['u_khopdi', 'm_maza'], fall: ['u_khopdi', 'm_maza'], drop: ['u_khopdi', 'm_maza'], grab: 'm_maza', near: 'm_maza', hole: 'm_maza' } },
  pinku: { more: 'bahaane', mood: 'Darta bhi hai, maanta bhi nahi. Risk zero, shak full.', say: { cough: 'r_pinku', near: 'm_risk', hole: 'm_risk', hit: 'm_kuch', ouch: 'm_kuch', fall: 'm_kuch', drop: 'm_kuch' } },
};
// The voices that are not riders. They join every race.
export const BOX = [
  { pic: 'neta', who: 'NETA', more: 'jumle', name: 'NETA JI', mood: 'Koi uda toh gaana. Paisa dikha toh bhaashan.' },
  { pic: 'nri', who: 'NRI', more: 'phenka-phenki', name: 'NRI UNCLE', mood: 'Sab kuch best, sirf unke paas. Believe me.' },
  { pic: 'ann', who: 'ANN', more: 'roast', name: 'SHAADI COMMENTARY', mood: 'Tum giroge, ye shayari sunayega.' },
];

export const ROUTES = [
  {
    id: 'gali', name: 'CHANDNI GALI', sub: 'Shaam ka bazaar', seed: 11, length: 3000, curve: 1.0, hill: 0.5, traffic: 1.0,
    sky: ['#26386b', '#94718f', '#ffb27a'], fog: '#b88471', near: 70, far: 360, orb: [-0.6, 0.17, -1], orbC: '#ffc27a', pool: 0.34, soil: '#5f4c3e',
    hemi: ['#ffe1d2', '#65525a', 2.0], sun: ['#ffbc80', 2.3, [-0.7, 0.7, -0.75]], ground: '#7d6a58', walk: '#a89486',
    left: 'market', right: 'market',
    ways: [
      { side: 1, from: 640, to: 1260, name: 'PATLI GALI', tip: 'Shortcut, par roadblock', pace: 1.09, traffic: 0.45, loot: 0.7, blocks: 3 },
      { side: -1, from: 1600, to: 2280, name: 'SABZI MANDI', tip: 'Bheed bhi, maal bhi', pace: 1.02, traffic: 1.1, loot: 2, blocks: 1 },
      { side: 1, from: 1600, to: 2280, name: 'FLYOVER', tip: 'Khaali, par lamba', pace: 0.96, traffic: 0, loot: 0.5, blocks: 0, lift: 5 },
    ],
  },
  {
    id: 'dhaba', name: 'HIGHWAY DHABA', sub: 'Sarson, trucks aur paratha', seed: 29, length: 3400, curve: 1.0, hill: 1.3, traffic: 1.2,
    sky: ['#3f7fc2', '#a9c6d8', '#ffd59c'], fog: '#e2c096', near: 90, far: 460, orb: [0.55, 0.26, -1], orbC: '#ffe6b0', pool: 0.1, soil: '#8a6b42',
    hemi: ['#dfeaf5', '#7d6f4a', 1.6], sun: ['#ffe0ae', 2.5, [0.6, 0.7, -0.75]], ground: '#77803a', walk: '#b39a72',
    left: 'fields', right: 'dhaba',
    ways: [
      { side: -1, from: 700, to: 1380, name: 'KHET KA RAASTA', tip: 'Shortcut, par roadblock', pace: 1.09, traffic: 0.35, loot: 0.7, blocks: 3 },
      { side: -1, from: 1820, to: 2560, name: 'TRUCK ADDA', tip: 'Bheed bhi, maal bhi', pace: 1.02, traffic: 1.1, loot: 2, blocks: 1 },
      { side: 1, from: 1820, to: 2560, name: 'TOLL ROAD', tip: 'Khaali, par lamba', pace: 0.96, traffic: 0, loot: 0.5, blocks: 0, lift: 4 },
    ],
  },
  {
    id: 'marine', name: 'MARINE LAGAN', sub: 'Raat, samundar, sea-link', seed: 47, length: 3200, curve: 1.15, hill: 0.3, traffic: 1.05,
    sky: ['#02040c', '#07122a', '#16304d'], fog: '#0d1b2b', near: 70, far: 380, orb: [-0.5, 0.34, -1], orbC: '#dfe6f5', pool: 0.66, soil: '#262c38',
    hemi: ['#a8bfe8', '#2a3147', 1.9], sun: ['#bcd0f7', 1.35, [-0.6, 0.85, -0.6]], ground: '#2c333f', walk: '#7f8794',
    left: 'sea', right: 'city',
    ways: [
      { side: 1, from: 660, to: 1290, name: 'FILM CITY', tip: 'Shortcut, par roadblock', pace: 1.09, traffic: 0.45, loot: 0.7, blocks: 3 },
      { side: 1, from: 1700, to: 2400, name: 'KHAU GALI', tip: 'Bheed bhi, maal bhi', pace: 1.02, traffic: 1.1, loot: 2, blocks: 1 },
      { side: -1, from: 1700, to: 2400, name: 'SEA LINK', tip: 'Khaali, par lamba', pace: 0.96, traffic: 0, loot: 0.5, blocks: 0, lift: 4 },
    ],
  },
];

export const LEVELS = [
  { id: 'easy', name: 'MEHMAAN', sub: 'Aaram se', pace: 0.92, aggro: 0.5, skill: 0.75 },
  { id: 'mid', name: 'BARAATI', sub: 'Full on', pace: 0.985, aggro: 1.0, skill: 1.0 },
  { id: 'hard', name: 'PHUPHA', sub: 'Koi reham nahi', pace: 1.03, aggro: 1.5, skill: 1.15 },
];

export const MODES = [
  { id: 'race', name: 'MANDAP RACE', sub: 'Varmala pakdo, sabse pehle mandap pahuncho' },
  { id: 'hold', name: 'MAALA MERI HAI', sub: '90 second mein sabse zyada der varmala rakho' },
];
export const HOLD_TIME = 90;

// The "Buy me a chai" button. The owner's UPI ID is private: it comes from .env.local (see .env.example) and is never shown or committed.
// Without it the button stays hidden.
export const CHAI = { pay: import.meta.env?.VITE_CHAI_PAY ?? '', note: 'Baraat Bawaal ki chai' };

export const ITEMS = {
  belan: { name: 'BELAN', kind: 'weapon', uses: 3, weight: 22, tip: 'Paas waale ko ek hi vaar mein gira do. 3 baar chalega.' },
  chappal: { name: 'UDTI CHAPPAL', kind: 'weapon', uses: 2, weight: 22, tip: 'Khud target dhoondti hai. Kabhi miss nahi.' },
  gulab: { name: 'GULAB JAMUN', kind: 'weapon', uses: 3, weight: 14, tip: 'Peeche chashni girao, sab phislenge.' },
  bass: { name: 'BASS DROP', kind: 'weapon', uses: 1, weight: 11, tip: 'DJ ka dhamaka. Aas paas sab saaf.' },
  golgappa: { name: 'TEEKHA GOLGAPPA', kind: 'instant', weight: 24, tip: 'Munh mein aag, gaadi mein speed.' },
  kavach: { name: 'NAZAR KAVACH', kind: 'instant', weight: 7, tip: '5 second tak koi chhoo nahi sakta.' },
  // Unfiltered 18+ shows the first name; `fam` is what the same trick is called in Family mode. All made-up, no real brands.
  gutkha: { name: 'GUTKHA PICHKARI', kind: 'weapon', uses: 2, weight: 15, tip: 'Saamne waale ko laal karo, kuch nahi dikhega. Asli mein mat khana, daant jaate hain.', fam: { name: 'PAAN PICHKARI', tip: 'Saamne waale ko laal karo, kuch nahi dikhega.' } },
  sutta: { name: 'SUTTA BREAK', kind: 'weapon', uses: 2, weight: 12, tip: 'Peeche dhuan chhodo, sab khaansenge. Tum bhi. Asli mein mat peena.', fam: { name: 'AGARBATTI BOMB', tip: 'Peeche dhuan chhodo, sab khaansenge.' } },
  bhaang: { name: 'BHAANG THANDAI', kind: 'instant', weight: 10, tip: 'Speed full, steering talli. Sambhal ke.', fam: { name: 'DOUBLE THANDAI', tip: 'Speed full, steering gol gol. Sambhal ke.' } },
  chai: { name: 'CUTTING CHAI', kind: 'instant', weight: 14, tip: 'Ek ghoont mein Josh full.' },
  selfie: { name: 'RISHTEDAAR SELFIE', kind: 'instant', weight: 8, tip: 'Bacho! Selfie ke chakkar mein kuch nahi dikhega.' },
};

export const TRAFFIC = {
  auto: { hw: 0.85, hl: 1.6, v: 11, weight: 26 },
  taxi: { hw: 0.95, hl: 2.2, v: 14, weight: 24 },
  bus: { hw: 1.35, hl: 5.2, v: 11, weight: 12 },
  truck: { hw: 1.35, hl: 4.6, v: 10, weight: 16 },
  djtruck: { hw: 1.4, hl: 4.4, v: 7, weight: 8 },
  cow: { hw: 0.6, hl: 1.15, v: 0.7, weight: 14 },
};

// Signboards are drawn from this list; every business here is made up.
export const SIGNS = [
  ['PAPPU TENT HOUSE', 'Barsaat mein guarantee nahi', '#d6006e', '#fff3c4'],
  ['EMI JEWELLERS', 'Sona aaj, rona har mahine', '#5b0f2e', '#ffd24a'],
  ['2 MINUTE TAILOR', 'Sirf 5 din lagenge', '#006e6d', '#fff'],
  ['BREAKUP CHAI POINT', 'Yahan sab single hain', '#ff8a00', '#2a0a33'],
  ['CHACHA KE CHHOLE', 'Pet kharaab, dil khush', '#c4161c', '#fff3c4'],
  ['LOG KYA KAHENGE', 'Optical & Chashma', '#1f3fae', '#fff'],
  ['SHARMA JI KA BETA', 'Coaching Classes 99.9%', '#fff3c4', '#c4161c'],
  ['RINKU BEAUTY', 'Groom bhi welcome', '#ff5fa2', '#3b0a2b'],
  ['ZERO AURA GYM', 'New Year offer: 3 din', '#111', '#7dff6a'],
  ['SHAADI KA LADDOO', 'Khao ya na khao', '#ffc400', '#8a1538'],
  ['GROUT HOUSE', 'Har problem bhar denge', '#4b2a7b', '#ffe06b'],
  ['PANEER PALACE', 'Pure veg, impure thoughts', '#0b7a3b', '#fff'],
  ['WIFI DHABA', 'Password: roti kha pehle', '#e2541b', '#fff'],
  ['BUA JI MATRIMONY', 'Beta shaadi kab?', '#8a1538', '#ffd9ec'],
  ['JUGAAD MOTORS', 'Brake extra lagega', '#263238', '#ffb300'],
  ['CHUTKI PAAN BHANDAR', 'Thookna mana hai', '#0b7a3b', '#ffe06b'],
  ['DR. DAANTWALA', 'Gutkha chhodo, daant jodo', '#e8f7ff', '#0b5394'],
  ['CUTTING CHAI KING', 'Aadha cup, poora gossip', '#6b3a1e', '#ffe9b0'],
  ['MUTUAL FUND MITHAI', 'Subject to meetha risk', '#00838f', '#fff3c4'],
  // Company names. A fifth entry is what the board says in Family mode instead.
  ['AB MOTORS', 'Ab chalegi, tab nahi', '#14213d', '#ffd23e'],
  ['AB ROCKETS', 'Ab udo, baad mein socho', '#7a3ff0', '#fff'],
  ['AB TYRE WORKS', 'Hawa free, bharosa nahi', '#e2541b', '#fff'],
  ['DD BIKES', 'Dhakka do, tab chalegi', '#0b5394', '#fff'],
  ['DD SCOOTERS', '1987 se naaraaz', '#00695c', '#ffe9b0'],
  ['DD DRIVING SCHOOL', 'Dekho, dabao, dhadaam!', '#c4161c', '#fff'],
  ['BC ASHOLES & CO.', 'Service ka ghanta', '#111', '#ffd23e', ['ABC ASHOK & CO.', 'Service kal milegi']],
  ['BC MOTORS', 'Brake chahiye? Sorry!', '#5b0f2e', '#ff8fd0', ['BB MOTORS', 'Brake chahiye? Sorry!']],
  ['BC & BROTHERS', 'Loan lo, phir bhaago', '#263238', '#7dffcf', ['BB & BROTHERS', 'Loan lo, phir bhaago']],
];
/** Boards on the roadblocks: police barricades, a dug-up road, a wedding tent in the middle of the street. */
export const BLOCKS = {
  police: ['VIP AA RAHE HAIN', 'Tum thoda ruko', '#ffd23e', '#1f3fae'],
  khudai: ['KAAM CHAALU HAI', 'Pichhle 7 saal se', '#ff8a00', '#2a0a33'],
  tent: ['RASTA BAND HAI', 'Hamare yahan shaadi hai', '#d6006e', '#fff3c4'],
};
export const BANNERS = [
  ['SHUBH VIVAH', 'Khaana 8 baje (matlab 11 baje)'],
  ['DIVYA WEDS DEEPAK', 'Agar time pe aaya toh'],
  ['BARAAT YAHAN SE', 'Naagin dance allowed'],
  ['PHUPHA JI ZONE', 'Kripya manaate rahein'],
];
export const TRUCKS = [
  ['HORN OK PLEASE', 'Buri nazar waale, teri EMI bounce'],
  ['USE DIPPER', 'Dheere chala, paneer milega'],
  ['INDIA IS GREAT', 'Dekho magar pyaar se'],
  ['BARAAT EXPRESS', 'Hum late nahi, hum VIP hain'],
];

export const POPS = {
  kerb: ['FOOTPATH PE CHADH GAYA!', 'DUKAAN MEIN GHUS GAYA!', 'MUDNA BHOOL GAYA!'],
  block: ['RASTA BAND!', 'BARRICADE!', 'YAHAN SE NAHI!'],
  gutkha: ['THOO!', 'LAAL PARI!', 'DEEWAR SAMJHA KYA!'],
  smoke: ['KHO KHO!', 'DHUAN DHUAN!', 'KUCH DIKHA?'],
  fly: ['KUCH BHI!', 'UD GAYA RE!', 'HAWAI YATRA!', 'NO VISA, NO TICKET!', 'BYE BYE!'],
  drop: ['APNO NE LOOTA!', 'MAALA GAYI!', 'TEL LENE GAYI!', 'IZZAT BHI GAYI!'],
  slap: ['THAPPAD!', 'CHATAAK!', 'PHATAAK!'],
  belan: ['BELAN BLAST!', 'ROTI BANA DI!'],
  chappal: ['CHAPPAL DELIVERY!', 'NAAP MIL GAYA!'],
  gulab: ['CHASHNI!', 'PHISAL GAYA!'],
  bass: ['DHOOM DHAAM!'],
  crash: ['KHATAM, TATA, BYE BYE!', 'DHADAAM!', 'GAYA KAAM SE!'],
  near: ['BAAL BAAL BACHE!', 'KYA CUT HAI!', 'REEL MATERIAL!'],
};
