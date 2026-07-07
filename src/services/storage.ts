import type { UserSubscription, UserSettings, SubscriptionLog, ScheduledNotification } from '../types';
import { mockSubscriptions, mockLogs, defaultSettings } from '../mockData';
import { cycleResetIfNeeded } from './scheduler';

const KEYS = {
  subscriptions: 'subsave_subs',
  logs: 'subsave_logs',
  settings: 'subsave_settings',
  notifications: 'subsave_notifications',
};

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch { /* quota exceeded – silently fail */ }
}

export function loadSubscriptions(): UserSubscription[] {
  return load<UserSubscription[]>(KEYS.subscriptions, mockSubscriptions).map((s) => cycleResetIfNeeded(s));
}

export function saveSubscriptions(subs: UserSubscription[]): void {
  save(KEYS.subscriptions, subs);
}

export function loadLogs(): SubscriptionLog[] {
  return load<SubscriptionLog[]>(KEYS.logs, mockLogs);
}

export function saveLogs(logs: SubscriptionLog[]): void {
  save(KEYS.logs, logs);
}

export function loadSettings(): UserSettings {
  return load<UserSettings>(KEYS.settings, defaultSettings);
}

export function saveSettings(s: UserSettings): void {
  save(KEYS.settings, s);
}

export function loadNotifications(): ScheduledNotification[] {
  return load<ScheduledNotification[]>(KEYS.notifications, []);
}

export function saveNotifications(ns: ScheduledNotification[]): void {
  save(KEYS.notifications, ns);
}

export function getNewSubscriptionId(): string {
  return 's-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
}

export function clearAll(): void {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
}
