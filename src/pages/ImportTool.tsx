import { useState, useRef } from 'react';
import type { ExtractedCandidate } from '../services/parser';
import { parsePaymentText, parseCSVContent, parseExcelContent } from '../services/parser';
import { categoryColors } from '../mockData';

interface ImportToolProps {
  onImport: (candidates: ExtractedCandidate[]) => void;
  existingNames: string[];
}

type Tab = 'paste' | 'csv';

export default function ImportTool({ onImport, existingNames }: ImportToolProps) {
  const [tab, setTab] = useState<Tab>('paste');
  const [textInput, setTextInput] = useState('');
  const [candidates, setCandidates] = useState<ExtractedCandidate[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [parsed, setParsed] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleParseText = () => {
    if (!textInput.trim()) return;
    const result = parsePaymentText(textInput);
    setCandidates(result);
    setSelected(new Set(result.map((c) => c.id)));
    setParsed(true);
    setDone(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        let result: ExtractedCandidate[];
        if (isExcel) {
          result = parseExcelContent(ev.target!.result as ArrayBuffer);
        } else {
          result = parseCSVContent(ev.target!.result as string);
        }
        setCandidates(result);
        setSelected(new Set(result.map((c) => c.id)));
        setParsed(true);
        setDone(false);
      } catch {
        setErrorMsg('파일을 읽을 수 없습니다. 파일 형식을 확인하거나 다른 파일을 시도해주세요.');
        setParsed(true);
      }
    };
    reader.onerror = () => {
      setErrorMsg('파일을 읽는 중 오류가 발생했습니다.');
      setParsed(true);
    };
    if (isExcel) {
      reader.readAsArrayBuffer(file);
    } else {
      reader.readAsText(file, 'UTF-8');
    }
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleImport = () => {
    const toAdd = candidates.filter((c) => selected.has(c.id) && !existingNames.includes(c.brandName));
    if (toAdd.length > 0) {
      onImport(toAdd);
    }
    setDone(true);
  };

  const reset = () => {
    setCandidates([]);
    setSelected(new Set());
    setParsed(false);
    setDone(false);
    setErrorMsg('');
    setTextInput('');
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 0, marginBottom: 20 }}>
          <button className={`btn btn-sm ${tab === 'paste' ? 'btn-primary' : 'btn-outline'}`} style={{ borderRadius: '6px 0 0 6px' }} onClick={() => { setTab('paste'); reset(); }}>문자/이메일 붙여넣기</button>
          <button className={`btn btn-sm ${tab === 'csv' ? 'btn-primary' : 'btn-outline'}`} style={{ borderRadius: '0 6px 6px 0' }} onClick={() => { setTab('csv'); reset(); }}>CSV / Excel 업로드</button>
        </div>

        {tab === 'paste' && (
          <div className="card">
            <div className="card-header">결제 문자 또는 이메일 붙여넣기</div>
            <div className="card-body">
              <p style={{ fontSize: 13, color: '#64748B', marginBottom: 12 }}>
                카드사/앱에서 발송한 결제 알림 문자 또는 이메일 내용을 붙여넣으면 서비스명, 금액, 결제일을 자동 추출합니다.
              </p>
              <textarea
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={`예시:\n[Web발신] KB국민카드승인 07/15 10:30 넷플릭스 17,000원 일시불\n\n또는\n\n수빈님, 넷플릭스 정기결제 안내\n17,000원이 07월 15일에 결제되었습니다.`}
                rows={6}
                style={{ width: '100%', padding: 12, border: '1px solid #E2E8F0', borderRadius: 6, fontSize: 13, fontFamily: 'inherit', resize: 'vertical' }}
              />
              <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={handleParseText} disabled={!textInput.trim()}>텍스트 분석하기</button>
            </div>
          </div>
        )}

        {tab === 'csv' && (
          <div className="card">
            <div className="card-header">명세서 CSV / Excel 업로드</div>
            <div className="card-body">
              <p style={{ fontSize: 13, color: '#64748B', marginBottom: 12 }}>
                카드사에서 다운로드한 명세서 파일(CSV 또는 Excel)을 업로드하면 거래 내역에서 구독 서비스를 자동 추출합니다.
              </p>
              <div style={{ border: '2px dashed #E2E8F0', borderRadius: 8, padding: 32, textAlign: 'center' }}>
                <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" onChange={handleFileUpload} style={{ display: 'none' }} />
                <button className="btn btn-outline" onClick={() => fileRef.current?.click()}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
                  파일 선택
                </button>
                <p style={{ marginTop: 8, fontSize: 12, color: '#94A3B8' }}>지원 형식: CSV, TSV, XLSX, XLS (거래일자, 가맹점명, 금액 컬럼 포함)</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {parsed && (
        <div className="card">
          {errorMsg && (
            <div style={{ padding: '12px 20px', background: '#FEF2F2', color: '#B91C1C', fontSize: 13, borderBottom: '1px solid #FECACA', display: 'flex', alignItems: 'center', gap: 8 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
              {errorMsg}
            </div>
          )}
          <div className="card-header">
            <span>추출된 구독 후보 ({candidates.length}건)</span>
            {candidates.length > 0 && (
              <span style={{ marginLeft: 12, fontSize: 12, color: '#64748B', fontWeight: 400 }}>
                {selected.size}건 선택
              </span>
            )}
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {candidates.length === 0 ? (
              <div className="empty" style={{ padding: 32 }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
                <strong>추출된 정보가 없습니다</strong>
                <span>다른 형식의 텍스트나 CSV 파일을 시도해보세요.</span>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: 40 }}>
                        <input type="checkbox" checked={selected.size === candidates.length} onChange={() => {
                          if (selected.size === candidates.length) setSelected(new Set());
                          else setSelected(new Set(candidates.map((c) => c.id)));
                        }} style={{ width: 16, height: 16, cursor: 'pointer' }} />
                      </th>
                      <th>서비스명</th>
                      <th>프리셋 매칭</th>
                      <th>금액</th>
                      <th>결제일</th>
                      <th>결제수단</th>
                      <th>중복 여부</th>
                    </tr>
                  </thead>
                  <tbody>
                    {candidates.map((c) => {
                      const isDuplicate = existingNames.includes(c.brandName);
                      return (
                        <tr key={c.id} style={{ background: !selected.has(c.id) ? '#F8FAFC' : undefined, opacity: isDuplicate ? 0.5 : 1 }}>
                          <td>
                            <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggleSelect(c.id)}
                              disabled={isDuplicate} style={{ width: 16, height: 16, cursor: 'pointer' }} />
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div className="cat-icon" style={{ width: 28, height: 28, fontSize: 11, backgroundColor: categoryColors[c.category || 'CUSTOM'] }}>{c.brandName.charAt(0)}</div>
                              <div>
                                <div style={{ fontWeight: 500, fontSize: 14 }}>{c.brandName}</div>
                                {c.rawText !== c.brandName && <div style={{ fontSize: 11, color: '#94A3B8' }}>원문: {c.rawText}</div>}
                              </div>
                            </div>
                          </td>
                          <td>
                            {c.matchedPresetName ? (
                              <span className="badge badge-blue">{c.matchedPresetName} 매칭</span>
                            ) : (
                              <span style={{ fontSize: 13, color: '#94A3B8' }}>일치 없음</span>
                            )}
                          </td>
                          <td style={{ fontWeight: 600 }}>{c.amount.toLocaleString()}원</td>
                          <td style={{ fontSize: 13 }}>{c.date || '-'}</td>
                          <td style={{ fontSize: 13 }}>{c.paymentMethod || '-'}</td>
                          <td>
                            {isDuplicate ? <span className="badge badge-orange">이미 있음</span> : <span className="badge badge-green">신규</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          {candidates.length > 0 && (
            <div style={{ padding: '16px 20px', borderTop: '1px solid #E2E8F0', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" onClick={reset}>초기화</button>
              <button className="btn btn-primary" onClick={handleImport} disabled={selected.size === 0}>
                {selected.size}건 구독 추가하기
              </button>
            </div>
          )}
          {done && (
            <div style={{ padding: '12px 20px', borderTop: '1px solid #E2E8F0' }}>
              <div style={{ padding: '8px 16px', background: '#DCFCE7', color: '#15803D', borderRadius: 6, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                선택한 구독이 추가되었습니다. 구독 목록에서 확인하세요.
                <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto', color: '#15803D' }} onClick={reset}>더 추가하기</button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">지원 형식 안내</div>
        <div className="card-body" style={{ fontSize: 13, lineHeight: 1.7 }}>
          <strong>문자/이메일</strong>
          <ul style={{ paddingLeft: 16, marginBottom: 12, color: '#64748B' }}>
            <li>[Web발신] 카드사 승인 문자 (국민/신한/카카오페이/토스 등)</li>
            <li>이메일 정기결제 안내 (PG사, 구독 서비스 공식 메일)</li>
            <li>여러 줄 붙여넣기 지원 (첫 번째 매칭 결과 사용)</li>
          </ul>
          <strong>CSV / Excel 파일</strong>
          <ul style={{ paddingLeft: 16, color: '#64748B' }}>
            <li>컬럼명 자동 인식: 날짜, 서비스명/가맹점명, 금액, 결제수단 (한글 컬럼명 지원)</li>
            <li>CSV: 쉼표(,) 또는 탭(\t) 자동 감지</li>
            <li>Excel (.xlsx, .xls): 첫 번째 시트 읽기, 헤더 행 자동 인식</li>
            <li>예: <code style={{ background: '#F1F5F9', padding: '2px 6px', borderRadius: 3 }}>거래일자,가맹점명,이용금액,결제수단</code></li>
          </ul>
        </div>
      </div>
    </div>
  );
}
