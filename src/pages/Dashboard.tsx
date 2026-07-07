import { useMemo } from 'react';
import type { UserSubscription } from '../types';
import { CATEGORY_LABEL } from '../types';
import { categoryColors } from '../mockData';
import { getDDay, formatCurrency, convertToKRW } from '../services/scheduler';

interface DashboardProps {
  subscriptions: UserSubscription[];
  onSelectSubscription: (sub: UserSubscription) => void;
}

export default function Dashboard({ subscriptions, onSelectSubscription }: DashboardProps) {
  const today = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }, []);
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const { thisMonthPaid, thisMonthPending, activeCount, upcomingList, unusedBanner } = useMemo(() => {
    const active = subscriptions.filter((s) => s.isNotificationEnabled);
    const thisMonth = active.filter((s) => {
      const d = new Date(s.nextBillingDate);
      return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
    });
    const paidTotal = thisMonth.filter((s) => new Date(s.nextBillingDate) < today)
      .reduce((sum, s) => sum + convertToKRW(s.paymentAmount, s.currency), 0);
    const pendingTotal = thisMonth.filter((s) => new Date(s.nextBillingDate) >= today)
      .reduce((sum, s) => sum + convertToKRW(s.paymentAmount, s.currency), 0);
    const sorted = [...active].sort((a, b) => new Date(a.nextBillingDate).getTime() - new Date(b.nextBillingDate).getTime());
    const upcomingList = sorted.filter((s) => new Date(s.nextBillingDate) >= today).slice(0, 4);
    const unused = active.filter((s) => {
      if (s.currentCycleUsed) return false;
      if (!s.lastCheckedDate) return true;
      return Math.floor((today.getTime() - new Date(s.lastCheckedDate).getTime()) / (1000 * 60 * 60 * 24)) >= 30;
    }).sort((a, b) => {
      const daysA = a.lastCheckedDate ? Math.floor((today.getTime() - new Date(a.lastCheckedDate).getTime()) / (1000 * 60 * 60 * 24)) : 60;
      const daysB = b.lastCheckedDate ? Math.floor((today.getTime() - new Date(b.lastCheckedDate).getTime()) / (1000 * 60 * 60 * 24)) : 60;
      return (daysB * b.paymentAmount) - (daysA * a.paymentAmount);
    });
    return {
      thisMonthPaid: paidTotal, thisMonthPending: pendingTotal,
      activeCount: active.length, upcomingList,
      unusedBanner: unused.length > 0 ? unused[0] : null,
    };
  }, [subscriptions, currentMonth, currentYear, today]);

  return (
    <div>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="label">이번 달 결제 완료</div>
          <div className="value" style={{ color: '#15803D' }}>{formatCurrency(thisMonthPaid)}</div>
          <div className="sub">지난 내역 기준</div>
        </div>
        <div className="stat-card">
          <div className="label">남은 결제 예정</div>
          <div className="value" style={{ color: '#D97706' }}>{formatCurrency(thisMonthPending)}</div>
          <div className="sub">이번 달 남은 결제</div>
        </div>
        <div className="stat-card">
          <div className="label">총 구독 서비스</div>
          <div className="value" style={{ color: '#2563EB' }}>{activeCount}개</div>
          <div className="sub">활성 구독</div>
        </div>
        <div className="stat-card">
          <div className="label">이번 달 총 예상</div>
          <div className="value">{formatCurrency(thisMonthPaid + thisMonthPending)}</div>
          <div className="sub">KRW 기준</div>
        </div>
      </div>

      {unusedBanner && (
        <div className="card" style={{ marginBottom: 24, cursor: 'pointer', borderLeft: '4px solid #F97316' }} onClick={() => onSelectSubscription(unusedBanner)}>
          <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F97316" strokeWidth="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <div style={{ flex: 1, fontSize: 14 }}>
              <strong>{unusedBanner.customName}</strong>를 30일 이상 안 쓰셨어요!
              <span style={{ color: '#F97316', marginLeft: 8, fontWeight: 600 }}>{formatCurrency(unusedBanner.paymentAmount, unusedBanner.currency)}을 아낄 수 있습니다.</span>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">다가오는 결제</div>
        <div className="card-body" style={{ padding: 0 }}>
          {upcomingList.length === 0 ? (
            <div className="empty" style={{ padding: 32 }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
              <strong>다가오는 결제가 없습니다</strong>
            </div>
          ) : (
            <div className="dday-list" style={{ padding: 8 }}>
              {upcomingList.map((sub) => {
                const dday = getDDay(sub.nextBillingDate);
                const ddayText = dday === 0 ? 'D-Day' : dday < 0 ? `D+${Math.abs(dday)}` : `D-${dday}`;
                return (
                  <div key={sub.subscriptionId} className="dday-item" onClick={() => onSelectSubscription(sub)}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div className="cat-icon" style={{ backgroundColor: categoryColors[sub.category] || '#6B7280' }}>{sub.customName.charAt(0)}</div>
                      <div>
                        <div style={{ fontWeight: 500 }}>{sub.customName}</div>
                        <div style={{ fontSize: 13, color: '#64748B' }}>{sub.paymentMethod || CATEGORY_LABEL[sub.category]}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className={`badge ${dday <= 3 ? 'badge-red' : 'badge-orange'}`} style={{ marginBottom: 4 }}>{ddayText}</div>
                      <div style={{ fontWeight: 600 }}>{formatCurrency(sub.paymentAmount, sub.currency)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
