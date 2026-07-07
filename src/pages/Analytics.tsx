import { useState, useMemo } from 'react';
import type { UserSubscription, PeriodFilter } from '../types';
import { CATEGORY_LABEL } from '../types';
import { categoryColors } from '../mockData';
import { formatCurrency, convertToKRW, calcEfficiencyScore, getEfficiencyGrade } from '../services/scheduler';

interface AnalyticsProps {
  subscriptions: UserSubscription[];
}

const periods: PeriodFilter[] = ['이번 달', '지난달', '최근 3개월', '올 한 해'];

const gradeConfig = {
  green: { label: '베스트', color: '#059669', bg: '#D1FAE5' },
  yellow: { label: '주의', color: '#D97706', bg: '#FEF3C7' },
  red: { label: '경고', color: '#DC2626', bg: '#FEE2E2' },
};

function DonutChart({ data }: { data: { label: string; value: number; color: string }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return <div style={{ textAlign: 'center', padding: 40, color: '#94A3B8' }}>데이터가 없습니다</div>;
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 24, justifyContent: 'center' }}>
      <svg width="200" height="200" viewBox="0 0 200 200">
        <circle cx="100" cy="100" r={radius} fill="none" stroke="#F1F5F9" strokeWidth="32" />
        {data.map((d) => {
          const segment = (d.value / total) * circumference;
          const dashOffset = offset;
          offset += segment;
          return (
            <circle key={d.label} cx="100" cy="100" r={radius} fill="none" stroke={d.color} strokeWidth="32"
              strokeDasharray={`${segment} ${circumference - segment}`} strokeDashoffset={-dashOffset}
              transform="rotate(-90 100 100)" style={{ transition: 'stroke-dashoffset 0.5s' }} />
          );
        })}
      </svg>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 28, fontWeight: 700, color: '#1E293B' }}>{formatCurrency(total)}</div>
        <div style={{ fontSize: 13, color: '#64748B' }}>총 지출</div>
      </div>
    </div>
  );
}

function getMonthRange(period: PeriodFilter): { year: number; month: number }[] {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  switch (period) {
    case '이번 달': return [{ year: y, month: m }];
    case '지난달': {
      const pm = m === 0 ? 11 : m - 1;
      const py = m === 0 ? y - 1 : y;
      return [{ year: py, month: pm }];
    }
    case '최근 3개월': {
      const result = [];
      for (let i = 0; i < 3; i++) {
        let tm = m - i;
        let ty = y;
        if (tm < 0) { tm += 12; ty--; }
        result.push({ year: ty, month: tm });
      }
      return result;
    }
    case '올 한 해': {
      const result = [];
      for (let i = 0; i <= m; i++) result.push({ year: y, month: i });
      return result;
    }
  }
}

export default function Analytics({ subscriptions }: AnalyticsProps) {
  const [period, setPeriod] = useState<PeriodFilter>('이번 달');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showCancelled, setShowCancelled] = useState(false);

  const { categoryData, efficiencyList, thisMonthTotal, prevMonthTotal, unusedLongTerm } = useMemo(() => {
    const active = subscriptions.filter((s) => s.isNotificationEnabled);
    const months = getMonthRange(period);

    const catMap: Record<string, number> = {};
    months.forEach(({ year, month }) => {
      active
        .filter((s) => {
          const d = new Date(s.nextBillingDate);
          return d.getFullYear() === year && d.getMonth() === month;
        })
        .forEach((s) => {
          catMap[s.category] = (catMap[s.category] || 0) + convertToKRW(s.paymentAmount, s.currency);
        });
    });
    const categoryData = Object.entries(catMap).map(([label, value]) => ({
      label: CATEGORY_LABEL[label as keyof typeof CATEGORY_LABEL] || label,
      value,
      color: categoryColors[label] || '#6B7280',
    }));

    const efficiencyList = [...active]
      .map((s) => ({ sub: s, score: calcEfficiencyScore(s), grade: getEfficiencyGrade(calcEfficiencyScore(s)) }))
      .sort((a, b) => a.score - b.score);

    const now = new Date();
    const thisM = now.getMonth();
    const thisY = now.getFullYear();
    const thisMonthTotal = active
      .filter((s) => { const d = new Date(s.nextBillingDate); return d.getMonth() === thisM && d.getFullYear() === thisY; })
      .reduce((sum, s) => sum + convertToKRW(s.paymentAmount, s.currency), 0);
    const prevMonth = thisM === 0 ? 11 : thisM - 1;
    const prevYear = thisM === 0 ? thisY - 1 : thisY;
    const prevMonthTotal = active
      .filter((s) => { const d = new Date(s.nextBillingDate); return d.getMonth() === prevMonth && d.getFullYear() === prevYear; })
      .reduce((sum, s) => sum + convertToKRW(s.paymentAmount, s.currency), 0);

    const unusedLongTerm = active.filter((s) => !s.currentCycleUsed).length;
    return { categoryData, efficiencyList, thisMonthTotal, prevMonthTotal, unusedLongTerm };
  }, [subscriptions, period]);

  const diff = thisMonthTotal - prevMonthTotal;
  const catLabelSet = new Set(categoryData.map((d) => d.label));
  const categoryFiltered = selectedCategory && catLabelSet.has(selectedCategory)
    ? subscriptions.filter((s) => s.isNotificationEnabled && CATEGORY_LABEL[s.category] === selectedCategory)
    : [];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {periods.map((p) => (
            <button key={p} className={`btn btn-sm ${period === p ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPeriod(p)}>{p}</button>
          ))}
        </div>
        <div style={{ fontSize: 14, color: '#64748B', marginLeft: 'auto' }}>
          지난달보다 <strong style={{ color: diff >= 0 ? '#EF4444' : '#22C55E' }}>{diff >= 0 ? '▲' : '▼'} {formatCurrency(Math.abs(diff))}</strong>
          {diff >= 0 ? ' 늘어났어요' : ' 줄었어요'}
        </div>
      </div>

      <div className="analytics-grid">
        <div className="card">
          <div className="card-header">카테고리별 지출 비율</div>
          <div className="card-body">
            <DonutChart data={categoryData} />
            <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {categoryData.map((d) => (
                <div key={d.label} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '4px 8px', borderRadius: 4, background: selectedCategory === d.label ? '#F1F5F9' : 'transparent' }}
                  onClick={() => setSelectedCategory(selectedCategory === d.label ? null : d.label)}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: d.color, flexShrink: 0 }} />
                  <span style={{ flex: 1, fontSize: 13 }}>{d.label}</span>
                  <span style={{ fontSize: 12, color: '#64748B', width: 40, textAlign: 'right' }}>{((d.value / categoryData.reduce((s, c) => s + c.value, 0)) * 100).toFixed(0)}%</span>
                  <span style={{ fontSize: 13, fontWeight: 500, width: 80, textAlign: 'right' }}>{formatCurrency(d.value)}</span>
                </div>
              ))}
            </div>
            {categoryFiltered.length > 0 && (
              <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{selectedCategory} 상세</div>
                {categoryFiltered.map((sub) => (
                  <div key={sub.subscriptionId} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13 }}>
                    <span>{sub.customName}</span><span style={{ fontWeight: 500 }}>{formatCurrency(sub.paymentAmount, sub.currency)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">가성비 분석</div>
          <div className="card-body" style={{ padding: 0 }}>
            {efficiencyList.slice(0, 5).map((item, i) => {
              const cfg = gradeConfig[item.grade];
              return (
                <div key={item.sub.subscriptionId} style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px',
                  borderBottom: i < 4 ? '1px solid #E2E8F0' : 'none', background: item.grade === 'red' ? '#FFF5F5' : 'transparent'
                }}>
                  <div style={{ width: 24, height: 24, borderRadius: '50%', background: i < 3 ? '#F1F5F9' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#64748B' }}>{i + 1}</div>
                  <div className="cat-icon" style={{ width: 32, height: 32, fontSize: 12, backgroundColor: categoryColors[item.sub.category] }}>{item.sub.customName.charAt(0)}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, fontSize: 14 }}>{item.sub.customName}</div>
                    <div style={{ fontSize: 12, color: '#94A3B8' }}>
                      {!item.sub.currentCycleUsed
                        ? `이번 달 접속 0회 (${formatCurrency(item.sub.paymentAmount, item.sub.currency)} 낭비 중)`
                        : `주기 내 사용 완료 (${formatCurrency(item.sub.paymentAmount, item.sub.currency)})`}
                    </div>
                  </div>
                  <div style={{ padding: '2px 8px', borderRadius: 999, fontSize: 12, fontWeight: 600, color: cfg.color, background: cfg.bg }}>{item.score}점</div>
                  <span className="badge" style={{ background: cfg.color, color: '#fff', minWidth: 44, textAlign: 'center' }}>{cfg.label}</span>
                </div>
              );
            })}
            {efficiencyList.length === 0 && (
              <div style={{ textAlign: 'center', padding: 32, color: '#94A3B8' }}>분석할 데이터가 없습니다</div>
            )}
          </div>
        </div>
      </div>

      {unusedLongTerm >= 2 && (
        <div className="card" style={{ borderLeft: '4px solid #EF4444' }}>
          <div className="card-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <strong style={{ fontSize: 15 }}>미사용 서비스가 {unusedLongTerm}개 있어요!</strong>
              <p style={{ fontSize: 13, color: '#64748B', marginTop: 2 }}>지금 바로 해지 예약하고 비용을 절감하세요</p>
            </div>
            <button className="btn btn-danger" onClick={() => setShowCancelled(true)}>해지 예약하기</button>
          </div>
        </div>
      )}
      {showCancelled && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, padding: '12px 20px', background: '#065F46', color: '#fff', borderRadius: 8, fontSize: 14, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 400 }}>
          해지 예약이 완료되었습니다.
        </div>
      )}
    </div>
  );
}
