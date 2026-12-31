// Sample data for development and the public demo. The medicines and brand names are real, except the
// off-brands, which are a joke. The pharmacies, people, prices and stock are made up.

export const COUNTRY = { code: 'PH', currency: 'PHP', timezone: 'Asia/Manila' };

export const CITIES = ['Manila', 'Cebu City', 'Davao City'] as const;

type Pack = [units: number, price: number];

interface SampleMedicine {
  name: string;
  strength: string;
  form: string;
  prescription: boolean;
  /** What one unit is called, for "per tablet" prices. */
  unit: string;
  /** Units in a pack, and a typical price for it in pesos. */
  generic: Pack;
  brands?: Record<string, Pack>;
  /** Sold only by pharmacies with `offBrandsOnly`. */
  offBrand?: [name: string, ...Pack];
  /** Other spellings people and receipts use. */
  also?: string[];
}

const tablet = { form: 'tablet', unit: 'tablet' };
const capsule = { form: 'capsule', unit: 'capsule' };

// prettier-ignore
export const MEDICINES: SampleMedicine[] = [
  { name: 'Paracetamol', strength: '500 mg', ...tablet, prescription: false, generic: [10, 13], brands: { Biogesic: [10, 54] }, offBrand: ['Cocainol', 10, 11], also: ['Acetaminophen'] },
  { name: 'Paracetamol', strength: '250 mg/5 ml', form: 'syrup', unit: 'ml', prescription: false, generic: [60, 48], brands: { Calpol: [60, 129], Tempra: [60, 136] }, also: ['Acetaminophen'] },
  { name: 'Ibuprofen', strength: '200 mg', ...capsule, prescription: false, generic: [10, 26], brands: { 'Medicol Advance': [10, 76], Advil: [10, 94] }, offBrand: ['Shabuprofen', 10, 21] },
  { name: 'Ibuprofen', strength: '400 mg', ...capsule, prescription: false, generic: [10, 38], brands: { 'Medicol Advance': [10, 114] } },
  { name: 'Ibuprofen + paracetamol', strength: '200 mg/325 mg', ...capsule, prescription: false, generic: [10, 46], brands: { 'Alaxan FR': [10, 95] } },
  { name: 'Phenylephrine + chlorphenamine + paracetamol', strength: '10 mg/2 mg/500 mg', ...tablet, prescription: false, generic: [10, 34], brands: { 'Neozep Forte': [10, 69], Bioflu: [10, 93] } },
  { name: 'Carbocisteine', strength: '500 mg', ...capsule, prescription: false, generic: [10, 39], brands: { Solmux: [10, 118] } },
  { name: 'Loperamide', strength: '2 mg', ...capsule, prescription: false, generic: [10, 24], brands: { Diatabs: [10, 79], Imodium: [10, 192] }, offBrand: ['Damodium', 10, 19] },
  { name: 'Aluminum hydroxide + magnesium hydroxide + simeticone', strength: '178 mg/233 mg/30 mg', ...tablet, prescription: false, generic: [10, 42], brands: { 'Kremil-S': [10, 94] } },
  { name: 'Ascorbic acid', strength: '500 mg', ...tablet, prescription: false, generic: [10, 22], brands: { 'Poten-Cee': [10, 74] }, offBrand: ['Weedamin C', 10, 18], also: ['Vitamin C'] },
  { name: 'Cetirizine', strength: '10 mg', ...tablet, prescription: false, generic: [10, 45], brands: { Zyrtec: [10, 340], Virlix: [10, 310] }, offBrand: ['Ecstacirizine', 10, 36] },
  { name: 'Loratadine', strength: '10 mg', ...tablet, prescription: false, generic: [10, 64], brands: { Claritin: [10, 378] } },
  { name: 'Mefenamic acid', strength: '500 mg', ...capsule, prescription: true, generic: [10, 29], brands: { Dolfenal: [10, 268], Ponstan: [10, 332] } },
  { name: 'Diclofenac', strength: '1%', form: 'gel', unit: 'g', prescription: false, generic: [20, 118], brands: { Voltaren: [20, 312] } },
  { name: 'Amoxicillin', strength: '250 mg', ...capsule, prescription: true, generic: [21, 74], brands: { Amoxil: [21, 296] }, also: ['Amoxycillin'] },
  { name: 'Amoxicillin', strength: '500 mg', ...capsule, prescription: true, generic: [21, 122], brands: { Amoxil: [21, 514] }, also: ['Amoxycillin'] },
  { name: 'Amoxicillin + clavulanic acid', strength: '625 mg', ...tablet, prescription: true, generic: [14, 448], brands: { Augmentin: [14, 1370] }, also: ['Co-amoxiclav'] },
  { name: 'Azithromycin', strength: '500 mg', ...tablet, prescription: true, generic: [3, 108], brands: { Zithromax: [3, 735] } },
  { name: 'Omeprazole', strength: '20 mg', ...capsule, prescription: true, generic: [14, 74], brands: { Losec: [14, 1245] }, offBrand: ['Opiumeprazole', 14, 62] },
  { name: 'Metformin', strength: '500 mg', ...tablet, prescription: true, generic: [30, 54], brands: { Glucophage: [30, 295] }, offBrand: ['Methformin', 30, 45] },
  { name: 'Metformin', strength: '850 mg', ...tablet, prescription: true, generic: [30, 84], brands: { Glucophage: [30, 388] } },
  { name: 'Amlodipine', strength: '5 mg', ...tablet, prescription: true, generic: [30, 66], brands: { Norvasc: [30, 1170] } },
  { name: 'Amlodipine', strength: '10 mg', ...tablet, prescription: true, generic: [30, 92], brands: { Norvasc: [30, 1680] } },
  { name: 'Losartan', strength: '50 mg', ...tablet, prescription: true, generic: [30, 118], brands: { Cozaar: [30, 1085] }, also: ['Losartan potassium'] },
  { name: 'Atorvastatin', strength: '20 mg', ...tablet, prescription: true, generic: [30, 285], brands: { Lipitor: [30, 1860] } },
  { name: 'Simvastatin', strength: '20 mg', ...tablet, prescription: true, generic: [30, 176], brands: { Zocor: [30, 1510] } },
  { name: 'Salbutamol', strength: '100 mcg', form: 'inhaler', unit: 'inhaler', prescription: true, generic: [1, 212], brands: { Ventolin: [1, 424] }, also: ['Albuterol'] },
  // Two different medicines with nearly the same name, kept here to test that search never swaps them.
  { name: 'Prednisolone', strength: '5 mg', ...tablet, prescription: true, generic: [20, 96] },
  { name: 'Prednisone', strength: '5 mg', ...tablet, prescription: true, generic: [20, 58] },
  { name: 'Levothyroxine', strength: '50 mcg', ...tablet, prescription: true, generic: [30, 152], brands: { Euthyrox: [30, 288] }, also: ['Thyroxine'] },
];

interface SampleBranch {
  name: string;
  addressLine: string;
  city: (typeof CITIES)[number];
  /** A branch without a pin stays a draft. */
  pin?: [lat: number, lng: number];
}

interface SamplePharmacy {
  name: string;
  status: 'pending' | 'verified';
  /** 1 is average; below 1 is a cheaper pharmacy. */
  priceLevel: number;
  /** Sells its own knock-offs and nothing else. */
  offBrandsOnly?: boolean;
  owner: { name: string; email: string };
  branches: SampleBranch[];
}

// prettier-ignore
export const PHARMACIES: SamplePharmacy[] = [
  {
    name: 'Makatigbas Pharmacy',
    status: 'verified',
    priceLevel: 1.05,
    owner: { name: 'Corazon Makatigbas', email: 'corazon@makatigbas.example' },
    branches: [
      { name: 'Ermita', addressLine: 'Padre Faura Street', city: 'Manila', pin: [14.5806, 120.9857] },
      { name: 'Sampaloc', addressLine: 'España Boulevard', city: 'Manila', pin: [14.6096, 120.9925] },
      { name: 'Colon', addressLine: 'Colon Street', city: 'Cebu City', pin: [10.2968, 123.8995] },
      { name: 'Bajada', addressLine: 'J.P. Laurel Avenue', city: 'Davao City' },
    ],
  },
  {
    name: 'Botika Dimagiba',
    status: 'verified',
    priceLevel: 0.93,
    owner: { name: 'Jun Dimagiba', email: 'jun@dimagiba.example' },
    branches: [
      { name: 'Quiapo', addressLine: 'Carriedo Street', city: 'Manila', pin: [14.5992, 120.9822] },
      { name: 'Paco', addressLine: 'Pedro Gil Street', city: 'Manila', pin: [14.5792, 120.9958] },
      { name: 'Tondo', addressLine: 'Juan Luna Street', city: 'Manila', pin: [14.6129, 120.9716] },
      { name: 'Matina', addressLine: 'MacArthur Highway', city: 'Davao City', pin: [7.0592, 125.5862] },
    ],
  },
  {
    // A parody. Everything it sells is an ordinary medicine with a very suspicious name.
    name: 'Duterteh Drugstore',
    status: 'verified',
    priceLevel: 1,
    offBrandsOnly: true,
    owner: { name: 'Dodong Duterteh', email: 'dodong@duterteh.example' },
    branches: [
      { name: 'Malate', addressLine: 'Taft Avenue', city: 'Manila', pin: [14.5672, 120.9927] },
      { name: 'San Pedro', addressLine: 'San Pedro Street', city: 'Davao City', pin: [7.0645, 125.6077] },
    ],
  },
  {
    name: 'Catacutan Drug',
    status: 'verified',
    priceLevel: 1,
    owner: { name: 'Liza Catacutan', email: 'liza@catacutan.example' },
    branches: [
      { name: 'Santa Mesa', addressLine: 'Ramon Magsaysay Boulevard', city: 'Manila', pin: [14.6012, 121.0098] },
      { name: 'Mabolo', addressLine: 'Juan Luna Avenue', city: 'Cebu City', pin: [10.3157, 123.9152] },
      { name: 'Lahug', addressLine: 'Gorordo Avenue', city: 'Cebu City', pin: [10.3268, 123.8996] },
    ],
  },
  {
    // Not approved yet, so its branch must never appear in the shopper app.
    name: 'Botika ni Aling Nena',
    status: 'pending',
    priceLevel: 0.7,
    owner: { name: 'Nena Dela Cruz', email: 'nena@alingnena.example' },
    branches: [{ name: 'Pandacan', addressLine: 'Jesus Street', city: 'Manila', pin: [14.5905, 121.0043] }],
  },
];
