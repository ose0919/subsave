import { useState } from 'react';
import type { ScheduledNotification } from '../types';

interface NotificationsPanelProps {
  history: ScheduledNotification[];
  onClose: () => void;
  onRunScheduler: () => ScheduledNotification[];
}

export default function NotificationsPanel({ history, onClose, onRunScheduler }: NotificationsPanelProps) {
  const [preview, setPreview] = useState<ScheduledNotification[]>([]);
  const [showPreview, setShowPreview] = useState(false);

  const handlePreview = () => {
    const result = onRunScheduler();
    setPreview(result);
    setShowPreview(true);
  };

  return (
    <div className="notif-overlay" onClick={onClose}>
      <div className="notif-panel" onClick={(e) => e.stopPropagation()}>
        <div className="notif-header">
          <h3>알림 내역</h3>
          <button className="notif-close" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>

        <div className="notif-body">
          <div className="notif-run">
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handlePreview}>
              현재 기준 알림 미리보기
            </button>
          </div>

          {showPreview && preview.length === 0 && (
            <div style={{ textAlign: 'center', padding: 24, color: '#94A3B8', fontSize: 14 }}>발송할 알림이 없습니다.</div>
          )}

          {showPreview && preview.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#64748B', marginBottom: 8 }}>실시간 발송 예정</div>
              {preview.map((n, i) => (
                <div key={`preview-${i}`} className="notif-item">
                  <div>
                    <span className={`notif-type ${n.type}`}>{n.type === 'reminder' ? '리마인더' : '체크인'}</span>
                  </div>
                  <div className="notif-msg">{n.body}</div>
                </div>
              ))}
            </div>
          )}

          {history.length > 0 && (
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#64748B', marginBottom: 8 }}>이전 알림 ({history.length})</div>
              {history.map((n, i) => (
                <div key={`hist-${i}`} className="notif-item">
                  <div>
                    <span className={`notif-type ${n.type}`}>{n.type === 'reminder' ? '리마인더' : '체크인'}</span>
                  </div>
                  <div className="notif-msg">{n.body}</div>
                </div>
              ))}
            </div>
          )}

          {history.length === 0 && !showPreview && (
            <div style={{ textAlign: 'center', padding: 40, color: '#94A3B8', fontSize: 14 }}>
              알림 내역이 없습니다.<br />'현재 기준 알림 미리보기' 버튼을 눌러 확인하세요.
            </div>
          )}
        </div>

        <div style={{ padding: '16px 20px', borderTop: '1px solid #E2E8F0' }}>
          <button className="btn btn-outline" style={{ width: '100%', justifyContent: 'center' }} onClick={onClose}>닫기</button>
        </div>
      </div>
    </div>
  );
}
