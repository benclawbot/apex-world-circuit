// 2026 championship order + one separate endurance venue. Closed local [east, south] metre loops.
import gp from './circuits/footprints.mjs';
import open from './circuits/osm-footprints.mjs';
const catalogue = [
 {
  "id": "melbourne",
  "name": "Albert Park Circuit",
  "shortName": "Albert Park",
  "country": "Australia",
  "location": "Melbourne",
  "lengthKm": 5.278,
  "width": 14,
  "mood": "park",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/au-1953.geojson",
  "official": "https://www.formula1.com/en/racing/2026/australia",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The lakeside straight",
  "sectorNames": [
   "Lakeside Drive",
   "Lakeside Esses",
   "Pit Straight"
  ],
  "accent": "#a4c47a",
  "round": 1,
  "series": "F1",
  "direction": "clockwise"
 },
 {
  "id": "shanghai",
  "name": "Shanghai International Circuit",
  "shortName": "Shanghai",
  "country": "China",
  "location": "Shanghai",
  "lengthKm": 5.451,
  "width": 15,
  "mood": "park",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/cn-2004.geojson",
  "official": "https://www.formula1.com/en/racing/2026/china",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The tightening opening spiral",
  "sectorNames": [
   "Opening Spiral",
   "High-Speed Esses",
   "Back Straight"
  ],
  "accent": "#a4c47a",
  "round": 2,
  "series": "F1",
  "direction": "clockwise"
 },
 {
  "id": "suzuka",
  "name": "Suzuka Circuit",
  "shortName": "Suzuka",
  "country": "Japan",
  "location": "Suzuka",
  "lengthKm": 5.807,
  "width": 13,
  "mood": "forest",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/jp-1962.geojson",
  "official": "https://www.formula1.com/en/racing/2026/japan",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The figure-eight crossover",
  "sectorNames": [
   "The Esses",
   "Degner",
   "130R"
  ],
  "accent": "#86ba7d",
  "round": 3,
  "series": "F1",
  "direction": "clockwise",
  "elevation": [
   [
    0,
    0
   ],
   [
    0.1,
    -8
   ],
   [
    0.27,
    12
   ],
   [
    0.4,
    4
   ],
   [
    0.48,
    1
   ],
   [
    0.52,
    6
   ],
   [
    0.63,
    13
   ],
   [
    0.75,
    18
   ],
   [
    0.82,
    16
   ],
   [
    0.9,
    10
   ],
   [
    1,
    0
   ]
  ]
 },
 {
  "id": "miami",
  "name": "Miami International Autodrome",
  "shortName": "Miami",
  "country": "United States",
  "location": "Miami Gardens",
  "lengthKm": 5.412,
  "width": 15,
  "mood": "tropical",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/us-2022.geojson",
  "official": "https://www.formula1.com/en/racing/2026/miami",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The stadium complex",
  "sectorNames": [
   "Stadium",
   "Marina",
   "Back Straight"
  ],
  "accent": "#52c6a3",
  "round": 4,
  "series": "F1",
  "direction": "anticlockwise"
 },
 {
  "id": "montreal",
  "name": "Circuit Gilles-Villeneuve",
  "shortName": "Montréal",
  "country": "Canada",
  "location": "Montréal",
  "lengthKm": 4.361,
  "width": 12,
  "mood": "park",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/ca-1978.geojson",
  "official": "https://www.formula1.com/en/racing/2026/canada",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The island hairpin",
  "sectorNames": [
   "Senna S",
   "Island Chicanes",
   "Casino Hairpin"
  ],
  "accent": "#a4c47a",
  "round": 5,
  "series": "F1",
  "direction": "clockwise"
 },
 {
  "id": "monaco",
  "name": "Circuit de Monaco",
  "shortName": "Monaco",
  "country": "Monaco",
  "location": "Monte Carlo",
  "lengthKm": 3.337,
  "width": 10,
  "mood": "coast",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/mc-1929.geojson",
  "official": "https://www.formula1.com/en/racing/2026/monaco",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The harbour-side swimming pool",
  "sectorNames": [
   "Casino Square",
   "Tunnel",
   "Swimming Pool"
  ],
  "accent": "#6dc9d2",
  "round": 6,
  "series": "F1",
  "direction": "clockwise",
  "elevation": [
   [
    0,
    4
   ],
   [
    0.09,
    8
   ],
   [
    0.2,
    36
   ],
   [
    0.27,
    33
   ],
   [
    0.41,
    11
   ],
   [
    0.52,
    6
   ],
   [
    0.68,
    1
   ],
   [
    0.87,
    0
   ],
   [
    1,
    4
   ]
  ]
 },
 {
  "id": "barcelona",
  "name": "Circuit de Barcelona-Catalunya",
  "shortName": "Barcelona",
  "country": "Spain",
  "location": "Montmeló",
  "lengthKm": 4.657,
  "width": 14,
  "mood": "park",
  "night": false,
  "year": 2026,
  "source": "https://github.com/tobi/track-atlas/blob/8c12ac414ea74ffe4a3ef74b294a2eafab7ee60d/tracks/barcelona/raw/layers/gp.geojson",
  "official": "https://www.formula1.com/en/racing/2026/barcelona-catalunya",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average. Current final sector without the former chicane.",
  "landmark": "The unbroken final right-hander",
  "sectorNames": [
   "Opening Esses",
   "Campsa",
   "New Holland"
  ],
  "accent": "#a4c47a",
  "round": 7,
  "series": "F1",
  "direction": "clockwise"
 },
 {
  "id": "spielberg",
  "name": "Red Bull Ring",
  "shortName": "Spielberg",
  "country": "Austria",
  "location": "Spielberg",
  "lengthKm": 4.326,
  "width": 13,
  "mood": "alpine",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/at-1969.geojson",
  "official": "https://www.formula1.com/en/racing/2026/austria",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The uphill hairpin",
  "sectorNames": [
   "First Ascent",
   "Remus",
   "Rindt"
  ],
  "accent": "#97bfce",
  "round": 8,
  "series": "F1",
  "direction": "clockwise",
  "elevation": [
   [
    0,
    10
   ],
   [
    0.06,
    24
   ],
   [
    0.22,
    63
   ],
   [
    0.29,
    71
   ],
   [
    0.43,
    37
   ],
   [
    0.58,
    18
   ],
   [
    0.71,
    30
   ],
   [
    0.84,
    25
   ],
   [
    0.94,
    6
   ],
   [
    1,
    10
   ]
  ]
 },
 {
  "id": "silverstone",
  "name": "Silverstone Circuit",
  "shortName": "Silverstone",
  "country": "United Kingdom",
  "location": "Silverstone",
  "lengthKm": 5.891,
  "width": 15,
  "mood": "park",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/gb-1948.geojson",
  "official": "https://www.formula1.com/en/racing/2026/great-britain",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "Maggotts and Becketts",
  "sectorNames": [
   "Village",
   "Maggotts-Becketts",
   "Vale"
  ],
  "accent": "#a4c47a",
  "round": 9,
  "series": "F1",
  "direction": "clockwise"
 },
 {
  "id": "spa",
  "name": "Circuit de Spa-Francorchamps",
  "shortName": "Spa",
  "country": "Belgium",
  "location": "Stavelot",
  "lengthKm": 7.004,
  "width": 13,
  "mood": "forest",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/be-1925.geojson",
  "official": "https://www.formula1.com/en/racing/2026/belgium",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The climb from Eau Rouge to Raidillon",
  "sectorNames": [
   "Eau Rouge",
   "Pouhon",
   "Blanchimont"
  ],
  "accent": "#86ba7d",
  "round": 10,
  "series": "F1",
  "direction": "clockwise",
  "elevation": [
   [
    0,
    26
   ],
   [
    0.06,
    31
   ],
   [
    0.129,
    0
   ],
   [
    0.157,
    37
   ],
   [
    0.245,
    75
   ],
   [
    0.36,
    83
   ],
   [
    0.49,
    54
   ],
   [
    0.58,
    34
   ],
   [
    0.68,
    15
   ],
   [
    0.77,
    9
   ],
   [
    0.86,
    22
   ],
   [
    0.96,
    33
   ],
   [
    1,
    26
   ]
  ]
 },
 {
  "id": "budapest",
  "name": "Hungaroring",
  "shortName": "Hungaroring",
  "country": "Hungary",
  "location": "Mogyoród",
  "lengthKm": 4.381,
  "width": 13,
  "mood": "forest",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/hu-1986.geojson",
  "official": "https://www.formula1.com/en/racing/2026/hungary",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The bowl of linked corners",
  "sectorNames": [
   "Downhill Hairpin",
   "Hillside Chicane",
   "Final Carousel"
  ],
  "accent": "#86ba7d",
  "round": 11,
  "series": "F1",
  "direction": "clockwise"
 },
 {
  "id": "zandvoort",
  "name": "Circuit Zandvoort",
  "shortName": "Zandvoort",
  "country": "Netherlands",
  "location": "Zandvoort",
  "lengthKm": 4.259,
  "width": 12,
  "mood": "coast",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/nl-1948.geojson",
  "official": "https://www.formula1.com/en/racing/2026/netherlands",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The banked dune circuit",
  "sectorNames": [
   "Tarzan",
   "Scheivlak",
   "Arie Luyendyk"
  ],
  "accent": "#6dc9d2",
  "round": 12,
  "series": "F1",
  "direction": "clockwise"
 },
 {
  "id": "monza",
  "name": "Autodromo Nazionale Monza",
  "shortName": "Monza",
  "country": "Italy",
  "location": "Monza",
  "lengthKm": 5.793,
  "width": 13,
  "mood": "forest",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/it-1922.geojson",
  "official": "https://www.formula1.com/en/racing/2026/italy",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The parkland high-speed straights",
  "sectorNames": [
   "Rettifilo",
   "Lesmo",
   "Ascari"
  ],
  "accent": "#86ba7d",
  "round": 13,
  "series": "F1",
  "direction": "clockwise"
 },
 {
  "id": "madrid",
  "name": "Madring",
  "shortName": "Madring",
  "country": "Spain",
  "location": "Madrid",
  "lengthKm": 5.414,
  "width": 14,
  "mood": "city",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/es-2026.geojson",
  "official": "https://www.formula1.com/en/racing/2026/spain",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average. Launch-era outline approximates the raced Madring; final circuit distance is from race week.",
  "landmark": "La Monumental",
  "sectorNames": [
   "IFEMA",
   "La Monumental",
   "The Return"
  ],
  "accent": "#9facd7",
  "round": 14,
  "series": "F1",
  "direction": "clockwise"
 },
 {
  "id": "baku",
  "name": "Baku City Circuit",
  "shortName": "Baku",
  "country": "Azerbaijan",
  "location": "Baku",
  "lengthKm": 6.003,
  "width": 11,
  "mood": "city",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/az-2016.geojson",
  "official": "https://www.formula1.com/en/racing/2026/azerbaijan",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The old city walls",
  "sectorNames": [
   "Seafront",
   "Castle Section",
   "Promenade"
  ],
  "accent": "#9facd7",
  "round": 15,
  "series": "F1",
  "direction": "anticlockwise"
 },
 {
  "id": "sepang",
  "name": "Sepang International Circuit",
  "shortName": "Sepang",
  "country": "Malaysia",
  "location": "Sepang",
  "lengthKm": 5.543,
  "width": 16,
  "mood": "tropical",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/my-1999.geojson",
  "official": "https://www.formula1.com/en/racing/2026/bahrain",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average. Venue of the 2026 Bahrain Grand Prix in Malaysia.",
  "landmark": "The back-to-back palm-lined straights",
  "sectorNames": [
   "First Hairpin",
   "Hillside Esses",
   "Grandstand Hairpin"
  ],
  "accent": "#52c6a3",
  "round": 16,
  "series": "F1",
  "direction": "clockwise"
 },
 {
  "id": "singapore",
  "name": "Marina Bay Street Circuit",
  "shortName": "Singapore",
  "country": "Singapore",
  "location": "Marina Bay",
  "lengthKm": 4.927,
  "width": 12,
  "mood": "night",
  "night": true,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/sg-2008.geojson",
  "official": "https://www.formula1.com/en/racing/2026/singapore",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "Marina Bay under floodlights",
  "sectorNames": [
   "Sheares",
   "Padang",
   "Marina Bay"
  ],
  "accent": "#bd9feb",
  "round": 17,
  "series": "F1",
  "direction": "anticlockwise"
 },
 {
  "id": "austin",
  "name": "Circuit of the Americas",
  "shortName": "Austin",
  "country": "United States",
  "location": "Austin",
  "lengthKm": 5.513,
  "width": 15,
  "mood": "park",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/us-2012.geojson",
  "official": "https://www.formula1.com/en/racing/2026/united-states",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The uphill opening hairpin",
  "sectorNames": [
   "Turn One",
   "The Esses",
   "Stadium"
  ],
  "accent": "#a4c47a",
  "round": 18,
  "series": "F1",
  "direction": "anticlockwise",
  "elevation": [
   [
    0,
    0
   ],
   [
    0.075,
    36
   ],
   [
    0.16,
    18
   ],
   [
    0.32,
    24
   ],
   [
    0.47,
    4
   ],
   [
    0.66,
    -1
   ],
   [
    0.83,
    4
   ],
   [
    1,
    0
   ]
  ]
 },
 {
  "id": "mexico-city",
  "name": "Autódromo Hermanos Rodríguez",
  "shortName": "Mexico City",
  "country": "Mexico",
  "location": "Mexico City",
  "lengthKm": 4.304,
  "width": 13,
  "mood": "city",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/mx-1962.geojson",
  "official": "https://www.formula1.com/en/racing/2026/mexico",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The stadium bowl",
  "sectorNames": [
   "Opening Chicane",
   "The Esses",
   "Foro Sol"
  ],
  "accent": "#9facd7",
  "round": 19,
  "series": "F1",
  "direction": "clockwise"
 },
 {
  "id": "interlagos",
  "name": "Autódromo José Carlos Pace",
  "shortName": "Interlagos",
  "country": "Brazil",
  "location": "São Paulo",
  "lengthKm": 4.309,
  "width": 13,
  "mood": "park",
  "night": false,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/br-1940.geojson",
  "official": "https://www.formula1.com/en/racing/2026/brazil",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The climb to the pit straight",
  "sectorNames": [
   "Senna S",
   "Ferradura",
   "Junção"
  ],
  "accent": "#a4c47a",
  "round": 20,
  "series": "F1",
  "direction": "anticlockwise",
  "elevation": [
   [
    0,
    34
   ],
   [
    0.076,
    28
   ],
   [
    0.15,
    7
   ],
   [
    0.31,
    0
   ],
   [
    0.49,
    27
   ],
   [
    0.67,
    14
   ],
   [
    0.76,
    2
   ],
   [
    0.9,
    23
   ],
   [
    1,
    34
   ]
  ]
 },
 {
  "id": "las-vegas",
  "name": "Las Vegas Strip Circuit",
  "shortName": "Las Vegas",
  "country": "United States",
  "location": "Las Vegas",
  "lengthKm": 6.201,
  "width": 14,
  "mood": "night",
  "night": true,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/us-2023.geojson",
  "official": "https://www.formula1.com/en/racing/2026/las-vegas",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The Las Vegas Strip",
  "sectorNames": [
   "Opening Hairpin",
   "Sphere",
   "The Strip"
  ],
  "accent": "#bd9feb",
  "round": 21,
  "series": "F1",
  "direction": "anticlockwise"
 },
 {
  "id": "lusail",
  "name": "Lusail International Circuit",
  "shortName": "Lusail",
  "country": "Qatar",
  "location": "Lusail",
  "lengthKm": 5.419,
  "width": 16,
  "mood": "desert",
  "night": true,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/qa-2004.geojson",
  "official": "https://www.formula1.com/en/racing/2026/qatar",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The triple right-hand sweep",
  "sectorNames": [
   "Main Straight",
   "Desert Esses",
   "Triple Right"
  ],
  "accent": "#edac69",
  "round": 22,
  "series": "F1",
  "direction": "clockwise"
 },
 {
  "id": "yas-marina",
  "name": "Yas Marina Circuit",
  "shortName": "Yas Marina",
  "country": "United Arab Emirates",
  "location": "Abu Dhabi",
  "lengthKm": 5.281,
  "width": 15,
  "mood": "night",
  "night": true,
  "year": 2026,
  "source": "https://github.com/bacinger/f1-circuits/blob/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/ae-2009.geojson",
  "official": "https://www.formula1.com/en/racing/2026/united-arab-emirates",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average.",
  "landmark": "The floodlit marina",
  "sectorNames": [
   "North Hairpin",
   "Back Straight",
   "Marina"
  ],
  "accent": "#bd9feb",
  "round": 23,
  "series": "F1",
  "direction": "anticlockwise"
 },
 {
  "id": "le-mans",
  "name": "Circuit de la Sarthe",
  "shortName": "Le Mans",
  "country": "France",
  "location": "Le Mans",
  "lengthKm": 13.626,
  "width": 12,
  "mood": "forest",
  "night": false,
  "year": 2026,
  "source": "https://github.com/tobi/track-atlas/blob/8c12ac414ea74ffe4a3ef74b294a2eafab7ee60d/tracks/circuit-de-la-sarthe/raw/seed-24h.geojson",
  "official": "https://www.24h-lemans.com/fr/actualites/quelques-chiffres-cles-a-connaitre-avant-le-depart-des-24-heures-du-mans-2026-60789",
  "notes": "Approximate mapped racing centreline, not a laser scan. Width is a gameplay average. Bonus endurance circuit. This is the long 24-hour layout, not the Bugatti circuit or a Grand Prix round.",
  "landmark": "The Hunaudières straight",
  "sectorNames": [
   "Tertre Rouge",
   "Mulsanne",
   "Porsche Curves"
  ],
  "accent": "#86ba7d",
  "round": null,
  "series": "Endurance",
  "direction": "clockwise"
 }
];
export const CIRCUITS=Object.freeze(catalogue.map(s=>Object.freeze({...s,points:(open[s.id]||gp[s.id])})));
