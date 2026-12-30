(() => {
  const TOPO_URLS = [
    "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json",
    "https://unpkg.com/world-atlas@2/countries-110m.json",
  ];

  const TOPOJSON_LIB_URLS = [
    "https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js",
    "https://unpkg.com/topojson-client@3/dist/topojson-client.min.js",
  ];

  const D3_ARRAY_LIB_URLS = [
    "https://cdn.jsdelivr.net/npm/d3-array@3/dist/d3-array.min.js",
    "https://unpkg.com/d3-array@3/dist/d3-array.min.js",
  ];

  const D3_GEO_LIB_URLS = [
    "https://cdn.jsdelivr.net/npm/d3-geo@3/dist/d3-geo.min.js",
    "https://unpkg.com/d3-geo@3/dist/d3-geo.min.js",
  ];

  const SVG_W = 1120;
  const SVG_H = 560;
  const MAX_ZOOM = 30; // 3000%
  const MAX_STARS = 450;
  const STARS_PER_COUNTRY = 3;

  // [lon, lat] coordinates for capitals + mainland anchor for countries with overseas territories
  const COUNTRY_META = {
    fr: { name: "France", capital: "Paris", coords: [2.3522, 48.8566], anchor: [2.3, 46.6], hello: "Bonjour", icons: ["🥐", "🗼", "🧀"], areaRank: 45 },
    cz: { name: "Czechia", capital: "Prague", coords: [14.4378, 50.0755], anchor: [15.4, 49.8], hello: "Dobrý den", icons: ["🏰", "🍺"], areaRank: 114 },
    sk: { name: "Slovakia", capital: "Bratislava", coords: [17.1077, 48.1486], anchor: [19.5, 48.7], hello: "Ahoj", icons: ["🏔️", "🏰"], areaRank: 130 },
    at: { name: "Austria", capital: "Vienna", coords: [16.3738, 48.2082], anchor: [14.2, 47.6], hello: "Servus", icons: ["🎶", "🏔️"], areaRank: 112 },
    ch: { name: "Switzerland", capital: "Bern", coords: [7.4474, 46.948], anchor: [8.2, 46.8], hello: "Grüezi", icons: ["⛰️", "🍫"], areaRank: 133 },
    be: { name: "Belgium", capital: "Brussels", coords: [4.3517, 50.8503], anchor: [4.7, 50.6], hello: "Bonjour", icons: ["🧇", "🍫"], areaRank: 136 },
    lu: { name: "Luxembourg", capital: "Luxembourg", coords: [6.1319, 49.6116], anchor: [6.1, 49.7], hello: "Moien", icons: ["🏰", "⭐"], areaRank: 170 },
    de: { name: "Germany", capital: "Berlin", coords: [13.405, 52.52], anchor: [10.4, 51.2], hello: "Guten Tag", icons: ["🥨", "🏰"], areaRank: 62 },
    it: { name: "Italy", capital: "Rome", coords: [12.4964, 41.9028], anchor: [12.5, 43.0], hello: "Buongiorno", icons: ["🍕", "🍝"], areaRank: 71 },
    es: { name: "Spain", capital: "Madrid", coords: [-3.7038, 40.4168], anchor: [-3.7, 40.3], hello: "Hola", icons: ["💃", "🍊"], areaRank: 51 },
    pt: { name: "Portugal", capital: "Lisbon", coords: [-9.1393, 38.7223], anchor: [-8.2, 39.6], hello: "Olá", icons: ["🐟", "☀️"], areaRank: 109 },
    gb: { name: "United Kingdom", capital: "London", coords: [-0.1276, 51.5072], anchor: [-2.4, 54.0], hello: "Hello", icons: ["👑", "🚌"], areaRank: 78 },
    ie: { name: "Ireland", capital: "Dublin", coords: [-6.2603, 53.3498], anchor: [-8.1, 53.2], hello: "Dia dhuit", icons: ["☘️", "🌈"], areaRank: 118 },
    no: { name: "Norway", capital: "Oslo", coords: [10.7522, 59.9139], anchor: [9.0, 61.2], hello: "Hei", icons: ["🏔️", "❄️"], areaRank: 67 },
    fi: { name: "Finland", capital: "Helsinki", coords: [24.9384, 60.1699], anchor: [25.7, 62.5], hello: "Hei", icons: ["🧖", "❄️"], areaRank: 64 },
    dk: { name: "Denmark", capital: "Copenhagen", coords: [12.5683, 55.6761], anchor: [9.8, 56.0], hello: "Hej", icons: ["🧱", "🚲"], areaRank: 131 },
    is: { name: "Iceland", capital: "Reykjavik", coords: [-21.9426, 64.1466], anchor: [-18.5, 65.0], hello: "Halló", icons: ["🌋", "🧊"], areaRank: 106 },
    hu: { name: "Hungary", capital: "Budapest", coords: [19.0402, 47.4979], anchor: [19.5, 47.1], hello: "Szia", icons: ["🌶️", "🎻"], areaRank: 107 },
    ro: { name: "Romania", capital: "Bucharest", coords: [26.1025, 44.4268], anchor: [24.9, 45.8], hello: "Bună", icons: ["🏰", "🐻"], areaRank: 82 },
    bg: { name: "Bulgaria", capital: "Sofia", coords: [23.3219, 42.6977], anchor: [25.4, 42.7], hello: "Zdravey", icons: ["🌹", "🏔️"], areaRank: 103 },
    hr: { name: "Croatia", capital: "Zagreb", coords: [15.9819, 45.815], anchor: [16.1, 45.4], hello: "Bok", icons: ["⛵", "☀️"], areaRank: 125 },
    ba: { name: "Bosnia and Herzegovina", capital: "Sarajevo", coords: [18.4131, 43.8563], anchor: [17.8, 44.2], hello: "Zdravo", icons: ["🏔️", "🌉"], areaRank: 126 },
    me: { name: "Montenegro", capital: "Podgorica", coords: [19.2594, 42.4304], anchor: [19.2, 42.7], hello: "Zdravo", icons: ["⛰️", "🌊"], areaRank: 156 },
    rs: { name: "Serbia", capital: "Belgrade", coords: [20.4489, 44.7866], anchor: [20.9, 44.1], hello: "Zdravo", icons: ["🦅", "🎶"], areaRank: 113 },
    si: { name: "Slovenia", capital: "Ljubljana", coords: [14.5058, 46.0569], anchor: [14.8, 46.1], hello: "Živjo", icons: ["🌲", "🏔️"], areaRank: 151 },
    al: { name: "Albania", capital: "Tirana", coords: [19.8187, 41.3275], anchor: [20.0, 41.1], hello: "Përshëndetje", icons: ["🦅", "🏖️"], areaRank: 142 },
    mk: { name: "North Macedonia", capital: "Skopje", coords: [21.4254, 41.9981], anchor: [21.7, 41.6], hello: "Zdravo", icons: ["☀️", "🍇"], areaRank: 146 },
    cy: { name: "Cyprus", capital: "Nicosia", coords: [33.3823, 35.1856], anchor: [33.4, 35.1], hello: "Yassas", icons: ["☀️", "🫒"], areaRank: 163 },
    mt: { name: "Malta", capital: "Valletta", coords: [14.5146, 35.8989], anchor: [14.5, 35.9], hello: "Bongu", icons: ["⛵", "☀️"], areaRank: 187 },
    by: { name: "Belarus", capital: "Minsk", coords: [27.5615, 53.9006], anchor: [28.0, 53.6], hello: "Pryvitańnie", icons: ["🦬", "🌲"], areaRank: 84 },
    md: { name: "Moldova", capital: "Chișinău", coords: [28.8638, 47.0105], anchor: [28.4, 47.1], hello: "Salut", icons: ["🍇", "🌻"], areaRank: 137 },
    ee: { name: "Estonia", capital: "Tallinn", coords: [24.7536, 59.437], anchor: [25.5, 58.7], hello: "Tere", icons: ["💻", "🌲"], areaRank: 130 },
    lv: { name: "Latvia", capital: "Riga", coords: [24.1052, 56.9496], anchor: [24.6, 56.9], hello: "Sveiki", icons: ["🌲", "🌊"], areaRank: 120 },
    lt: { name: "Lithuania", capital: "Vilnius", coords: [25.2797, 54.6872], anchor: [23.9, 55.2], hello: "Labas", icons: ["🏀", "🌲"], areaRank: 121 },
    pl: { name: "Poland", capital: "Warsaw", coords: [21.0122, 52.2297], anchor: [19.4, 52.1], hello: "Dzień dobry", icons: ["🥟", "🦅"], areaRank: 69 },
    ua: { name: "Ukraine", capital: "Kyiv", coords: [30.5234, 50.4501], anchor: [31.2, 49.1], hello: "Dobryj den", icons: ["🌻", "⛪"], areaRank: 46 },
    gr: { name: "Greece", capital: "Athens", coords: [23.7275, 37.9838], anchor: [22.3, 39.2], hello: "Yassas", icons: ["🏛️", "🫒"], areaRank: 96 },
    se: { name: "Sweden", capital: "Stockholm", coords: [18.0686, 59.3293], anchor: [15.5, 62.3], hello: "Hej", icons: ["👑", "❄️"], areaRank: 55 },
    nl: { name: "Netherlands", capital: "Amsterdam", coords: [4.9041, 52.3676], anchor: [5.5, 52.2], hello: "Goedendag", icons: ["🌷", "🚲"], areaRank: 132 },
    jp: { name: "Japan", capital: "Tokyo", coords: [139.6917, 35.6895], anchor: [138.2, 36.2], hello: "Konnichiwa", icons: ["🗻", "🍣"], areaRank: 61 },
    cn: { name: "China", capital: "Beijing", coords: [116.4074, 39.9042], anchor: [104.0, 35.8], hello: "Nǐ hǎo", icons: ["🐼", "🏮"], areaRank: 3 },
    in: { name: "India", capital: "New Delhi", coords: [77.209, 28.6139], anchor: [78.9, 22.0], hello: "Namaste", icons: ["🐘", "🪷"], areaRank: 7 },
    kr: { name: "South Korea", capital: "Seoul", coords: [126.978, 37.5665], anchor: [127.8, 36.4], hello: "Annyeonghaseyo", icons: ["🎧", "🏯"], areaRank: 108 },
    vn: { name: "Vietnam", capital: "Hanoi", coords: [105.8342, 21.0278], anchor: [106.2, 16.0], hello: "Xin chào", icons: ["🍜", "🛶"], areaRank: 65 },
    th: { name: "Thailand", capital: "Bangkok", coords: [100.5018, 13.7563], anchor: [101.0, 15.2], hello: "Sawatdee", icons: ["🐘", "🍍"], areaRank: 50 },
    tr: { name: "Turkey", capital: "Ankara", coords: [32.8597, 39.9334], anchor: [35.0, 39.1], hello: "Merhaba", icons: ["🧿", "🎈"], areaRank: 36 },
    il: { name: "Israel", capital: "Jerusalem", coords: [35.2137, 31.7683], anchor: [35.0, 31.3], hello: "Shalom", icons: ["🍋", "🏛️"], areaRank: 150 },
    id: { name: "Indonesia", capital: "Jakarta", coords: [106.8456, -6.2088], anchor: [114.0, -2.5], hello: "Selamat siang", icons: ["🌋", "🏝️"], areaRank: 14 },
    sa: { name: "Saudi Arabia", capital: "Riyadh", coords: [46.6753, 24.7136], anchor: [44.8, 24.2], hello: "Marhaban", icons: ["🐪", "🌙"], areaRank: 12 },
    eg: { name: "Egypt", capital: "Cairo", coords: [31.2357, 30.0444], anchor: [30.2, 26.8], hello: "Marhaban", icons: ["🔺", "🐪"], areaRank: 29 },
    ng: { name: "Nigeria", capital: "Abuja", coords: [7.4951, 9.0579], anchor: [8.2, 9.4], hello: "E kaaro", icons: ["🥁", "🦁"], areaRank: 32 },
    za: { name: "South Africa", capital: "Pretoria", coords: [28.2293, -25.7479], anchor: [25.0, -29.5], hello: "Sawubona", icons: ["🐘", "💎"], areaRank: 24 },
    ke: { name: "Kenya", capital: "Nairobi", coords: [36.8219, -1.2921], anchor: [37.9, 0.4], hello: "Jambo", icons: ["🦒", "🦓"], areaRank: 47 },
    ma: { name: "Morocco", capital: "Rabat", coords: [-6.8498, 33.9716], anchor: [-6.8, 31.8], hello: "Salam alaikum", icons: ["🐪", "🫖"], areaRank: 57 },
    et: { name: "Ethiopia", capital: "Addis Ababa", coords: [38.7578, 9.032], anchor: [39.6, 8.8], hello: "Tadiyas", icons: ["☕", "👑"], areaRank: 26 },
    gh: { name: "Ghana", capital: "Accra", coords: [-0.187, 5.6037], anchor: [-1.2, 7.9], hello: "Ete sen", icons: ["🍫", "⭐"], areaRank: 81 },
    dz: { name: "Algeria", capital: "Algiers", coords: [3.0588, 36.7538], anchor: [2.5, 28.2], hello: "Marhaban", icons: ["🏜️", "🕌"], areaRank: 10 },
    sn: { name: "Senegal", capital: "Dakar", coords: [-17.4441, 14.7167], anchor: [-14.6, 14.5], hello: "Nga def", icons: ["🪘", "🐚"], areaRank: 86 },
    mg: { name: "Madagascar", capital: "Antananarivo", coords: [47.5079, -18.8792], anchor: [46.8, -19.2], hello: "Manahoana", icons: ["🦎", "🌴"], areaRank: 46 },
    us: { name: "United States", capital: "Washington, D.C.", coords: [-77.0369, 38.9072], anchor: [-98.5, 39.8], hello: "Hello", icons: ["🗽", "🍔", "🦅"], areaRank: 4 },
    ca: { name: "Canada", capital: "Ottawa", coords: [-75.6972, 45.4215], anchor: [-106.0, 56.5], hello: "Hello", icons: ["🍁", "🏒"], areaRank: 2 },
    mx: { name: "Mexico", capital: "Mexico City", coords: [-99.1332, 19.4326], anchor: [-102.3, 23.6], hello: "Hola", icons: ["🌮", "🌵"], areaRank: 13 },
    br: { name: "Brazil", capital: "Brasília", coords: [-47.8825, -15.7942], anchor: [-53.2, -10.5], hello: "Olá", icons: ["⚽", "🦜"], areaRank: 5 },
    ar: { name: "Argentina", capital: "Buenos Aires", coords: [-58.3816, -34.6037], anchor: [-64.5, -35.0], hello: "Hola", icons: ["💃", "🥩"], areaRank: 8 },
    co: { name: "Colombia", capital: "Bogotá", coords: [-74.0721, 4.711], anchor: [-73.2, 4.0], hello: "Hola", icons: ["☕", "🦋"], areaRank: 25 },
    pe: { name: "Peru", capital: "Lima", coords: [-77.0428, -12.0464], anchor: [-75.3, -9.8], hello: "Hola", icons: ["🦙", "🏔️"], areaRank: 19 },
    cl: { name: "Chile", capital: "Santiago", coords: [-70.6693, -33.4489], anchor: [-71.5, -33.0], hello: "Hola", icons: ["🌋", "⭐"], areaRank: 38 },
    cu: { name: "Cuba", capital: "Havana", coords: [-82.3666, 23.1136], anchor: [-79.5, 21.6], hello: "Hola", icons: ["🎶", "☀️"], areaRank: 105 },
    jm: { name: "Jamaica", capital: "Kingston", coords: [-76.7936, 18.0179], anchor: [-77.3, 18.1], hello: "Wah gwaan", icons: ["🎸", "🥥"], areaRank: 162 },
    au: { name: "Australia", capital: "Canberra", coords: [149.13, -35.2809], anchor: [134.5, -25.3], hello: "G'day", icons: ["🦘", "🐨"], areaRank: 6 },
    nz: { name: "New Zealand", capital: "Wellington", coords: [174.7762, -41.2865], anchor: [172.5, -42.5], hello: "Kia ora", icons: ["🥝", "🐑"], areaRank: 74 },
    fj: { name: "Fiji", capital: "Suva", coords: [178.4419, -18.1416], anchor: [178.0, -17.8], hello: "Bula", icons: ["🌺", "🐚"], areaRank: 155 },
    ws: { name: "Samoa", capital: "Apia", coords: [-171.7514, -13.8507], anchor: [-172.1, -13.8], hello: "Talofa", icons: ["🥥", "🌊"], areaRank: 175 },
    to: { name: "Tonga", capital: "Nuku'alofa", coords: [-175.1982, -21.2114], anchor: [-175.2, -21.1], hello: "Malo e lelei", icons: ["🐋", "👑"], areaRank: 185 },
    vu: { name: "Vanuatu", capital: "Port Vila", coords: [168.3273, -17.7333], anchor: [167.9, -16.5], hello: "Halo", icons: ["🌋", "🏝️"], areaRank: 159 },
    pg: { name: "Papua New Guinea", capital: "Port Moresby", coords: [147.1803, -9.4438], anchor: [145.5, -6.5], hello: "Avuxeni", icons: ["🦜", "⛰️"], areaRank: 53 },
    pw: { name: "Palau", capital: "Ngerulmud", coords: [134.6242, 7.5006], anchor: [134.5, 7.5], hello: "Alii", icons: ["🪼", "🐠"], areaRank: 190 },
    sb: { name: "Solomon Islands", capital: "Honiara", coords: [159.9729, -9.4456], anchor: [160.2, -9.2], hello: "Halo", icons: ["⛵", "🌴"], areaRank: 147 },
    fm: { name: "Micronesia", capital: "Palikir", coords: [158.1611, 6.9248], anchor: [158.2, 6.9], hello: "Kaselehlie", icons: ["🐢", "🌺"], areaRank: 188 },
  };

  const EXTRA_CAPITALS = {
    "643": { capital: "Moscow", coords: [37.6173, 55.7558], anchor: [95.0, 61.5], major: true },
    "268": { capital: "Tbilisi", coords: [44.8271, 41.7151] },
    "051": { capital: "Yerevan", coords: [44.5152, 40.1872] },
    "031": { capital: "Baku", coords: [49.8671, 40.4093] },
    "304": { capital: "Nuuk", coords: [-51.7214, 64.1814] },
    "410": { capital: "Seoul", coords: [126.978, 37.5665] },
    "408": { capital: "Pyongyang", coords: [125.7625, 39.0392] },
    "158": { capital: "Taipei", coords: [121.5654, 25.033] },
    "760": { capital: "Damascus", coords: [36.2765, 33.5138], major: true },
    "368": { capital: "Baghdad", coords: [44.3661, 33.3152], major: true },
    "400": { capital: "Amman", coords: [35.945, 31.9454] },
    "422": { capital: "Beirut", coords: [35.5018, 33.8938] },
    "512": { capital: "Muscat", coords: [58.5453, 23.588] },
    "784": { capital: "Abu Dhabi", coords: [54.3773, 24.4539] },
    "634": { capital: "Doha", coords: [51.531, 25.2854] },
    "414": { capital: "Kuwait City", coords: [47.9774, 29.3759] },
    "048": { capital: "Manama", coords: [50.586, 26.2285] },
    "887": { capital: "Sana'a", coords: [44.2075, 15.3694] },
    "004": { capital: "Kabul", coords: [69.2075, 34.5553] },
    "398": { capital: "Astana", coords: [71.4491, 51.1694] },
    "860": { capital: "Tashkent", coords: [69.2401, 41.2995] },
    "795": { capital: "Ashgabat", coords: [58.3261, 37.9601] },
    "417": { capital: "Bishkek", coords: [74.5698, 42.8746] },
    "762": { capital: "Dushanbe", coords: [68.787, 38.5598] },
    "496": { capital: "Ulaanbaatar", coords: [106.9057, 47.8864] },
    "364": { capital: "Tehran", coords: [51.389, 35.6892] },
    "586": { capital: "Islamabad", coords: [73.0479, 33.6844] },
    "050": { capital: "Dhaka", coords: [90.4125, 23.8103] },
    "524": { capital: "Kathmandu", coords: [85.324, 27.7172] },
    "064": { capital: "Thimphu", coords: [89.6339, 27.4728] },
    "144": { capital: "Sri Jayawardenepura Kotte", coords: [79.9008, 6.9106] },
    "104": { capital: "Naypyidaw", coords: [96.1297, 19.7633] },
    "418": { capital: "Vientiane", coords: [102.6331, 17.9757] },
    "116": { capital: "Phnom Penh", coords: [104.916, 11.5564] },
    "458": { capital: "Kuala Lumpur", coords: [101.6869, 3.139] },
    "702": { capital: "Singapore", coords: [103.8198, 1.3521] },
    "096": { capital: "Bandar Seri Begawan", coords: [114.9398, 4.9031] },
    "608": { capital: "Manila", coords: [120.9842, 14.5995] },
    "626": { capital: "Dili", coords: [125.5603, -8.5569] },
    "024": { capital: "Luanda", coords: [13.2304, -8.8368] },
    "204": { capital: "Porto-Novo", coords: [2.6283, 6.4969] },
    "072": { capital: "Gaborone", coords: [25.9231, -24.6282] },
    "854": { capital: "Ouagadougou", coords: [-1.5197, 12.3714] },
    "108": { capital: "Gitega", coords: [29.9246, -3.4271] },
    "120": { capital: "Yaoundé", coords: [11.5021, 3.848] },
    "140": { capital: "Bangui", coords: [18.5582, 4.3947] },
    "148": { capital: "N'Djamena", coords: [15.0557, 12.1348] },
    "178": { capital: "Brazzaville", coords: [15.2429, -4.2634] },
    "180": { capital: "Kinshasa", coords: [15.2663, -4.4419] },
    "262": { capital: "Djibouti", coords: [43.1456, 11.8251] },
    "226": { capital: "Malabo", coords: [8.7371, 3.7504] },
    "232": { capital: "Asmara", coords: [38.9318, 15.3229] },
    "748": { capital: "Mbabane", coords: [31.1367, -26.3054] },
    "266": { capital: "Libreville", coords: [9.4673, 0.4162] },
    "270": { capital: "Banjul", coords: [-16.578, 13.4549] },
    "324": { capital: "Conakry", coords: [-13.5784, 9.6412] },
    "624": { capital: "Bissau", coords: [-15.5984, 11.8636] },
    "384": { capital: "Yamoussoukro", coords: [-5.2767, 6.8276] },
    "426": { capital: "Maseru", coords: [27.7176, -29.31] },
    "430": { capital: "Monrovia", coords: [-10.6966, 6.2907] },
    "434": { capital: "Tripoli", coords: [13.1913, 32.8872] },
    "454": { capital: "Lilongwe", coords: [33.7872, -13.9626] },
    "466": { capital: "Bamako", coords: [-8.0029, 12.6392] },
    "478": { capital: "Nouakchott", coords: [-15.9582, 18.0735] },
    "508": { capital: "Maputo", coords: [32.5732, -25.9692] },
    "516": { capital: "Windhoek", coords: [17.0658, -22.5609] },
    "562": { capital: "Niamey", coords: [2.1254, 13.5116] },
    "646": { capital: "Kigali", coords: [30.0619, -1.9441] },
    "694": { capital: "Freetown", coords: [-13.2317, 8.4657] },
    "706": { capital: "Mogadishu", coords: [45.3182, 2.0469] },
    "728": { capital: "Juba", coords: [31.5825, 4.8594] },
    "729": { capital: "Khartoum", coords: [32.5599, 15.5007] },
    "834": { capital: "Dodoma", coords: [35.7516, -6.163] },
    "768": { capital: "Lomé", coords: [1.2255, 6.1375] },
    "788": { capital: "Tunis", coords: [10.1815, 36.8065] },
    "800": { capital: "Kampala", coords: [32.5825, 0.3476] },
    "894": { capital: "Lusaka", coords: [28.2833, -15.3875] },
    "716": { capital: "Harare", coords: [31.0492, -17.8252] },
    "032": { capital: "Buenos Aires", coords: [-58.3816, -34.6037] },
    "044": { capital: "Nassau", coords: [-77.3963, 25.0343] },
    "084": { capital: "Belmopan", coords: [-88.7674, 17.251] },
    "068": { capital: "La Paz", coords: [-68.1193, -16.5] },
    "188": { capital: "San José", coords: [-84.0907, 9.9281] },
    "214": { capital: "Santo Domingo", coords: [-69.9312, 18.4861] },
    "218": { capital: "Quito", coords: [-78.4678, -0.1807] },
    "222": { capital: "San Salvador", coords: [-89.2182, 13.6929] },
    "320": { capital: "Guatemala City", coords: [-90.5069, 14.6349] },
    "328": { capital: "Georgetown", coords: [-58.155, 6.8013] },
    "332": { capital: "Port-au-Prince", coords: [-72.3074, 18.5944] },
    "340": { capital: "Tegucigalpa", coords: [-87.1921, 14.0723] },
    "558": { capital: "Managua", coords: [-86.2362, 12.115] },
    "591": { capital: "Panama City", coords: [-79.5199, 8.9824] },
    "600": { capital: "Asunción", coords: [-57.5759, -25.2637] },
    "740": { capital: "Paramaribo", coords: [-55.2038, 5.852] },
    "780": { capital: "Port of Spain", coords: [-61.5089, 10.6549] },
    "858": { capital: "Montevideo", coords: [-56.1645, -34.9011] },
    "862": { capital: "Caracas", coords: [-66.9036, 10.4806] },
  };

  const NUM_TO_ISO2 = {
    "250": "fr", "203": "cz", "703": "sk", "040": "at", "756": "ch", "056": "be",
    "442": "lu", "276": "de", "380": "it", "724": "es", "620": "pt", "826": "gb",
    "372": "ie", "578": "no", "246": "fi", "208": "dk", "352": "is", "348": "hu",
    "642": "ro", "100": "bg", "191": "hr", "070": "ba", "499": "me", "688": "rs",
    "705": "si", "008": "al", "807": "mk", "196": "cy", "470": "mt", "112": "by",
    "498": "md", "233": "ee", "428": "lv", "440": "lt", "616": "pl", "804": "ua",
    "300": "gr", "752": "se", "528": "nl", "392": "jp", "156": "cn", "356": "in",
    "410": "kr", "704": "vn", "764": "th", "792": "tr", "376": "il", "360": "id",
    "682": "sa", "818": "eg", "566": "ng", "710": "za", "404": "ke", "504": "ma",
    "231": "et", "288": "gh", "012": "dz", "686": "sn", "450": "mg", "840": "us",
    "124": "ca", "484": "mx", "076": "br", "032": "ar", "170": "co", "604": "pe",
    "152": "cl", "192": "cu", "388": "jm", "036": "au", "554": "nz", "242": "fj",
    "882": "ws", "776": "to", "548": "vu", "598": "pg", "585": "pw", "090": "sb",
    "583": "fm",
  };

  const PALETTE = [
    "#86efac", "#fde047", "#fdba74", "#93c5fd", "#f9a8d4",
    "#c4b5fd", "#6ee7b7", "#fca5a5", "#67e8f9", "#bef264",
  ];

  let overlayEl = null;
  let featuresCache = null;
  let loadingPromise = null;
  let currentStars = 0;
  let previewStarsOverride = null;
  let selectedId = null;
  let labelRecords = [];
  let iconRecords = [];
  let capitalRecords = [];

  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragOriginX = 0;
  let dragOriginY = 0;
  let didDrag = false;

  function getD3Geo() {
    if (window.d3 && typeof window.d3.geoNaturalEarth1 === "function") return window.d3;
    if (window.d3Geo && typeof window.d3Geo.geoNaturalEarth1 === "function") return window.d3Geo;
    return null;
  }

  function loadScriptFromUrls(urls, globalCheck) {
    if (globalCheck()) return Promise.resolve(true);
    return urls.reduce(
      (chain, src) =>
        chain.then((ok) => {
          if (ok || globalCheck()) return true;
          return new Promise((resolve) => {
            const existing = document.querySelector(`script[src="${src}"]`);
            if (existing) {
              if (globalCheck()) return resolve(true);
              existing.addEventListener("load", () => resolve(globalCheck()), { once: true });
              existing.addEventListener("error", () => resolve(false), { once: true });
              return;
            }
            const s = document.createElement("script");
            s.src = src;
            s.async = true;
            s.crossOrigin = "anonymous";
            s.onload = () => resolve(globalCheck());
            s.onerror = () => resolve(false);
            document.head.appendChild(s);
          });
        }),
      Promise.resolve(false)
    );
  }

  async function fetchJsonFromUrls(urls) {
    let lastErr = null;
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error("Failed to fetch map JSON");
  }

  function sanitizeRingAntimeridian(ring) {
    if (!Array.isArray(ring) || ring.length < 3) return [];
    const cleaned = [];
    for (let i = 0; i < ring.length; i++) {
      const pt = ring[i];
      const prev = cleaned[cleaned.length - 1];
      if (prev && Math.abs(pt[0] - prev[0]) > 180) continue;
      cleaned.push(pt);
    }
    if (cleaned.length < 3) return [];
    const first = cleaned[0];
    const last = cleaned[cleaned.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) cleaned.push([first[0], first[1]]);
    return cleaned;
  }

  function sanitizeGeometry(geometry) {
    if (!geometry) return null;
    if (geometry.type === "Polygon") {
      const rings = geometry.coordinates.map(sanitizeRingAntimeridian).filter((r) => r.length >= 4);
      return rings.length ? { type: "Polygon", coordinates: rings } : null;
    }
    if (geometry.type === "MultiPolygon") {
      const polys = geometry.coordinates
        .map((poly) => {
          const rings = poly.map(sanitizeRingAntimeridian).filter((r) => r.length >= 4);
          return rings.length ? rings : null;
        })
        .filter(Boolean);
      return polys.length ? { type: "MultiPolygon", coordinates: polys } : null;
    }
    return geometry;
  }

  function decodeTopoFallback(topology, obj) {
    const scale = topology.transform?.scale || [1, 1];
    const translate = topology.transform?.translate || [0, 0];

    const decodeArc = (arcIndex) => {
      const reversed = arcIndex < 0;
      const idx = reversed ? ~arcIndex : arcIndex;
      const arc = topology.arcs[idx] || [];
      let x = 0;
      let y = 0;
      const pts = arc.map(([dx, dy]) => {
        x += dx;
        y += dy;
        return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
      });
      return reversed ? pts.reverse() : pts;
    };

    const decodeRing = (ring) => {
      const coords = [];
      for (const arcIdx of ring) {
        const pts = decodeArc(arcIdx);
        for (let i = 0; i < pts.length; i++) {
          if (coords.length > 0 && i === 0) continue;
          coords.push(pts[i]);
        }
      }
      return coords;
    };

    const features = (obj.geometries || []).map((geom) => {
      let geometry = null;
      if (geom.type === "Polygon") {
        geometry = { type: "Polygon", coordinates: geom.arcs.map(decodeRing) };
      } else if (geom.type === "MultiPolygon") {
        geometry = {
          type: "MultiPolygon",
          coordinates: geom.arcs.map((poly) => poly.map(decodeRing)),
        };
      }
      return { type: "Feature", id: geom.id, properties: geom.properties || {}, geometry };
    });

    return { type: "FeatureCollection", features };
  }

  function splitAntimeridianRing(ring) {
    if (!ring.length) return [];
    const segments = [[]];
    for (let i = 0; i < ring.length; i++) {
      const pt = ring[i];
      const prev = ring[i - 1];
      if (prev && Math.abs(pt[0] - prev[0]) > 180) segments.push([]);
      segments[segments.length - 1].push(pt);
    }
    return segments.filter((seg) => seg.length >= 2);
  }

  function buildFallbackPathAndBounds(geometry, width, height) {
    const pad = 20;
    const scale = Math.min((width - pad * 2) / 360, (height - pad * 2) / 180);
    const offsetX = (width - 360 * scale) / 2;
    const offsetY = (height - 180 * scale) / 2;

    const project = ([lon, lat]) => [offsetX + (lon + 180) * scale, offsetY + (90 - lat) * scale];
    const polygons =
      geometry.type === "Polygon"
        ? [geometry.coordinates]
        : geometry.type === "MultiPolygon"
          ? geometry.coordinates
          : [];

    let d = "";
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const poly of polygons) {
      for (const ring of poly) {
        const segs = splitAntimeridianRing(ring);
        for (const seg of segs) {
          seg.forEach((pt, idx) => {
            const [x, y] = project(pt);
            d += `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          });
          d += "Z";
        }
      }
    }

    const bounds = Number.isFinite(minX) ? [[minX, minY], [maxX, maxY]] : null;
    return { d, bounds };
  }

  function getProjectedPolygons(geometry, projection) {
    if (!geometry) return [];
    const rawPolys =
      geometry.type === "Polygon"
        ? [geometry.coordinates]
        : geometry.type === "MultiPolygon"
          ? geometry.coordinates
          : [];

    return rawPolys
      .map((poly) =>
        poly
          .map((ring) => {
            const pts = [];
            for (const coord of ring) {
              const p = projection ? projection(coord) : [
                20 + ((coord[0] + 180) / 360) * (SVG_W - 40),
                20 + ((90 - coord[1]) / 180) * (SVG_H - 40),
              ];
              if (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) {
                pts.push(p);
              }
            }
            return pts.length >= 3 ? pts : null;
          })
          .filter(Boolean)
      )
      .filter((poly) => poly.length > 0);
  }

  function pointInRing2D(x, y, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0];
      const yi = ring[i][1];
      const xj = ring[j][0];
      const yj = ring[j][1];
      const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function pointInPolygons2D(x, y, polygons) {
    for (const poly of polygons) {
      if (!pointInRing2D(x, y, poly[0])) continue;
      let inHole = false;
      for (let h = 1; h < poly.length; h++) {
        if (pointInRing2D(x, y, poly[h])) {
          inHole = true;
          break;
        }
      }
      if (!inHole) return true;
    }
    return false;
  }

  function snapProjectedCapitalToCountry(pt, polygons, bounds) {
    if (!pt || !polygons.length) return pt;
    if (pointInPolygons2D(pt[0], pt[1], polygons)) return pt;

    const radii = [1.5, 3, 5, 8, 12, 18, 26, 38];
    let bestPt = null;
    let bestDist = Infinity;

    for (const r of radii) {
      const steps = Math.max(12, Math.round(r * 6));
      for (let s = 0; s < steps; s++) {
        const ang = (s / steps) * Math.PI * 2;
        const cx = pt[0] + Math.cos(ang) * r;
        const cy = pt[1] + Math.sin(ang) * r;
        if (pointInPolygons2D(cx, cy, polygons)) {
          const d = Math.hypot(cx - pt[0], cy - pt[1]);
          if (d < bestDist) {
            bestDist = d;
            bestPt = [cx, cy];
          }
        }
      }
      if (bestPt) return bestPt;
    }

    let largestPoly = polygons[0];
    let largestArea = -1;
    for (const poly of polygons) {
      const ring = poly[0];
      let area = 0;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        area += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
      }
      area = Math.abs(area) * 0.5;
      if (area > largestArea) {
        largestArea = area;
        largestPoly = poly;
      }
    }

    const ring = largestPoly[0];
    let sx = 0;
    let sy = 0;
    for (const [x, y] of ring) {
      sx += x;
      sy += y;
    }
    const centroid = [sx / ring.length, sy / ring.length];
    if (pointInPolygons2D(centroid[0], centroid[1], polygons)) return centroid;

    if (bounds) {
      return [(bounds[0][0] + bounds[1][0]) / 2, (bounds[0][1] + bounds[1][1]) / 2];
    }
    return pt;
  }

  function boxesOverlap(a, b, padX = 0.6, padY = 0.35) {
    return !(
      a.x2 + padX < b.x1 ||
      a.x1 - padX > b.x2 ||
      a.y2 + padY < b.y1 ||
      a.y1 - padY > b.y2
    );
  }

  async function ensureWorldFeatures() {
    if (featuresCache) return featuresCache;
    if (loadingPromise) return loadingPromise;

    loadingPromise = (async () => {
      await loadScriptFromUrls(TOPOJSON_LIB_URLS, () => Boolean(window.topojson));
      await loadScriptFromUrls(D3_ARRAY_LIB_URLS, () => Boolean(window.d3 && window.d3.Adder));
      await loadScriptFromUrls(D3_GEO_LIB_URLS, () => Boolean(getD3Geo()));

      const topo = await fetchJsonFromUrls(TOPO_URLS);
      const countriesObj = topo.objects?.countries;
      if (!countriesObj) throw new Error("Missing countries object in TopoJSON");

      const geo =
        window.topojson && typeof window.topojson.feature === "function"
          ? window.topojson.feature(topo, countriesObj)
          : decodeTopoFallback(topo, countriesObj);

      const list = (geo.features || [])
        .filter((f) => f.geometry && String(f.id) !== "010")
        .map((f, idx) => {
          const numId = String(f.id ?? idx).padStart(3, "0");
          const cleanGeom = sanitizeGeometry(f.geometry) || f.geometry;
          const cleanFeature = { ...f, geometry: cleanGeom };
          const iso2 = NUM_TO_ISO2[numId] || null;
          const meta = iso2 ? COUNTRY_META[iso2] : null;
          const extraCap = EXTRA_CAPITALS[numId] || null;
          const name = meta?.name || f.properties?.name || `Country #${numId}`;
          const capital = meta?.capital || extraCap?.capital || f.properties?.capital || `Capital of ${name}`;
          return {
            uid: iso2 || `num-${numId}`,
            iso2,
            name,
            feature: cleanFeature,
            color: PALETTE[idx % PALETTE.length],
            icons: meta?.icons || ["🌍"],
            capital,
            capitalCoords: meta?.coords || extraCap?.coords || null,
            anchorCoords: meta?.anchor || extraCap?.anchor || null,
            majorCapital: Boolean(meta || extraCap?.major),
            areaRank: meta?.areaRank ?? 120 + idx,
            hello: meta?.hello || null,
            priority: meta ? 0 : 1,
          };
        });

      list.sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name));
      featuresCache = list;
      return list;
    })().catch((err) => {
      loadingPromise = null;
      throw err;
    });

    return loadingPromise;
  }

  function injectStyles() {
    if (document.getElementById("world-map-styles")) return;
    const style = document.createElement("style");
    style.id = "world-map-styles";
    style.textContent = `
      #world-map-overlay {
        position: fixed;
        inset: 0;
        z-index: 9999;
        display: none;
        align-items: center;
        justify-content: center;
        background: rgba(6, 12, 24, 0.86);
        backdrop-filter: blur(6px);
        padding: 14px;
        font-family: "Trebuchet MS", system-ui, sans-serif;
      }
      #world-map-overlay.is-open { display: flex; }
      .wm-card {
        width: min(1220px, 98vw);
        max-height: 95vh;
        background: #fffbeb;
        color: #0f172a;
        border: 4px solid #1e293b;
        border-radius: 22px;
        box-shadow: 0 22px 55px rgba(0,0,0,0.55);
        padding: 14px 18px 18px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .wm-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .wm-title { margin: 0; font-size: 22px; font-weight: 900; }
      .wm-stats { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-weight: 800; font-size: 13px; }
      .wm-pill { background: #fff; border: 2px solid #1e293b; border-radius: 999px; padding: 4px 12px; }
      .wm-zoom-controls { display: inline-flex; align-items: center; gap: 4px; }
      .wm-btn {
        background: #fff; color: #0f172a; border: 2px solid #1e293b;
        border-radius: 8px; padding: 4px 10px; font-weight: 900; cursor: pointer;
      }
      .wm-btn:hover { background: #e2e8f0; }
      .wm-close {
        background: #ef4444; color: #fff; border: 2px solid #1e293b;
        border-radius: 10px; padding: 5px 12px; font-weight: 900; cursor: pointer;
      }
      .wm-map-wrap {
        position: relative;
        background: #b7e2ff;
        border: 3px solid #1e293b;
        border-radius: 16px;
        overflow: hidden;
        cursor: grab;
        user-select: none;
      }
      .wm-map-wrap.is-dragging { cursor: grabbing; }
      .wm-map-svg { width: 100%; height: auto; display: block; }
      .wm-shape {
        stroke: #1e293b;
        stroke-width: 0.65;
        stroke-linejoin: round;
        cursor: pointer;
        transition: filter 0.12s ease;
      }
      .wm-shape:hover { filter: brightness(1.08); }
      .wm-shape.is-locked { fill: #cbd5e1; }
      .wm-shape.is-selected { stroke: #0f172a; stroke-width: 2.2; }
      .wm-country-label {
        font-weight: 800;
        fill: #0f172a;
        paint-order: stroke;
        stroke: rgba(255, 255, 255, 0.92);
        stroke-linejoin: round;
        pointer-events: none;
      }
      .wm-icon-label { pointer-events: none; }
      .wm-capital-dot {
        fill: #dc2626;
        stroke: #ffffff;
        stroke-linejoin: round;
        pointer-events: none;
      }
      .wm-capital-label {
        font-weight: 800;
        fill: #7f1d1d;
        paint-order: stroke;
        stroke: rgba(255, 255, 255, 0.96);
        stroke-linejoin: round;
        pointer-events: none;
      }
      .wm-footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        background: #fff;
        border: 2.5px solid #1e293b;
        border-radius: 12px;
        padding: 9px 14px;
      }
      .wm-info { font-size: 13.5px; font-weight: 800; }
      .wm-preview { display: none; align-items: center; gap: 8px; font-size: 12px; font-weight: 800; }
      .wm-preview.is-visible { display: flex; }
      .wm-preview input { width: 200px; }
    `;
    document.head.appendChild(style);
  }

  function applyTransform() {
    if (!overlayEl) return;
    const viewport = overlayEl.querySelector("#wm-viewport");
    const zoomLabel = overlayEl.querySelector("#wm-zoom-label");
    if (viewport) {
      viewport.setAttribute(
        "transform",
        `translate(${panX.toFixed(1)}, ${panY.toFixed(1)}) scale(${zoom.toFixed(4)})`
      );
    }
    if (zoomLabel) zoomLabel.textContent = `${Math.round(zoom * 100)}%`;

    const invZoom = 1 / zoom;
    const labelFactor = Math.pow(invZoom, 0.62);
    const iconFactor = Math.pow(invZoom, 0.64);
    const capFactor = Math.pow(invZoom, 0.66);

    const dotR = Math.max(0.1, Math.min(2.2, 1.35 * Math.pow(invZoom, 0.65)));
    const dotStroke = Math.max(0.04, Math.min(0.9, 0.55 * Math.pow(invZoom, 0.7)));

    overlayEl.querySelectorAll(".wm-shape:not(.is-selected)").forEach((el) => {
      el.setAttribute("stroke-width", Math.max(0.03, 0.65 * Math.pow(invZoom, 0.65)).toFixed(3));
    });
    overlayEl.querySelectorAll(".wm-capital-dot").forEach((el) => {
      el.setAttribute("r", dotR.toFixed(3));
      el.setAttribute("stroke-width", dotStroke.toFixed(3));
    });

    const placedBoxes = [];

    const sortedLabels = [...labelRecords].sort((a, b) => {
      if (a.uid === selectedId && b.uid !== selectedId) return -1;
      if (b.uid === selectedId && a.uid !== selectedId) return 1;
      return b.areaScore - a.areaScore;
    });

    for (const rec of sortedLabels) {
      const size = Math.max(0.9, Math.min(rec.maxSize, rec.baseSize * labelFactor));
      rec.currentSize = size;
      const y = rec.cy + rec.offsetRatio * size;
      const estW = rec.text.length * size * 0.52;
      const estH = size * 1.05;
      const box = { x1: rec.cx - estW / 2, x2: rec.cx + estW / 2, y1: y - estH / 2, y2: y + estH / 2 };

      const collides =
        rec.uid !== selectedId &&
        zoom < 10 &&
        placedBoxes.some((p) => boxesOverlap(box, p, 0.9, 0.45));

      if (collides) {
        rec.el.style.display = "none";
      } else {
        rec.el.style.display = "";
        rec.el.setAttribute("font-size", size.toFixed(3));
        rec.el.setAttribute("stroke-width", Math.max(0.18, size * 0.24).toFixed(3));
        rec.el.setAttribute("y", y.toFixed(2));
        rec.currentBox = box;
        placedBoxes.push(box);
      }
    }

    for (const rec of iconRecords) {
      const countrySize = rec.countryRec ? rec.countryRec.currentSize : 4.5;
      const size = Math.max(1.1, Math.min(rec.maxSize, countrySize * 1.05, rec.baseSize * iconFactor));
      rec.currentSize = size;

      const countryBox = rec.countryRec?.currentBox;
      let y = countryBox
        ? countryBox.y1 - size * 0.58 - Math.max(0.4, size * 0.14)
        : rec.cy - size * 0.78;

      if (rec.minY !== null && y - size * 0.5 < rec.minY) {
        y = rec.minY + size * 0.5;
      }

      const estW = rec.iconCount * size * 0.92;
      const estH = size * 0.98;
      const box = { x1: rec.cx - estW / 2, x2: rec.cx + estW / 2, y1: y - estH / 2, y2: y + estH / 2 };

      rec.el.style.display = "";
      rec.el.setAttribute("font-size", size.toFixed(3));
      rec.el.setAttribute("y", y.toFixed(2));
      rec.currentBox = box;
      placedBoxes.push(box);
    }

    const sortedCaps = [...capitalRecords].sort((a, b) => {
      if (a.uid === selectedId && b.uid !== selectedId) return -1;
      if (b.uid === selectedId && a.uid !== selectedId) return 1;
      return b.areaScore - a.areaScore;
    });

    for (const rec of sortedCaps) {
      const isSelected = rec.uid === selectedId;
      const show = isSelected || zoom >= rec.minZoom;
      if (!show) {
        rec.el.style.display = "none";
        continue;
      }

      const countrySize = rec.countryRec ? rec.countryRec.currentSize : 4.5;
      const iconSize = rec.iconRec ? rec.iconRec.currentSize : countrySize;
      const capCeiling = Math.min(rec.maxSize, countrySize * 0.7, iconSize * 0.75);
      const size = Math.max(0.65, Math.min(capCeiling, rec.baseSize * capFactor));

      const gapX = Math.max(0.3, dotR + size * 0.42);
      const tx = rec.px + gapX;
      const ty = rec.py;

      const estW = rec.text.length * size * 0.52;
      const estH = size * 1.05;
      const box = { x1: tx, x2: tx + estW, y1: ty - estH / 2, y2: ty + estH / 2 };

      const collides =
        !isSelected &&
        zoom < 10 &&
        placedBoxes.some((p) => boxesOverlap(box, p, 0.7, 0.4));

      if (collides) {
        rec.el.style.display = "none";
      } else {
        rec.el.style.display = "";
        rec.el.setAttribute("x", tx.toFixed(2));
        rec.el.setAttribute("y", ty.toFixed(2));
        rec.el.setAttribute("font-size", size.toFixed(3));
        rec.el.setAttribute("stroke-width", Math.max(0.14, size * 0.26).toFixed(3));
        placedBoxes.push(box);
      }
    }
  }

  function setZoom(nextZoom, anchorX = SVG_W / 2, anchorY = SVG_H / 2) {
    const clamped = Math.min(MAX_ZOOM, Math.max(1, nextZoom));
    const ratio = clamped / zoom;
    panX = anchorX - (anchorX - panX) * ratio;
    panY = anchorY - (anchorY - panY) * ratio;
    zoom = clamped;
    if (zoom === 1) {
      panX = 0;
      panY = 0;
    }
    applyTransform();
  }

  function resetZoom() {
    zoom = 1;
    panX = 0;
    panY = 0;
    applyTransform();
  }

  async function resolvePlayerStars() {
    if (typeof previewStarsOverride === "number") {
      return Math.min(MAX_STARS, Math.max(0, Math.floor(previewStarsOverride)));
    }

    const client = window.leaderboardClient;
    try {
      if (client && typeof client.getLeaderboardTotalStars === "function") {
        const lbStars = await client.getLeaderboardTotalStars();
        if (lbStars !== null && lbStars !== undefined && Number.isFinite(Number(lbStars))) {
          const clamped = Math.min(MAX_STARS, Math.max(0, Math.floor(Number(lbStars))));
          localStorage.setItem("quiz_leaderboard_points", String(clamped));
          return clamped;
        }
      }

      if (client && typeof client.getAllModesMasteryTotalStars === "function") {
        const total = await client.getAllModesMasteryTotalStars();
        if (Number.isFinite(Number(total))) {
          return Math.min(MAX_STARS, Math.max(0, Math.floor(Number(total))));
        }
      }
    } catch (_) {
      // fallback below
    }

    const saved = Number(
      localStorage.getItem("quiz_leaderboard_points") ||
        localStorage.getItem("quiz_total_stars") ||
        "0"
    );
    return Number.isFinite(saved) ? Math.min(MAX_STARS, Math.max(0, saved)) : 0;
  }

  function bindDemoShortcut() {
    if (window.__wmDemoShortcutBound) return;
    window.__wmDemoShortcutBound = true;

    window.addEventListener("keydown", async (e) => {
      const target = e.target;
      const isTyping =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isTyping) return;

      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === "KeyM") {
        e.preventDefault();
        previewStarsOverride = previewStarsOverride === null ? MAX_STARS : null;

        if (!overlayEl?.classList.contains("is-open")) {
          await open();
        } else {
          const stars = await resolvePlayerStars();
          await render(stars);
        }
      }
    });
  }

  function ensureOverlay() {
    bindDemoShortcut();
    if (overlayEl) return overlayEl;
    injectStyles();

    overlayEl = document.createElement("div");
    overlayEl.id = "world-map-overlay";
    overlayEl.innerHTML = `
      <div class="wm-card" role="dialog" aria-label="World Map">
        <div class="wm-header">
          <h2 class="wm-title">WORLD MAP</h2>
          <div class="wm-stats">
            <span class="wm-pill" id="wm-stars">★ 0 / ${MAX_STARS}</span>
            <span class="wm-pill" id="wm-unlocked">Unlocked: 0 / 0</span>
            <div class="wm-zoom-controls">
              <button type="button" class="wm-btn" id="wm-zoom-out" title="Zoom out">−</button>
              <span class="wm-pill" id="wm-zoom-label">100%</span>
              <button type="button" class="wm-btn" id="wm-zoom-in" title="Zoom in">+</button>
              <button type="button" class="wm-btn" id="wm-zoom-reset" title="Reset view">Reset</button>
            </div>
            <button type="button" class="wm-close" id="wm-close">✕ Close</button>
          </div>
        </div>
        <div class="wm-map-wrap" id="wm-map-wrap">
          <svg class="wm-map-svg" id="wm-svg" viewBox="0 0 ${SVG_W} ${SVG_H}"></svg>
        </div>
        <div class="wm-footer">
          <div class="wm-info" id="wm-info">Loading world boundaries...</div>
          <div class="wm-preview" id="wm-preview">
            <label for="wm-slider">Demo stars (3★ = 1 country, ${MAX_STARS}★ = all):</label>
            <input id="wm-slider" type="range" min="0" max="${MAX_STARS}" value="0" />
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(overlayEl);

    overlayEl.querySelector("#wm-close").addEventListener("click", () => close());
    overlayEl.addEventListener("click", (e) => {
      if (e.target === overlayEl) close();
    });

    overlayEl.querySelector("#wm-zoom-in").addEventListener("click", () => setZoom(zoom * 1.45));
    overlayEl.querySelector("#wm-zoom-out").addEventListener("click", () => setZoom(zoom / 1.45));
    overlayEl.querySelector("#wm-zoom-reset").addEventListener("click", () => resetZoom());

    const wrap = overlayEl.querySelector("#wm-map-wrap");
    const svg = overlayEl.querySelector("#wm-svg");

    wrap.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const rect = svg.getBoundingClientRect();
        const ax = ((e.clientX - rect.left) / rect.width) * SVG_W;
        const ay = ((e.clientY - rect.top) / rect.height) * SVG_H;
        setZoom(zoom * (e.deltaY < 0 ? 1.28 : 1 / 1.28), ax, ay);
      },
      { passive: false }
    );

    wrap.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      isDragging = true;
      didDrag = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragOriginX = panX;
      dragOriginY = panY;
      wrap.classList.add("is-dragging");
    });

    window.addEventListener("mousemove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (Math.hypot(dx, dy) > 4) didDrag = true;
      const rect = svg.getBoundingClientRect();
      panX = dragOriginX + (dx / rect.width) * SVG_W;
      panY = dragOriginY + (dy / rect.height) * SVG_H;
      applyTransform();
    });

    window.addEventListener("mouseup", () => {
      if (!isDragging) return;
      isDragging = false;
      wrap.classList.remove("is-dragging");
    });

    const slider = overlayEl.querySelector("#wm-slider");
    slider.addEventListener("input", () => {
      if (typeof previewStarsOverride !== "number") return;
      previewStarsOverride = Number(slider.value);
      void render(Number(slider.value));
    });

    return overlayEl;
  }

  function projectLonLat(projection, coords) {
    if (projection) return projection(coords);
    return [
      20 + ((coords[0] + 180) / 360) * (SVG_W - 40),
      20 + ((90 - coords[1]) / 180) * (SVG_H - 40),
    ];
  }

  async function render(stars) {
    currentStars = Math.min(MAX_STARS, Math.max(0, Math.floor(Number(stars) || 0)));
    const el = ensureOverlay();
    const svg = el.querySelector("#wm-svg");
    const infoEl = el.querySelector("#wm-info");

    let countries;
    try {
      countries = await ensureWorldFeatures();
    } catch (err) {
      infoEl.textContent = `Failed to load map data (${err.message}).`;
      return;
    }

    const total = countries.length;
    const unlockedCount =
      currentStars >= MAX_STARS
        ? total
        : Math.min(total, Math.floor(currentStars / STARS_PER_COUNTRY));

    const isDemo = typeof previewStarsOverride === "number";
    const previewEl = el.querySelector("#wm-preview");
    const slider = el.querySelector("#wm-slider");
    previewEl.classList.toggle("is-visible", isDemo);
    slider.max = String(MAX_STARS);
    slider.value = String(currentStars);

    el.querySelector("#wm-stars").textContent = `★ ${currentStars} / ${MAX_STARS}${isDemo ? " [DEMO]" : ""}`;
    el.querySelector("#wm-unlocked").textContent = `Unlocked: ${unlockedCount} / ${total}`;

    const d3GeoLib = getD3Geo();
    const projection = d3GeoLib
      ? d3GeoLib
          .geoNaturalEarth1()
          .precision(0.35)
          .fitExtent(
            [
              [18, 18],
              [SVG_W - 18, SVG_H - 18],
            ],
            {
              type: "FeatureCollection",
              features: countries.map((c) => c.feature),
            }
          )
      : null;
    const pathGen = projection && d3GeoLib ? d3GeoLib.geoPath(projection) : null;

    const ns = "http://www.w3.org/2000/svg";
    svg.innerHTML = "";
    labelRecords = [];
    iconRecords = [];
    capitalRecords = [];

    const bg = document.createElementNS(ns, "rect");
    bg.setAttribute("x", "0");
    bg.setAttribute("y", "0");
    bg.setAttribute("width", String(SVG_W));
    bg.setAttribute("height", String(SVG_H));
    bg.setAttribute("fill", "#b7e2ff");
    svg.appendChild(bg);

    const viewport = document.createElementNS(ns, "g");
    viewport.setAttribute("id", "wm-viewport");

    const shapesGroup = document.createElementNS(ns, "g");
    const labelsGroup = document.createElementNS(ns, "g");
    const capitalsGroup = document.createElementNS(ns, "g");

    countries.forEach((c, idx) => {
      const fallback = !pathGen ? buildFallbackPathAndBounds(c.feature.geometry, SVG_W, SVG_H) : null;
      const d = pathGen ? pathGen(c.feature) : fallback?.d;
      if (!d) return;

      const bounds = pathGen ? pathGen.bounds(c.feature) : fallback?.bounds;
      const unlocked = idx < unlockedCount;
      const unlockStar = Math.min(MAX_STARS, idx * STARS_PER_COUNTRY + 1);

      const pathEl = document.createElementNS(ns, "path");
      pathEl.setAttribute("d", d);
      pathEl.setAttribute("fill", unlocked ? c.color : "#cbd5e1");
      pathEl.setAttribute(
        "class",
        `wm-shape ${unlocked ? "" : "is-locked"} ${selectedId === c.uid ? "is-selected" : ""}`
      );
      pathEl.addEventListener("click", () => {
        if (didDrag) return;
        selectedId = c.uid;
        svg.querySelectorAll(".wm-shape.is-selected").forEach((node) => {
          node.classList.remove("is-selected");
        });
        pathEl.classList.add("is-selected");

        if (!unlocked) {
          infoEl.textContent = `🔒 ${c.name} — Capital: ${c.capital} (unlocks at ★ ${unlockStar}, 3★ = 1 country, ${MAX_STARS}★ = all)`;
        } else {
          infoEl.textContent = `${c.icons.join(" ")} ${c.name} — Capital: ${c.capital}${c.hello ? `, Greeting: "${c.hello}"` : ""}`;
        }
        applyTransform();
      });
      shapesGroup.appendChild(pathEl);

      let boxW = 24;
      let boxH = 16;
      let areaScore = Math.sqrt(boxW * boxH);
      let baseNameSize = 4.5;
      let baseIconSize = 6.0;
      let countryRec = null;
      let iconRec = null;

      if (Array.isArray(bounds) && bounds.length === 2) {
        const [[x0, y0], [x1, y1]] = bounds;
        boxW = Math.max(4, x1 - x0);
        boxH = Math.max(4, y1 - y0);
        areaScore = Math.sqrt(boxW * boxH);
        const anchorPt = c.anchorCoords
          ? projectLonLat(projection, c.anchorCoords)
          : [(x0 + x1) / 2, (y0 + y1) / 2];

        const cx = Number.isFinite(anchorPt?.[0]) ? anchorPt[0] : (x0 + x1) / 2;
        const cy = Number.isFinite(anchorPt?.[1]) ? anchorPt[1] : (y0 + y1) / 2;

        const maxNameByWidth = (boxW * 1.1) / Math.max(3, c.name.length * 0.52);
        const maxNameByHeight = unlocked && c.iso2 ? boxH * 0.36 : boxH * 0.52;
        baseNameSize = Math.max(2.6, Math.min(20, maxNameByWidth, maxNameByHeight));

        if (boxW >= 8 && boxH >= 4) {
          const offsetRatio = unlocked && c.iso2 ? 0.65 : 0;
          const nameEl = document.createElementNS(ns, "text");
          nameEl.setAttribute("x", cx.toFixed(1));
          nameEl.setAttribute("y", (cy + offsetRatio * baseNameSize).toFixed(1));
          nameEl.setAttribute("text-anchor", "middle");
          nameEl.setAttribute("dominant-baseline", "central");
          nameEl.setAttribute("class", "wm-country-label");
          nameEl.textContent = c.name;
          labelsGroup.appendChild(nameEl);

          countryRec = {
            uid: c.uid,
            el: nameEl,
            text: c.name,
            cx,
            cy,
            offsetRatio,
            areaScore,
            baseSize: baseNameSize,
            currentSize: baseNameSize,
            currentBox: null,
            maxSize: Math.max(6.5, Math.min(28, boxH * 0.72)),
          };
          labelRecords.push(countryRec);
        }

        if (unlocked && c.iso2) {
          const iconCount = Math.min(c.icons.length, 2);
          const iconText = c.icons.slice(0, iconCount).join("");
          baseIconSize = Math.max(
            3.8,
            Math.min(22, boxH * 0.42, (boxW * 0.88) / Math.max(1, iconCount * 0.92))
          );
          const iconEl = document.createElementNS(ns, "text");
          iconEl.setAttribute("x", cx.toFixed(1));
          iconEl.setAttribute("y", (cy - baseIconSize * 0.82).toFixed(1));
          iconEl.setAttribute("text-anchor", "middle");
          iconEl.setAttribute("dominant-baseline", "central");
          iconEl.setAttribute("class", "wm-icon-label");
          iconEl.textContent = iconText;
          labelsGroup.appendChild(iconEl);

          iconRec = {
            uid: c.uid,
            el: iconEl,
            cx,
            cy,
            minY: y0,
            iconCount,
            areaScore,
            countryRec,
            baseSize: baseIconSize,
            currentSize: baseIconSize,
            currentBox: null,
            maxSize: Math.max(7.5, Math.min(28, boxH * 0.68)),
          };
          iconRecords.push(iconRec);
        }
      }

      if (c.capitalCoords && c.capital) {
        const rawPt = projectLonLat(projection, c.capitalCoords);
        if (Array.isArray(rawPt) && Number.isFinite(rawPt[0]) && Number.isFinite(rawPt[1])) {
          const polygons = getProjectedPolygons(c.feature.geometry, projection);
          const pt = snapProjectedCapitalToCountry(rawPt, polygons, bounds);

          const dot = document.createElementNS(ns, "circle");
          dot.setAttribute("cx", pt[0].toFixed(1));
          dot.setAttribute("cy", pt[1].toFixed(1));
          dot.setAttribute("r", "1.35");
          dot.setAttribute("class", "wm-capital-dot");
          capitalsGroup.appendChild(dot);

          const capBaseSize = Math.max(
            1.6,
            Math.min(
              areaScore * 0.085,
              baseNameSize * 0.68,
              (unlocked && c.iso2 ? baseIconSize : baseNameSize) * 0.74
            )
          );
          const capMaxSize = Math.max(3.5, Math.min(11.5, boxH * 0.26));

          const capText = document.createElementNS(ns, "text");
          capText.setAttribute("x", (pt[0] + 2.2).toFixed(1));
          capText.setAttribute("y", pt[1].toFixed(1));
          capText.setAttribute("dominant-baseline", "central");
          capText.setAttribute("class", "wm-capital-label");
          capText.textContent = c.capital;
          capitalsGroup.appendChild(capText);

          capitalRecords.push({
            uid: c.uid,
            el: capText,
            text: c.capital,
            px: pt[0],
            py: pt[1],
            major: c.majorCapital,
            areaScore,
            baseSize: capBaseSize,
            maxSize: capMaxSize,
            countryRec,
            iconRec,
            minZoom: areaScore >= 28 ? 1.0 : c.majorCapital ? 1.6 : 2.5,
          });
        }
      }
    });

    viewport.appendChild(shapesGroup);
    viewport.appendChild(labelsGroup);
    viewport.appendChild(capitalsGroup);
    svg.appendChild(viewport);

    applyTransform();

    if (!selectedId) {
      infoEl.textContent = `3★ = 1 country, ${MAX_STARS}★ = all countries. Scroll up to 3000% to zoom, drag to pan.`;
    }
  }

  async function open() {
    ensureOverlay();
    overlayEl.classList.add("is-open");
    const stars = await resolvePlayerStars();
    await render(stars);
  }

  function close() {
    if (!overlayEl) return;
    overlayEl.classList.remove("is-open");
  }

  async function refreshStars() {
    if (!overlayEl?.classList.contains("is-open")) return;
    const stars = await resolvePlayerStars();
    await render(stars);
  }

  window.worldMapView = {
    open,
    close,
    refreshStars,
    setZoom,
    resetZoom,
    setDemoStars(stars) {
      previewStarsOverride =
        stars === null || stars === undefined
          ? null
          : Math.min(MAX_STARS, Math.max(0, Math.floor(Number(stars) || 0)));
      if (overlayEl?.classList.contains("is-open")) {
        void (async () => {
          const next = await resolvePlayerStars();
          await render(next);
        })();
      }
    },
    clearDemoStars() {
      this.setDemoStars(null);
    },
    setStars(stars) {
      const clamped = Math.min(MAX_STARS, Math.max(0, Math.floor(Number(stars) || 0)));
      localStorage.setItem("quiz_total_stars", String(clamped));
      previewStarsOverride = null;
      if (overlayEl?.classList.contains("is-open")) {
        void render(clamped);
      }
    },
  };
})();
