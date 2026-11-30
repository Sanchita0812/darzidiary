const STORAGE_KEYS = {
  language: 'darzi_diary_lang',
  customers: 'darzi_diary_customers',
  orders: 'darzi_diary_orders',
  measurements: 'darzi_diary_measurements',
  notes: 'darzi_diary_notes',
};

export const ORDER_STATUSES = [
  { id: 'pending', labelKey: 'statusPending' },
  { id: 'cutting', labelKey: 'statusCutting' },
  { id: 'stitching', labelKey: 'statusStitching' },
  { id: 'ready', labelKey: 'statusReady' },
  { id: 'delivered', labelKey: 'statusDelivered' },
];

export const GARMENT_TYPES = [
  { id: 'kurta', labelKey: 'garmentKurta' },
  { id: 'salwar', labelKey: 'garmentSalwar' },
  { id: 'blouse', labelKey: 'garmentBlouse' },
  { id: 'shirt', labelKey: 'garmentShirt' },
  { id: 'trousers', labelKey: 'garmentTrousers' },
  { id: 'sherwani', labelKey: 'garmentSherwani' },
  { id: 'lehenga', labelKey: 'garmentLehenga' },
  { id: 'saree', labelKey: 'garmentSaree' },
  { id: 'alteration', labelKey: 'garmentAlteration' },
  { id: 'custom', labelKey: 'garmentCustom' },
];

export const MEASUREMENT_FIELDS = [
  { id: 'chest', labelKey: 'measChest' },
  { id: 'waist', labelKey: 'measWaist' },
  { id: 'hip', labelKey: 'measHip' },
  { id: 'shoulder', labelKey: 'measShoulder' },
  { id: 'sleeve', labelKey: 'measSleeve' },
  { id: 'length', labelKey: 'measLength' },
  { id: 'neck', labelKey: 'measNeck' },
  { id: 'inseam', labelKey: 'measInseam' },
];

const DEFAULT_CUSTOMERS = [
  {
    id: 'cust-1',
    name: 'Ramesh Sharma',
    phone: '9876543210',
    notes: 'Prefers comfortable regular fit, cotton lining.',
    createdAt: '2026-11-25T10:00:00.000Z',
  },
  {
    id: 'cust-2',
    name: 'Meena Devi',
    phone: '9811223344',
    notes: 'Boat neck blouse preference, back hook.',
    createdAt: '2026-11-26T14:30:00.000Z',
  },
];

const DEFAULT_ORDERS = [
  {
    id: 'ORD-1001',
    customerId: 'cust-1',
    garmentType: 'kurta',
    description: '2 white cotton kurtas, mandarin collar, side pockets, concealed placket.',
    dueDate: '2026-12-05',
    price: 1600,
    advance: 600,
    status: 'stitching',
    createdAt: '2026-11-27T09:15:00.000Z',
  },
  {
    id: 'ORD-1002',
    customerId: 'cust-2',
    garmentType: 'blouse',
    description: 'Silk saree blouse with cotton lining, elbow-length sleeves, piping finish.',
    dueDate: '2026-12-02',
    price: 950,
    advance: 500,
    status: 'ready',
    createdAt: '2026-11-28T11:20:00.000Z',
  },
];

const DEFAULT_MEASUREMENTS = {
  'cust-1': {
    unit: 'in',
    chest: '40',
    waist: '35',
    hip: '41',
    shoulder: '17.5',
    sleeve: '24',
    length: '41',
    neck: '15.5',
    inseam: '30',
    notes: 'Keep 1 inch extra margin inside side seams.',
    updatedAt: '2026-11-25T10:05:00.000Z',
  },
};

export function loadFromStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS[key]);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function saveToStorage(key, value) {
  try {
    window.localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(value));
  } catch {
    // Ignore quota or private mode storage errors
  }
}

export function getInitialState() {
  return {
    language: loadFromStorage('language', 'en'),
    customers: loadFromStorage('customers', DEFAULT_CUSTOMERS),
    orders: loadFromStorage('orders', DEFAULT_ORDERS),
    measurements: loadFromStorage('measurements', DEFAULT_MEASUREMENTS),
    notes: loadFromStorage('notes', []),
  };
}
