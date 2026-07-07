import type { UserSubscription, SubscriptionLog, UserSettings, NotificationQueue } from '../types';
import { exchangeRate } from '../mockData';

export class SubsaveDB {
  private subs: Map<string, UserSubscription>;
  private logs: Map<number, SubscriptionLog>;
  private settings: Map<string, UserSettings>;
  private notifications: Map<number, NotificationQueue>;
  private nextLogId: number;
  private nextNotifId: number;

  constructor(
    initialSubs: UserSubscription[],
    initialLogs: SubscriptionLog[],
    initialSettings: UserSettings[],
  ) {
    this.subs = new Map(initialSubs.map((s) => [s.subscriptionId, s]));
    this.logs = new Map(initialLogs.map((l) => [l.logId, l]));
    this.settings = new Map(initialSettings.map((s) => [s.userId, s]));
    this.notifications = new Map();
    this.nextLogId = Math.max(0, ...initialLogs.map((l) => l.logId)) + 1;
    this.nextNotifId = 1;
  }

  // ---- User Subscriptions ----

  getAllSubs(userId: string): UserSubscription[] {
    return Array.from(this.subs.values()).filter((s) => s.userId === userId);
  }

  getActiveSubs(userId: string): UserSubscription[] {
    return this.getAllSubs(userId).filter((s) => s.isNotificationEnabled);
  }

  getSubById(subscriptionId: string): UserSubscription | undefined {
    return this.subs.get(subscriptionId);
  }

  addSub(sub: UserSubscription): UserSubscription {
    this.subs.set(sub.subscriptionId, sub);
    return sub;
  }

  updateSub(subscriptionId: string, partial: Partial<UserSubscription>): UserSubscription | undefined {
    const existing = this.subs.get(subscriptionId);
    if (!existing) return undefined;
    const updated = { ...existing, ...partial, updatedAt: new Date().toISOString().slice(0, 19).replace('T', ' ') };
    this.subs.set(subscriptionId, updated);
    return updated;
  }

  deleteSub(subscriptionId: string): boolean {
    return this.subs.delete(subscriptionId);
  }

  getUnusedSubs(userId: string): UserSubscription[] {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    return this.getActiveSubs(userId).filter((s) => {
      if (s.currentCycleUsed) return false;
      if (!s.lastCheckedDate) return true;
      return new Date(s.lastCheckedDate) <= thirtyDaysAgo;
    }).sort((a, b) => {
      const scoreA = this.getUnusedWasteScore(a);
      const scoreB = this.getUnusedWasteScore(b);
      return scoreB - scoreA;
    });
  }

  getUnusedWasteScore(sub: UserSubscription): number {
    const daysIdle = sub.lastCheckedDate
      ? Math.floor((Date.now() - new Date(sub.lastCheckedDate).getTime()) / (1000 * 60 * 60 * 24))
      : 60;
    return daysIdle * sub.paymentAmount;
  }

  getMonthlyTotal(userId: string, year: number, month: number): number {
    return this.getActiveSubs(userId)
      .filter((s) => {
        const d = new Date(s.nextBillingDate);
        return d.getFullYear() === year && d.getMonth() === month;
      })
      .reduce((sum, s) => sum + this.toKRW(s), 0);
  }

  getPaidTotal(userId: string, year: number, month: number): number {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return this.getActiveSubs(userId)
      .filter((s) => {
        const d = new Date(s.nextBillingDate);
        return d.getFullYear() === year && d.getMonth() === month && d < today;
      })
      .reduce((sum, s) => sum + this.toKRW(s), 0);
  }

  getPendingTotal(userId: string, year: number, month: number): number {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return this.getActiveSubs(userId)
      .filter((s) => {
        const d = new Date(s.nextBillingDate);
        return d.getFullYear() === year && d.getMonth() === month && d >= today;
      })
      .reduce((sum, s) => sum + this.toKRW(s), 0);
  }

  getCategoryTotals(userId: string, year: number, month: number): { category: string; total: number }[] {
    const map = new Map<string, number>();
    this.getActiveSubs(userId)
      .filter((s) => {
        const d = new Date(s.nextBillingDate);
        return d.getFullYear() === year && d.getMonth() === month;
      })
      .forEach((s) => {
        map.set(s.category, (map.get(s.category) || 0) + this.toKRW(s));
      });
    return Array.from(map.entries()).map(([category, total]) => ({ category, total }));
  }

  // ---- Subscription Logs ----

  addLog(subscriptionId: string, usedInCycle: boolean): SubscriptionLog {
    const log: SubscriptionLog = {
      logId: this.nextLogId++,
      subscriptionId,
      checkedDate: new Date().toISOString().slice(0, 10),
      usedInCycle,
      createdAt: new Date().toISOString(),
    };
    this.logs.set(log.logId, log);
    return log;
  }

  getLogsForSub(subscriptionId: string, year: number, month: number): SubscriptionLog[] {
    return Array.from(this.logs.values()).filter((l) => {
      const d = new Date(l.checkedDate);
      return l.subscriptionId === subscriptionId && d.getFullYear() === year && d.getMonth() === month;
    });
  }

  getLogCountForSub(subscriptionId: string, year: number, month: number): number {
    return this.getLogsForSub(subscriptionId, year, month).filter((l) => l.usedInCycle).length;
  }

  // ---- Cycle Reset ----

  resetCyclesIfNeeded(): number {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let count = 0;
    this.subs.forEach((sub, id) => {
      const nextBilling = new Date(sub.nextBillingDate);
      nextBilling.setHours(0, 0, 0, 0);
      if (today >= nextBilling) {
        const nextDate = new Date(nextBilling);
        if (sub.billingCycle === 'MONTHLY') nextDate.setMonth(nextDate.getMonth() + 1);
        else if (sub.billingCycle === 'WEEKLY') nextDate.setDate(nextDate.getDate() + 7);
        else nextDate.setFullYear(nextDate.getFullYear() + 1);
        this.subs.set(id, {
          ...sub,
          currentCycleUsed: false,
          nextBillingDate: nextDate.toISOString().slice(0, 10),
          updatedAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
        });
        count++;
      }
    });
    return count;
  }

  // ---- Notifications ----

  addNotification(n: Omit<NotificationQueue, 'notificationId'>): NotificationQueue {
    const notif: NotificationQueue = { ...n, notificationId: this.nextNotifId++ };
    this.notifications.set(notif.notificationId, notif);
    return notif;
  }

  getPendingNotifications(): NotificationQueue[] {
    return Array.from(this.notifications.values()).filter((n) => n.status === 'PENDING');
  }

  // ---- Settings ----

  getSettings(userId: string): UserSettings | undefined {
    return this.settings.get(userId);
  }

  updateSettings(userId: string, partial: Partial<UserSettings>): UserSettings | undefined {
    const existing = this.settings.get(userId);
    if (!existing) return undefined;
    const updated = { ...existing, ...partial, updatedAt: new Date().toISOString().slice(0, 19).replace('T', ' ') };
    this.settings.set(userId, updated);
    return updated;
  }

  private toKRW(s: UserSubscription): number {
    if (s.currency === 'KRW') return s.paymentAmount;
    return Math.round(s.paymentAmount * (exchangeRate[s.currency] || 1380));
  }
}

export function createDefaultDB(subs: UserSubscription[], logs: SubscriptionLog[], settings: UserSettings[]): SubsaveDB {
  return new SubsaveDB(subs, logs, settings);
}
