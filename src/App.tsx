import { useState, useCallback, useEffect } from 'react';
import type { UserSubscription, UserSettings, ScheduledNotification } from './types';
import { CATEGORY_LABEL } from './types';
import { categoryColors } from './mockData';
import { getCancellationFallbackUrl, formatCurrency, generateReminderNotifications, generateCheckinNotifications } from './services/scheduler';
import {
  loadSubscriptions, saveSubscriptions,
  loadLogs, saveLogs,
  loadSettings, saveSettings,
  loadNotifications, saveNotifications,
  getNewSubscriptionId,
} from './services/storage';
import type { ExtractedCandidate } from './services/parser';
import Dashboard from './pages/Dashboard';
import Subscriptions from './pages/Subscriptions';
import AddEditSubscription from './pages/AddEditSubscription';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import ImportTool from './pages/ImportTool';
import NotificationsPanel from './pages/NotificationsPanel';
import './App.css';

type Page = 'dashboard' | 'subscriptions' | 'analytics' | 'import' | 'settings';

interface NavItem {
  id: Page;
  label: string;
  icon: string;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: '대시보드', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  { id: 'subscriptions', label: '구독 목록', icon: 'M4 6h16M4 10h16M4 14h16M4 18h16' },
  { id: 'analytics', label: '분석 리포트', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
  { id: 'import', label: '가져오기', icon: 'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3' },
  { id: 'settings', label: '알림 및 설정', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' },
];

const pageLabels: Record<Page, string> = {
  dashboard: '대시보드',
  subscriptions: '구독 목록',
  analytics: '분석 리포트',
  import: '가져오기',
  settings: '알림 및 설정',
};

export default function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [subscriptions, setSubscriptions] = useState<UserSubscription[]>(() => loadSubscriptions());
  const [logs, setLogs] = useState(loadLogs);
  const [settings, setSettings] = useState<UserSettings>(loadSettings);
  const [notificationHistory, setNotificationHistory] = useState<ScheduledNotification[]>(loadNotifications);
  const [editSub, setEditSub] = useState<UserSubscription | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedSub, setSelectedSub] = useState<UserSubscription | null>(null);

  useEffect(() => { saveSubscriptions(subscriptions); }, [subscriptions]);
  useEffect(() => { saveLogs(logs); }, [logs]);
  useEffect(() => { saveSettings(settings); }, [settings]);
  useEffect(() => { saveNotifications(notificationHistory); }, [notificationHistory]);

  const handleToggleUsage = useCallback((id: string) => {
    setSubscriptions((prev) =>
      prev.map((s) =>
        s.subscriptionId === id
          ? { ...s, currentCycleUsed: !s.currentCycleUsed, lastCheckedDate: new Date().toISOString().slice(0, 10), updatedAt: new Date().toISOString().slice(0, 19).replace('T', ' ') }
          : s
      )
    );
    setLogs((prev) => {
      const sub = subscriptions.find((s) => s.subscriptionId === id);
      if (!sub) return prev;
      return [...prev, { logId: Date.now(), subscriptionId: id, checkedDate: new Date().toISOString().slice(0, 10), usedInCycle: !sub.currentCycleUsed, createdAt: new Date().toISOString() }];
    });
  }, [subscriptions]);

  const handleDeleteSubscription = useCallback((id: string) => {
    setSubscriptions((prev) => prev.filter((s) => s.subscriptionId !== id));
  }, []);

  const handleEditSubscription = useCallback((sub: UserSubscription) => {
    setEditSub(sub);
    setShowAdd(true);
  }, []);

  const handleSave = useCallback(
    (data: Omit<UserSubscription, 'subscriptionId' | 'createdAt'> & { subscriptionId?: string }) => {
      setSubscriptions((prev) => {
        if (data.subscriptionId) {
          return prev.map((s) => (s.subscriptionId === data.subscriptionId ? { ...s, ...data, subscriptionId: s.subscriptionId } : s));
        }
        const newSub: UserSubscription = {
          ...(data as Omit<UserSubscription, 'subscriptionId' | 'createdAt'>),
          subscriptionId: getNewSubscriptionId(),
          createdAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
        };
        return [...prev, newSub];
      });
      setShowAdd(false);
      setEditSub(null);
      setPage('dashboard');
    },
    []
  );

  const runScheduler = useCallback((): ScheduledNotification[] => {
    const reminders = generateReminderNotifications(subscriptions, settings);
    const checkins = generateCheckinNotifications(subscriptions, settings);
    const all = [...reminders, ...checkins];
    if (all.length > 0) {
      setNotificationHistory((prev) => [...all, ...prev].slice(0, 50));
    }
    return all;
  }, [subscriptions, settings]);

  const handleOpenUrl = (name: string, presetId?: number) => {
    const url = getCancellationFallbackUrl(name, presetId);
    if (url) window.open(url, '_blank');
  };

  const handleImport = useCallback((candidates: ExtractedCandidate[]) => {
    setSubscriptions((prev) => {
      const newSubs = candidates.map((c) => ({
        subscriptionId: getNewSubscriptionId(),
        userId: 'u-001',
        presetId: c.presetId,
        customName: c.brandName,
        category: c.category || 'CUSTOM',
        paymentAmount: c.amount,
        currency: c.currency,
        billingCycle: 'MONTHLY' as const,
        firstBillingDate: c.date || new Date().toISOString().slice(0, 10),
        nextBillingDate: c.date || new Date().toISOString().slice(0, 10),
        paymentMethod: c.paymentMethod || '직접 입력',
        isNotificationEnabled: true,
        currentCycleUsed: false,
        createdAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
        updatedAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
      }));
      return [...prev, ...newSubs];
    });
  }, []);

  const renderPage = () => {
    if (showAdd) {
      return (
        <AddEditSubscription
          editSub={editSub}
          onSave={handleSave}
          onCancel={() => { setShowAdd(false); setEditSub(null); }}
        />
      );
    }
    switch (page) {
      case 'dashboard':
        return <Dashboard subscriptions={subscriptions} onSelectSubscription={setSelectedSub} />;
      case 'subscriptions':
        return <Subscriptions subscriptions={subscriptions} onEditSubscription={handleEditSubscription} onToggleUsage={handleToggleUsage} onDeleteSubscription={handleDeleteSubscription} />;
      case 'analytics':
        return <Analytics subscriptions={subscriptions} />;
      case 'import':
        return <ImportTool onImport={handleImport} existingNames={subscriptions.map((s) => s.customName)} />;
      case 'settings':
        return <Settings settings={settings} onSave={setSettings} onRunScheduler={runScheduler} />;
    }
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">S</div>
          <div className="sidebar-logo-text">
            <strong>SubSave</strong>
            <span>구독구조대</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button key={item.id} className={`sidebar-item ${page === item.id ? 'active' : ''}`} onClick={() => setPage(item.id)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={item.icon} /></svg>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="sidebar-version">v1.0.0</span>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <h1 className="topbar-title">{pageLabels[page]}</h1>
          </div>
          <div className="topbar-right">
            {page === 'dashboard' && (
              <>
                <button className="topbar-btn" onClick={() => setShowAdd(true)}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                  구독 추가
                </button>
                <button className="topbar-btn icon" onClick={() => setShowNotifications(true)} title="알림 내역">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                </button>
              </>
            )}
            <div className="topbar-user">
              <div className="topbar-avatar">S</div>
            </div>
          </div>
        </header>

        <main className="content">
          {renderPage()}
        </main>
      </div>

      {showNotifications && (
        <NotificationsPanel
          history={notificationHistory}
          onClose={() => setShowNotifications(false)}
          onRunScheduler={runScheduler}
        />
      )}

      {selectedSub && (
        <div className="modal-overlay" onClick={() => setSelectedSub(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-icon" style={{ backgroundColor: categoryColors[selectedSub.category] }}>{selectedSub.customName.charAt(0)}</div>
              <div>
                <h3>{selectedSub.customName}</h3>
                <span style={{ fontSize: 13, color: '#6B7280' }}>{CATEGORY_LABEL[selectedSub.category]}</span>
              </div>
              <button className="modal-close" onClick={() => setSelectedSub(null)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-field"><label>결제일</label><span>{selectedSub.nextBillingDate.slice(0, 7)}-{new Date(selectedSub.nextBillingDate).getDate()}일</span></div>
                <div className="detail-field"><label>결제 금액</label><span>{formatCurrency(selectedSub.paymentAmount, selectedSub.currency)}</span></div>
                <div className="detail-field"><label>결제 수단</label><span>{selectedSub.paymentMethod || '-'}</span></div>
                <div className="detail-field"><label>주기</label><span>{selectedSub.billingCycle === 'MONTHLY' ? '매월' : selectedSub.billingCycle === 'WEEKLY' ? '매주' : '매년'}</span></div>
                <div className="detail-field"><label>다음 결제</label><span>{selectedSub.nextBillingDate}</span></div>
                <div className="detail-field"><label>사용 여부</label><span className={`badge ${selectedSub.currentCycleUsed ? 'badge-green' : 'badge-red'}`}>{selectedSub.currentCycleUsed ? '사용함' : '미사용'}</span></div>
                {selectedSub.memo && <div className="detail-field"><label>메모</label><span>{selectedSub.memo}</span></div>}
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => { const s = selectedSub; setSelectedSub(null); handleEditSubscription(s); }}>수정하기</button>
              <button className="btn btn-danger" onClick={() => handleOpenUrl(selectedSub.customName, selectedSub.presetId)}>바로 해지하기</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
