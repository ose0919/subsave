import { useState } from 'react';
import type { UserSettings } from '../types';

interface SettingsProps {
  settings: UserSettings;
  onSave: (s: UserSettings) => void;
  onRunScheduler?: () => void;
}

const weekDays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const dayLabels: Record<string, string> = { MON: '월요일', TUE: '화요일', WED: '수요일', THU: '목요일', FRI: '금요일', SAT: '토요일', SUN: '일요일' };

export default function Settings({ settings, onSave, onRunScheduler }: SettingsProps) {
  const [local, setLocal] = useState<UserSettings>({ ...settings });
  const [testMsg, setTestMsg] = useState('');

  const update = (partial: Partial<UserSettings>) => {
    const next = { ...local, ...partial };
    setLocal(next);
    onSave(next);
  };

  const handleTest = () => {
    setTestMsg('테스트 알림이 전송되었습니다!');
    setTimeout(() => setTestMsg(''), 3000);
  };

  return (
    <div style={{ maxWidth: 720 }}>
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">알림 채널</div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0' }}>
            <div><div style={{ fontWeight: 500 }}>앱 푸시 알림</div><div style={{ fontSize: 13, color: '#64748B' }}>모바일 푸시로 알림을 받습니다</div></div>
            <button className={`toggle ${local.pushEnabled ? 'on' : ''}`} onClick={() => update({ pushEnabled: !local.pushEnabled })} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderTop: '1px solid #E2E8F0' }}>
            <div><div style={{ fontWeight: 500 }}>알림톡 (카카오톡)</div><div style={{ fontSize: 13, color: '#64748B' }}>카카오톡으로 알림을 받습니다</div></div>
            <button className={`toggle ${local.kakaotalkEnabled ? 'on' : ''}`} onClick={() => update({ kakaotalkEnabled: !local.kakaotalkEnabled })} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderTop: '1px solid #E2E8F0' }}>
            <div><div style={{ fontWeight: 500 }}>이메일 알림</div><div style={{ fontSize: 13, color: '#64748B' }}>등록된 이메일로 알림을 받습니다</div></div>
            <button className={`toggle ${local.emailEnabled ? 'on' : ''}`} onClick={() => update({ emailEnabled: !local.emailEnabled })} />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">결제 리마인더</div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0' }}>
            <span>결제 3일 전 알림</span>
            <button className={`toggle ${local.reminderD3 ? 'on' : ''}`} onClick={() => update({ reminderD3: !local.reminderD3 })} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid #E2E8F0' }}>
            <span>결제 1일 전 알림</span>
            <button className={`toggle ${local.reminderD1 ? 'on' : ''}`} onClick={() => update({ reminderD1: !local.reminderD1 })} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid #E2E8F0' }}>
            <span>결제 당일 알림</span>
            <button className={`toggle ${local.reminderD0 ? 'on' : ''}`} onClick={() => update({ reminderD0: !local.reminderD0 })} />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">스마트 미사용 체크인</div>
        <div className="card-body" style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, color: '#64748B', marginBottom: 6 }}>체크인 요일</label>
            <select className="btn btn-outline" style={{ padding: '8px 12px' }} value={local.checkInDay} onChange={(e) => update({ checkInDay: e.target.value })}>
              {weekDays.map((d) => (<option key={d} value={d}>{dayLabels[d]}</option>))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, color: '#64748B', marginBottom: 6 }}>체크인 시간</label>
            <input type="time" className="btn btn-outline" style={{ padding: '8px 12px' }} value={local.checkInTime} onChange={(e) => update({ checkInTime: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">알림 테스트</div>
        <div className="card-body" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-outline" onClick={handleTest}>테스트 알림 받아보기</button>
          {onRunScheduler && <button className="btn btn-primary" onClick={onRunScheduler}>알림 배치 실행 (시뮬레이션)</button>}
          {testMsg && <div style={{ padding: '8px 16px', background: '#DCFCE7', color: '#15803D', borderRadius: 6, fontSize: 13 }}>{testMsg}</div>}
        </div>
      </div>

      <div className="card">
        <div className="card-header">계정 및 연동</div>
        <div className="card-body">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0' }}>
            <div><div style={{ fontWeight: 500 }}>간편 결제 내역 자동 불러오기</div><div style={{ fontSize: 13, color: '#64748B' }}>연동된 계좌/카드의 결제 내역을 자동으로 불러옵니다</div></div>
            <button className="toggle" />
          </div>
        </div>
      </div>

      <div style={{ textAlign: 'center', padding: '24px 0', fontSize: 13, color: '#94A3B8' }}>
        SubSave (구독구조대) v1.0.0
      </div>
    </div>
  );
}
