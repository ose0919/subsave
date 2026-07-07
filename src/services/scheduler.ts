import type { UserSubscription, UserSettings, ScheduledNotification } from '../types';
import { exchangeRate, popularPresets } from '../mockData';

export function getDDay(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatCurrency(amount: number, currency: string = 'KRW'): string {
  if (currency === 'USD') return '$' + amount.toLocaleString('en-US');
  return amount.toLocaleString('ko-KR') + '원';
}

export function convertToKRW(amount: number, currency: string): number {
  if (currency === 'KRW') return amount;
  return Math.round(amount * (exchangeRate[currency] || 1380));
}

export function getCancellationFallbackUrl(name: string, presetId?: number): string {
  if (presetId) {
    const preset = popularPresets.find((p) => p.presetId === presetId);
    if (preset?.cancellationUrl) return preset.cancellationUrl;
  }
  return `https://search.naver.com/search.naver?query=${encodeURIComponent(name)}+해지`;
}

export function calcEfficiencyScore(sub: UserSubscription): number {
  if (sub.billingCycle === 'YEARLY') {
    const monthlyUsage = sub.currentCycleUsed ? 1 : 0;
    return Math.round((monthlyUsage / 1) * 100);
  }
  if (sub.billingCycle === 'WEEKLY') {
    return sub.currentCycleUsed ? 100 : 0;
  }
  return sub.currentCycleUsed ? 100 : 0;
}

export function getEfficiencyGrade(score: number): 'green' | 'yellow' | 'red' {
  if (score >= 80) return 'green';
  if (score >= 30) return 'yellow';
  return 'red';
}

export function generateReminderNotifications(
  subs: UserSubscription[],
  settings: UserSettings
): ScheduledNotification[] {
  const notifications: ScheduledNotification[] = [];
  for (const sub of subs) {
    if (!sub.isNotificationEnabled) continue;
    const dday = getDDay(sub.nextBillingDate);
    if (settings.reminderD3 && dday === 3) {
      notifications.push({
        type: 'reminder', title: '[SubSave] 결제 3일 전 알림',
        body: `[SubSave] ${sub.nextBillingDate.slice(5)} ${sub.customName} 자동결제(${formatCurrency(sub.paymentAmount, sub.currency)}) 3일 전입니다.`,
        targetDate: sub.nextBillingDate,
        channel: settings.pushEnabled ? 'push' : settings.kakaotalkEnabled ? 'kakao' : 'email',
      });
    }
    if (settings.reminderD1 && dday === 1) {
      notifications.push({
        type: 'reminder', title: '[SubSave] 내일 결제 예정',
        body: `[SubSave] 내일(${sub.nextBillingDate.slice(5)}) ${sub.customName} 자동결제(${formatCurrency(sub.paymentAmount, sub.currency)}) 예정입니다.`,
        targetDate: sub.nextBillingDate,
        channel: settings.pushEnabled ? 'push' : settings.kakaotalkEnabled ? 'kakao' : 'email',
      });
    }
    if (settings.reminderD0 && dday === 0) {
      notifications.push({
        type: 'reminder', title: '[SubSave] 오늘 결제일',
        body: `[SubSave] 오늘 ${sub.customName} 자동결제(${formatCurrency(sub.paymentAmount, sub.currency)})가 진행됩니다.`,
        targetDate: sub.nextBillingDate,
        channel: settings.pushEnabled ? 'push' : settings.kakaotalkEnabled ? 'kakao' : 'email',
      });
    }
  }
  return notifications;
}

export function generateCheckinNotifications(
  subs: UserSubscription[],
  settings: UserSettings
): ScheduledNotification[] {
  if (!settings.kakaotalkEnabled && !settings.pushEnabled && !settings.emailEnabled) return [];
  const unchecked = subs.filter((s) => s.isNotificationEnabled && !s.currentCycleUsed);
  if (unchecked.length === 0) return [];
  const names = unchecked.map((s) => s.customName).join(', ');
  return [{
    type: 'checkin', title: '[SubSave] 주말 마무리 체크!',
    body: `[SubSave] 주말 마무리 체크! 이번 주에 ${names}을(를) 이용하셨나요? 사용 여부를 체크해 주세요.`,
    targetDate: new Date().toISOString().slice(0, 10),
    channel: settings.pushEnabled ? 'push' : settings.kakaotalkEnabled ? 'kakao' : 'email',
  }];
}

export function cycleResetIfNeeded(sub: UserSubscription): UserSubscription {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const nextBilling = new Date(sub.nextBillingDate);
  nextBilling.setHours(0, 0, 0, 0);
  if (today < nextBilling) return sub;
  const nextDate = new Date(nextBilling);
  if (sub.billingCycle === 'MONTHLY') nextDate.setMonth(nextDate.getMonth() + 1);
  else if (sub.billingCycle === 'WEEKLY') nextDate.setDate(nextDate.getDate() + 7);
  else nextDate.setFullYear(nextDate.getFullYear() + 1);
  return {
    ...sub,
    currentCycleUsed: false,
    nextBillingDate: nextDate.toISOString().slice(0, 10),
    updatedAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
  };
}
