export interface BudgetInput {
  durationTier: string;
  customDays?: number;
  guestsCount?: number;
  accommodationType: string;
  transportType: string;
}

const DURATION_PRESETS: Record<string, { dailyFoodAndFun: number; defaultDays: number }> = {
  '2-3 Ngày': { dailyFoodAndFun: 1000000, defaultDays: 3 },
  '5-7 Ngày': { dailyFoodAndFun: 900000, defaultDays: 7 },
  'Trên 10 ngày': { dailyFoodAndFun: 800000, defaultDays: 12 },
  '1-3 Tháng': { dailyFoodAndFun: 700000, defaultDays: 30 },
  '5-6 Tháng': { dailyFoodAndFun: 600000, defaultDays: 60 },
  'Trên 6 Tháng': { dailyFoodAndFun: 500000, defaultDays: 180 },
};

const ACCOMMODATION_COSTS: Record<string, number> = {
  'Resort / Villa riêng': 1500000,
  'Nhà riêng': 1000000,
  'Khách Sạn': 800000,
  'Homestay': 500000,
  'Nhà Nghỉ': 300000,
};

const TRANSPORT_COSTS: Record<string, number> = {
  'Máy Bay': 2500000,
  'Tàu Lửa': 650000,
  'Xe Limousine / Ô tô': 450000,
  'Xe máy': 180000,
  'Xe Bus': 120000,
};

export function calculateTripBudget(input: BudgetInput) {
  const preset = DURATION_PRESETS[input.durationTier] ?? DURATION_PRESETS['2-3 Ngày'];
  const days = input.customDays && input.customDays > 0 ? input.customDays : preset.defaultDays;
  const guests = input.guestsCount && input.guestsCount > 0 ? input.guestsCount : 1;

  const dailyLivingCost = preset.dailyFoodAndFun;
  const stayCostPerDay = ACCOMMODATION_COSTS[input.accommodationType] ?? 800000;
  const transportPerGuest = TRANSPORT_COSTS[input.transportType] ?? 450000;

  const livingSubtotal = dailyLivingCost * days * guests;
  // Rooms are shared up to 2 people per room
  const roomsCount = Math.ceil(guests / 2);
  const accommodationSubtotal = stayCostPerDay * days * roomsCount;
  const transportSubtotal = transportPerGuest * guests;

  const totalVnd = livingSubtotal + accommodationSubtotal + transportSubtotal;

  return {
    days,
    guests,
    roomsCount,
    breakdown: {
      livingSubtotal,
      accommodationSubtotal,
      transportSubtotal,
      dailyPerPerson: Math.round(totalVnd / (days * guests)),
    },
    totalVnd,
  };
}

// Exchange rates relative to 1 USD
export const USD_RATES: Record<string, { rate: number; name: string; symbol: string }> = {
  USD: { rate: 1, name: 'Đô la Mỹ', symbol: '$' },
  VND: { rate: 25400, name: 'Việt Nam Đồng', symbol: '₫' },
  EUR: { rate: 0.92, name: 'Euro Châu Âu', symbol: '€' },
  JPY: { rate: 154.5, name: 'Yên Nhật', symbol: '¥' },
  THB: { rate: 34.2, name: 'Baht Thái', symbol: '฿' },
  SGD: { rate: 1.34, name: 'Đô la Singapore', symbol: 'S$' },
  KRW: { rate: 1385, name: 'Won Hàn Quốc', symbol: '₩' },
};

export function convertCurrency(amount: number, from: string, to: string) {
  const fromInfo = USD_RATES[from];
  const toInfo = USD_RATES[to];
  if (!fromInfo || !toInfo) {
    throw new Error('Loại tiền tệ không được hỗ trợ.');
  }
  const usdAmount = amount / fromInfo.rate;
  const result = usdAmount * toInfo.rate;
  const unitRate = toInfo.rate / fromInfo.rate;
  return {
    result: Number(result.toFixed(2)),
    rate: Number(unitRate.toFixed(6)),
  };
}
