import type { UserSubscription, UserSettings, SubscriptionPreset } from './types';

export const currentUserId = 'u-001';

export const mockUsers = [
  { userId: 'u-001', email: 'user@example.com', nickname: '수빈', passwordHash: 'hash123', snsType: 'LOCAL' as const, createdAt: '2026-01-01', updatedAt: '2026-07-07' },
];

export const mockSubscriptions: UserSubscription[] = [
  {
    subscriptionId: 's-001', userId: 'u-001', presetId: 1,
    customName: '넷플릭스', category: 'OTT', paymentAmount: 17000, currency: 'KRW',
    billingCycle: 'MONTHLY', firstBillingDate: '2026-01-15', nextBillingDate: '2026-07-15',
    paymentMethod: '카카오페이', isNotificationEnabled: true,
    currentCycleUsed: false, lastCheckedDate: '2026-06-01',
    createdAt: '2026-01-15', updatedAt: '2026-07-01',
  },
  {
    subscriptionId: 's-002', userId: 'u-001', presetId: 2,
    customName: '유튜브 프리미엄', category: 'MUSIC', paymentAmount: 10450, currency: 'KRW',
    billingCycle: 'MONTHLY', firstBillingDate: '2026-03-10', nextBillingDate: '2026-07-10',
    paymentMethod: '신한카드', isNotificationEnabled: true,
    currentCycleUsed: true, lastCheckedDate: '2026-07-06',
    createdAt: '2026-03-10', updatedAt: '2026-07-06',
  },
  {
    subscriptionId: 's-003', userId: 'u-001', presetId: 3,
    customName: '스포티파이', category: 'MUSIC', paymentAmount: 10900, currency: 'KRW',
    billingCycle: 'MONTHLY', firstBillingDate: '2026-02-05', nextBillingDate: '2026-08-05',
    paymentMethod: '카카오페이', isNotificationEnabled: true,
    currentCycleUsed: true, lastCheckedDate: '2026-07-05',
    createdAt: '2026-02-05', updatedAt: '2026-07-05',
  },
  {
    subscriptionId: 's-004', userId: 'u-001', presetId: 4,
    customName: 'Adobe Creative Cloud', category: 'WORK', paymentAmount: 24000, currency: 'KRW',
    billingCycle: 'MONTHLY', firstBillingDate: '2026-01-01', nextBillingDate: '2026-08-01',
    paymentMethod: '국민카드', isNotificationEnabled: true,
    currentCycleUsed: true, lastCheckedDate: '2026-07-06',
    createdAt: '2026-01-01', updatedAt: '2026-07-06',
  },
  {
    subscriptionId: 's-005', userId: 'u-001', presetId: 5,
    customName: 'Amazon Prime', category: 'SHOPPING', paymentAmount: 6900, currency: 'KRW',
    billingCycle: 'YEARLY', firstBillingDate: '2025-09-01', nextBillingDate: '2026-09-01',
    paymentMethod: '신한카드', isNotificationEnabled: true,
    currentCycleUsed: true, lastCheckedDate: '2026-07-04',
    createdAt: '2025-09-01', updatedAt: '2026-07-04',
  },
  {
    subscriptionId: 's-006', userId: 'u-001',
    customName: '노션', category: 'WORK', paymentAmount: 18000, currency: 'KRW',
    billingCycle: 'MONTHLY', firstBillingDate: '2026-04-20', nextBillingDate: '2026-07-20',
    paymentMethod: '카카오페이', isNotificationEnabled: true,
    currentCycleUsed: true, lastCheckedDate: '2026-07-07',
    createdAt: '2026-04-20', updatedAt: '2026-07-07',
  },
  {
    subscriptionId: 's-007', userId: 'u-001', presetId: 6,
    customName: '멜론', category: 'MUSIC', paymentAmount: 7900, currency: 'KRW',
    billingCycle: 'MONTHLY', firstBillingDate: '2026-01-08', nextBillingDate: '2026-07-08',
    paymentMethod: '토스페이', isNotificationEnabled: true,
    currentCycleUsed: false, lastCheckedDate: '2026-05-20',
    createdAt: '2026-01-08', updatedAt: '2026-05-20',
  },
  {
    subscriptionId: 's-008', userId: 'u-001',
    customName: '토스 프라임', category: 'LIFE', paymentAmount: 4900, currency: 'KRW',
    billingCycle: 'MONTHLY', firstBillingDate: '2026-05-25', nextBillingDate: '2026-07-25',
    paymentMethod: '토스페이', isNotificationEnabled: true,
    currentCycleUsed: true, lastCheckedDate: '2026-07-03',
    createdAt: '2026-05-25', updatedAt: '2026-07-03',
  },
  {
    subscriptionId: 's-009', userId: 'u-001',
    customName: 'Figma', category: 'WORK', paymentAmount: 12, currency: 'USD',
    billingCycle: 'YEARLY', firstBillingDate: '2025-08-15', nextBillingDate: '2026-08-15',
    paymentMethod: '해외카드', isNotificationEnabled: true,
    currentCycleUsed: true, lastCheckedDate: '2026-07-06',
    createdAt: '2025-08-15', updatedAt: '2026-07-06',
  },
];

export const mockLogs = [
  { logId: 1, subscriptionId: 's-002', checkedDate: '2026-07-01', usedInCycle: true, createdAt: '2026-07-01T10:00:00' },
  { logId: 2, subscriptionId: 's-002', checkedDate: '2026-07-03', usedInCycle: true, createdAt: '2026-07-03T10:00:00' },
  { logId: 3, subscriptionId: 's-002', checkedDate: '2026-07-05', usedInCycle: true, createdAt: '2026-07-05T10:00:00' },
  { logId: 4, subscriptionId: 's-003', checkedDate: '2026-07-02', usedInCycle: true, createdAt: '2026-07-02T10:00:00' },
  { logId: 5, subscriptionId: 's-006', checkedDate: '2026-07-01', usedInCycle: true, createdAt: '2026-07-01T10:00:00' },
  { logId: 6, subscriptionId: 's-006', checkedDate: '2026-07-04', usedInCycle: true, createdAt: '2026-07-04T10:00:00' },
];

export const defaultSettings: UserSettings = {
  userId: 'u-001',
  pushEnabled: true,
  kakaotalkEnabled: false,
  emailEnabled: false,
  reminderD3: true,
  reminderD1: true,
  reminderD0: false,
  checkInDay: 'SUN',
  checkInTime: '20:00',
  updatedAt: '2026-07-07',
};

export const categoryColors: Record<string, string> = {
  OTT: '#6366F1',
  MUSIC: '#EC4899',
  WORK: '#3B82F6',
  BOOK: '#F59E0B',
  SHOPPING: '#10B981',
  LIFE: '#8B5CF6',
  CUSTOM: '#6B7280',
};

export const exchangeRate: Record<string, number> = {
  USD: 1380,
  KRW: 1,
};

export const popularPresets: SubscriptionPreset[] = [
  { presetId: 1, brandName: '넷플릭스', categoryTag: 'OTT', priceTiers: [{ tier: '베이직', price: 9500 }, { tier: '스탠다드', price: 13500 }, { tier: '프리미엄', price: 17000 }], brandLogoSvg: '', cancellationUrl: 'https://www.netflix.com/cancel' },
  { presetId: 2, brandName: '유튜브 프리미엄', categoryTag: 'MUSIC', priceTiers: [{ tier: '개인', price: 10450 }, { tier: '가족', price: 15900 }], brandLogoSvg: '', cancellationUrl: 'https://www.youtube.com/premium/cancel' },
  { presetId: 3, brandName: '스포티파이', categoryTag: 'MUSIC', priceTiers: [{ tier: '개인', price: 10900 }, { tier: '듀오', price: 16350 }, { tier: '가족', price: 19650 }], brandLogoSvg: '', cancellationUrl: 'https://www.spotify.com/account/cancel' },
  { presetId: 4, brandName: 'Adobe Creative Cloud', categoryTag: 'WORK', priceTiers: [{ tier: '단일 앱', price: 24000 }, { tier: '모든 앱', price: 62000 }], brandLogoSvg: '', cancellationUrl: 'https://account.adobe.com/plans/cancel' },
  { presetId: 5, brandName: 'Amazon Prime', categoryTag: 'SHOPPING', priceTiers: [{ tier: '연간', price: 6900 }], brandLogoSvg: '', cancellationUrl: 'https://www.amazon.com/gp/prime/cancel' },
  { presetId: 6, brandName: '멜론', categoryTag: 'MUSIC', priceTiers: [{ tier: '정기권', price: 7900 }], brandLogoSvg: '', cancellationUrl: 'https://www.melon.com/my/cancel' },
  { presetId: 7, brandName: '디즈니+', categoryTag: 'OTT', priceTiers: [{ tier: '월간', price: 9900 }, { tier: '연간', price: 99000 }], brandLogoSvg: '', cancellationUrl: 'https://www.disneyplus.com/cancel' },
  { presetId: 8, brandName: '노션', categoryTag: 'WORK', priceTiers: [{ tier: 'Plus', price: 18000 }, { tier: 'Business', price: 36000 }], brandLogoSvg: '', cancellationUrl: '' },
  { presetId: 9, brandName: '밀리의 서재', categoryTag: 'BOOK', priceTiers: [{ tier: '월간', price: 9900 }], brandLogoSvg: '', cancellationUrl: 'https://millie.co.kr/my/cancel' },
  { presetId: 10, brandName: 'Figma', categoryTag: 'WORK', priceTiers: [{ tier: 'Professional', price: 12 }], brandLogoSvg: '', cancellationUrl: '' },
];
