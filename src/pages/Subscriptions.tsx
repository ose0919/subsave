import { useState, useMemo } from 'react';
import type { UserSubscription, SortOption } from '../types';
import { CATEGORY_LABEL } from '../types';
import { categoryColors } from '../mockData';
import { formatCurrency, getDDay } from '../services/scheduler';

interface SubscriptionsProps {
  subscriptions: UserSubscription[];
  onEditSubscription: (sub: UserSubscription) => void;
  onToggleUsage: (id: string) => void;
  onDeleteSubscription?: (id: string) => void;
}

export default function Subscriptions({ subscriptions, onEditSubscription, onToggleUsage, onDeleteSubscription }: SubscriptionsProps) {
  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('결제일순');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let list = subscriptions.filter((s) => s.isNotificationEnabled);
    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      list = list.filter((s) => s.customName.toLowerCase().includes(q));
    }
    switch (sortBy) {
      case '결제일순':
        list.sort((a, b) => new Date(a.nextBillingDate).getTime() - new Date(b.nextBillingDate).getTime());
        break;
      case '금액 높은순':
        list.sort((a, b) => b.paymentAmount - a.paymentAmount);
        break;
      case '등록일순':
        list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        break;
    }
    return list;
  }, [subscriptions, searchText, sortBy]);

  const handleDelete = (id: string) => {
    if (onDeleteSubscription) onDeleteSubscription(id);
    setShowDeleteConfirm(null);
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 260px' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}>
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input type="text" placeholder="서비스 검색..." value={searchText} onChange={(e) => setSearchText(e.target.value)}
            style={{ width: '100%', padding: '9px 12px 9px 36px', border: '1px solid #E2E8F0', borderRadius: 6, fontSize: 14, background: '#fff' }} />
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {(['결제일순', '금액 높은순', '등록일순'] as SortOption[]).map((opt) => (
            <button key={opt} className={`btn btn-sm ${sortBy === opt ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSortBy(opt)}>{opt}</button>
          ))}
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>서비스</th>
              <th>카테고리</th>
              <th>결제 금액</th>
              <th>주기</th>
              <th>다음 결제일</th>
              <th>D-Day</th>
              <th>사용 여부</th>
              <th>액션</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={8}><div className="empty"><strong>구독 서비스가 없습니다</strong><span>새 구독을 추가해보세요</span></div></td></tr>
            ) : (
              filtered.map((sub) => {
                const dday = getDDay(sub.nextBillingDate);
                const ddayText = dday === 0 ? 'D-Day' : dday < 0 ? `D+${Math.abs(dday)}` : `D-${dday}`;
                return (
                  <tr key={sub.subscriptionId}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="cat-icon" style={{ width: 32, height: 32, fontSize: 12, backgroundColor: categoryColors[sub.category] }}>{sub.customName.charAt(0)}</div>
                        <div>
                          <div style={{ fontWeight: 500 }}>{sub.customName}</div>
                          <div style={{ fontSize: 12, color: '#94A3B8' }}>{sub.paymentMethod || '-'}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="badge badge-blue">{CATEGORY_LABEL[sub.category]}</span></td>
                    <td style={{ fontWeight: 600 }}>{formatCurrency(sub.paymentAmount, sub.currency)}</td>
                    <td>{sub.billingCycle === 'MONTHLY' ? '매월' : sub.billingCycle === 'WEEKLY' ? '매주' : '매년'}</td>
                    <td>{sub.nextBillingDate}</td>
                    <td><span className={`badge ${dday <= 3 ? 'badge-red' : dday <= 7 ? 'badge-orange' : 'badge-blue'}`}>{ddayText}</span></td>
                    <td>
                      <button className="toggle-used" onClick={() => onToggleUsage(sub.subscriptionId)} style={{ color: sub.currentCycleUsed ? '#22C55E' : '#94A3B8' }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill={sub.currentCycleUsed ? '#22C55E' : 'none'} stroke="currentColor" strokeWidth="2">
                          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
                        </svg>
                        {sub.currentCycleUsed ? '사용함' : '미사용'}
                      </button>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => onEditSubscription(sub)}>수정</button>
                        <button className="btn btn-ghost btn-sm" style={{ color: '#EF4444' }} onClick={() => setShowDeleteConfirm(sub.subscriptionId)}>삭제</button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showDeleteConfirm && (
        <div className="modal-overlay" onClick={() => setShowDeleteConfirm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ width: 380 }}>
            <div className="modal-header" style={{ padding: '20px 24px 12px' }}>
              <h3>구독 삭제</h3>
              <button className="modal-close" onClick={() => setShowDeleteConfirm(null)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="modal-body">
              <p style={{ color: '#64748B', fontSize: 14 }}>
                해당 구독을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
              </p>
            </div>
            <div className="modal-actions" style={{ borderTop: 'none', paddingTop: 0 }}>
              <button className="btn btn-outline" onClick={() => setShowDeleteConfirm(null)}>취소</button>
              <button className="btn btn-danger" onClick={() => handleDelete(showDeleteConfirm)}>삭제하기</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
