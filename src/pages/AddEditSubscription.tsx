import { useState } from 'react';
import type { UserSubscription, Category, BillingCycle } from '../types';
import { CATEGORY_LABEL } from '../types';
import { popularPresets } from '../mockData';

interface AddEditProps {
  editSub?: UserSubscription | null;
  onSave: (sub: Omit<UserSubscription, 'subscriptionId' | 'createdAt'> & { subscriptionId?: string }) => void;
  onCancel: () => void;
}

const categories: Category[] = ['OTT', 'MUSIC', 'WORK', 'BOOK', 'SHOPPING', 'LIFE', 'CUSTOM'];
const cycles: BillingCycle[] = ['MONTHLY', 'WEEKLY', 'YEARLY'];

function formatCurrency(amount: number): string {
  return amount.toLocaleString('ko-KR') + '원';
}

export default function AddEditSubscription({ editSub, onSave, onCancel }: AddEditProps) {
  const [step, setStep] = useState<'template' | 'form'>(editSub ? 'form' : 'template');
  const [searchTemplate, setSearchTemplate] = useState('');
  const [customName, setCustomName] = useState(editSub?.customName || '');
  const [category, setCategory] = useState<Category>(editSub?.category || 'OTT');
  const [paymentAmount, setPaymentAmount] = useState(editSub?.paymentAmount?.toString() || '');
  const [currency, setCurrency] = useState(editSub?.currency || 'KRW');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(editSub?.billingCycle || 'MONTHLY');
  const [nextDate, setNextDate] = useState(editSub?.nextBillingDate || '');
  const [paymentMethod, setPaymentMethod] = useState(editSub?.paymentMethod || '');
  const [memo, setMemo] = useState(editSub?.memo || '');
  const [presetId, setPresetId] = useState<number | undefined>(editSub?.presetId);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const todayStr = new Date().toISOString().slice(0, 10);

  const filteredPresets = popularPresets
    .filter((p) => p.brandName.toLowerCase().includes(searchTemplate.toLowerCase()))
    .slice(0, 5);

  const selectPreset = (p: typeof popularPresets[0]) => {
    setCustomName(p.brandName);
    setCategory(p.categoryTag);
    setPaymentAmount(p.priceTiers[0].price.toString());
    setBillingCycle('MONTHLY');
    setCurrency('KRW');
    setPresetId(p.presetId);
    setStep('form');
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!customName.trim()) errs.customName = '서비스명을 입력해주세요';
    else if (customName.trim().length > 30) errs.customName = '최대 30자까지 입력 가능합니다';
    if (!paymentAmount || isNaN(Number(paymentAmount)) || Number(paymentAmount) <= 0) errs.paymentAmount = '올바른 금액을 입력해주세요';
    if (!nextDate) errs.nextDate = '결제일을 선택해주세요';
    else if (nextDate < todayStr) errs.nextDate = '오늘 이후 날짜만 선택 가능합니다';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSave({
      ...(editSub ? { subscriptionId: editSub.subscriptionId } : {}),
      userId: editSub?.userId || 'u-001',
      presetId,
      customName: customName.trim(),
      category,
      paymentAmount: Number(paymentAmount),
      currency,
      billingCycle,
      firstBillingDate: editSub?.firstBillingDate || nextDate,
      nextBillingDate: nextDate,
      paymentMethod: paymentMethod || '직접 입력',
      memo: memo.trim() || undefined,
      isNotificationEnabled: editSub?.isNotificationEnabled ?? true,
      currentCycleUsed: editSub?.currentCycleUsed ?? false,
      lastCheckedDate: editSub?.lastCheckedDate,
      updatedAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
    });
  };

  if (step === 'template') {
    return (
      <div className="form-page">
        <div className="form-card">
          <h2>구독 추가</h2>
          <div className="form-group">
            <label>인기 서비스 검색</label>
            <input type="text" placeholder="서비스명 검색..." value={searchTemplate} onChange={(e) => setSearchTemplate(e.target.value)} />
            <p style={{ fontSize: 12, color: '#94A3B8', marginTop: 4 }}>템플릿을 선택하면 기본 정보가 자동 입력됩니다</p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 20 }}>
            {filteredPresets.length === 0
              ? <div style={{ textAlign: 'center', padding: 20, color: '#94A3B8' }}>일치하는 템플릿이 없습니다</div>
              : filteredPresets.map((p) => (
                  <div key={p.presetId} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 6, border: '1px solid #E2E8F0', cursor: 'pointer', transition: 'background 0.15s' }}
                    onClick={() => selectPreset(p)} onMouseEnter={(e) => (e.currentTarget.style.background = '#F8FAFC')} onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}>
                    <div className="cat-icon" style={{ width: 36, height: 36, background: '#3B82F6' }}>{p.brandName.charAt(0)}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500 }}>{p.brandName}</div>
                      <div style={{ fontSize: 13, color: '#64748B' }}>{formatCurrency(p.priceTiers[0].price)} / 월</div>
                    </div>
                    {p.cancellationUrl && <span className="badge badge-blue">해지 URL 제공</span>}
                  </div>
                ))}
          </div>
          <div style={{ position: 'relative', textAlign: 'center', marginBottom: 20 }}>
            <hr style={{ border: 'none', borderTop: '1px solid #E2E8F0' }} />
            <span style={{ position: 'relative', top: -10, background: '#fff', padding: '0 12px', fontSize: 13, color: '#94A3B8' }}>또는</span>
          </div>
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setStep('form')}>직접 입력하기</button>
          <div style={{ textAlign: 'center', marginTop: 12 }}>
            <button className="btn btn-ghost" onClick={onCancel}>취소</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="form-page">
      <div className="form-card">
        <h2>{editSub ? '구독 수정' : '구독 등록'}</h2>

        <div className="form-group">
          <label>서비스명 *</label>
          <input type="text" value={customName} onChange={(e) => { setCustomName(e.target.value); if (errors.customName) setErrors((p) => ({ ...p, customName: '' })); }} placeholder="서비스명 입력 (최대 30자)" maxLength={30} />
          {errors.customName && <span style={{ fontSize: 12, color: '#EF4444', marginTop: 4, display: 'block' }}>{errors.customName}</span>}
        </div>

        <div className="form-group">
          <label>카테고리</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {categories.map((c) => (
              <button key={c} className={`btn btn-sm ${category === c ? 'btn-primary' : 'btn-outline'}`} onClick={() => setCategory(c)}>{CATEGORY_LABEL[c]}</button>
            ))}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>결제 금액 *</label>
            <input type="number" value={paymentAmount} onChange={(e) => { setPaymentAmount(e.target.value); if (errors.paymentAmount) setErrors((p) => ({ ...p, paymentAmount: '' })); }} placeholder="금액" min="0" />
            {errors.paymentAmount && <span style={{ fontSize: 12, color: '#EF4444', marginTop: 4, display: 'block' }}>{errors.paymentAmount}</span>}
          </div>
          <div className="form-group">
            <label>통화</label>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              <option value="KRW">원 (KRW)</option>
              <option value="USD">달러 (USD)</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label>주기</label>
          <div style={{ display: 'flex', gap: 6 }}>
            {cycles.map((c) => (
              <button key={c} className={`btn btn-sm ${billingCycle === c ? 'btn-primary' : 'btn-outline'}`} onClick={() => setBillingCycle(c)}>
                {c === 'MONTHLY' ? '매월' : c === 'WEEKLY' ? '매주' : '매년'}
              </button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label>다음 결제일 *</label>
          <input type="date" value={nextDate} onChange={(e) => { setNextDate(e.target.value); if (errors.nextDate) setErrors((p) => ({ ...p, nextDate: '' })); }} min={todayStr} />
          {errors.nextDate && <span style={{ fontSize: 12, color: '#EF4444', marginTop: 4, display: 'block' }}>{errors.nextDate}</span>}
        </div>

        <div className="form-group">
          <label>결제 수단</label>
          <input type="text" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} placeholder="예: 카카오페이, 신한카드" />
        </div>

        <div className="form-group">
          <label>메모</label>
          <textarea value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="메모를 입력하세요" rows={3} />
        </div>

        <div className="form-actions">
          <button className="btn btn-outline" onClick={onCancel}>취소</button>
          <button className="btn btn-primary" onClick={handleSubmit}>{editSub ? '수정 완료' : '등록 완료'}</button>
        </div>
      </div>
    </div>
  );
}
