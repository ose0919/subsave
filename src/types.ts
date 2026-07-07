// ---- DB Entity Types (camelCase, matching ERD) ----

export interface User {
  userId: string;
  email: string;
  nickname: string;
  passwordHash?: string;
  snsType: 'LOCAL' | 'KAKAO' | 'GOOGLE';
  createdAt: string;
  updatedAt: string;
}

export interface UserSettings {
  userId: string;
  pushEnabled: boolean;
  kakaotalkEnabled: boolean;
  emailEnabled: boolean;
  reminderD3: boolean;
  reminderD1: boolean;
  reminderD0: boolean;
  checkInDay: string;
  checkInTime: string;
  updatedAt: string;
}

export interface SubscriptionPreset {
  presetId: number;
  brandName: string;
  priceTiers: PriceTier[];
  categoryTag: Category;
  brandLogoSvg: string;
  cancellationUrl: string;
}

export interface PriceTier {
  tier: string;
  price: number;
}

export interface UserSubscription {
  subscriptionId: string;
  userId: string;
  presetId?: number;
  customName: string;
  category: Category;
  paymentAmount: number;
  currency: string;
  billingCycle: BillingCycle;
  firstBillingDate: string;
  nextBillingDate: string;
  paymentMethod?: string;
  memo?: string;
  isNotificationEnabled: boolean;
  lastCheckedDate?: string;
  currentCycleUsed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionLog {
  logId: number;
  subscriptionId: string;
  checkedDate: string;
  usedInCycle: boolean;
  createdAt: string;
}

export interface NotificationQueue {
  notificationId: number;
  userId: string;
  subscriptionId: string;
  notificationType: NotificationType;
  sendChannel: SendChannel;
  targetDatetime: string;
  status: NotificationStatus;
  sentAt?: string;
}

// ---- Enum-like Types ----

export type Category = 'OTT' | 'MUSIC' | 'WORK' | 'BOOK' | 'SHOPPING' | 'LIFE' | 'CUSTOM';
export type BillingCycle = 'MONTHLY' | 'WEEKLY' | 'YEARLY';
export type NotificationType = 'D-3' | 'D-1' | 'D-DAY' | 'CHECK_IN';
export type SendChannel = 'PUSH' | 'KAKAO' | 'EMAIL';
export type NotificationStatus = 'PENDING' | 'SENT' | 'FAILED';

// ---- Frontend Helper Types ----

export type SortOption = '결제일순' | '금액 높은순' | '등록일순';
export type PeriodFilter = '이번 달' | '지난달' | '최근 3개월' | '올 한 해';
export type EfficiencyGrade = 'green' | 'yellow' | 'red';

export interface EfficiencyScore {
  sub: UserSubscription;
  score: number;
  grade: EfficiencyGrade;
}

export interface ScheduledNotification {
  type: 'reminder' | 'checkin';
  title: string;
  body: string;
  targetDate: string;
  channel: 'push' | 'kakao' | 'email';
}

// ---- Display Mappings ----

export const CATEGORY_LABEL: Record<Category, string> = {
  OTT: 'OTT',
  MUSIC: '음악',
  WORK: '업무',
  BOOK: '도서',
  SHOPPING: '쇼핑',
  LIFE: '생활',
  CUSTOM: '기타',
};

export const CYCLE_LABEL: Record<BillingCycle, string> = {
  MONTHLY: '매월',
  WEEKLY: '매주',
  YEARLY: '매년',
};

export const CATEGORY_FROM_LABEL: Record<string, Category> = {
  OTT: 'OTT',
  음악: 'MUSIC',
  업무: 'WORK',
  도서: 'BOOK',
  쇼핑: 'SHOPPING',
  생활: 'LIFE',
  기타: 'CUSTOM',
};

export const CYCLE_FROM_LABEL: Record<string, BillingCycle> = {
  매월: 'MONTHLY',
  매주: 'WEEKLY',
  매년: 'YEARLY',
};
