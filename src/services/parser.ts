import * as XLSX from 'xlsx';
import { popularPresets } from '../mockData';
import type { Category } from '../types';

export interface ExtractedCandidate {
  id: string;
  brandName: string;
  amount: number;
  currency: 'KRW' | 'USD';
  date: string;
  paymentMethod?: string;
  presetId?: number;
  category?: Category;
  matchedPresetName?: string;
  rawText: string;
}

function normalizeBrandName(raw: string): string {
  return raw.replace(/\(주\)/g, '').replace(/\(유\)/g, '').replace(/\s*(\(.*?\))\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

function matchPreset(name: string): { presetId: number; brandName: string; category: Category } | null {
  const lower = name.toLowerCase();
  for (const p of popularPresets) {
    if (lower.includes(p.brandName.toLowerCase())) {
      return { presetId: p.presetId, brandName: p.brandName, category: p.categoryTag };
    }
  }
  const suffixMatch = popularPresets.find((p) => {
    const words = p.brandName.toLowerCase().split(/\s+/);
    return words.some((w) => w.length > 2 && lower.includes(w));
  });
  return suffixMatch ? { presetId: suffixMatch.presetId, brandName: suffixMatch.brandName, category: suffixMatch.categoryTag } : null;
}

function parseAmount(text: string): number {
  const cleaned = text.replace(/[,]/g, '').replace(/원/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

function parseDate(month: string, day: string, year?: number): string {
  const now = new Date();
  const y = year ?? now.getFullYear();
  const m = parseInt(month, 10);
  const d = parseInt(day, 10);
  if (isNaN(m) || isNaN(d)) return '';
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// Korean payment SMS patterns
const SMS_PATTERNS = [
  // [Web발신] XX카드승인 MM/DD HH:MM BrandName 금액원 일시불
  /\[web발신\].*?카드.*?승인\s+(\d{1,2})\/(\d{1,2})\s+\d{2}:\d{2}\s+(.+?)\s+([\d,]+)원/i,
  // [Web발신] XX카드 MM/DD BrandName 금액원 승인
  /\[web발신\].*?카드\s+(\d{1,2})\/(\d{1,2})\s+(.+?)\s+([\d,]+)원\s*승인/i,
  // [Web발신] 토스 MM/DD BrandName 금액원 출금
  /\[web발신\]\s*토스\s+(\d{1,2})\/(\d{1,2})\s+(.+?)\s+([\d,]+)원\s*출금/i,
  // [Web발신] [카카오페이] MM/DD BrandName 금액원 결제완료
  /\[web발신\]\s*\[?카카오페이\]?\s+(\d{1,2})\/(\d{1,2})\s+(.+?)\s+([\d,]+)원\s*결제완료/i,
  // [Web발신] MM/DD HH:MM BrandName 금액원 (CardName) 승인
  /\[web발신\]\s*(\d{1,2})\/(\d{1,2})\s+\d{2}:\d{2}\s+(.+?)\s+([\d,]+)원\s*\((.+?)\)\s*승인/i,
  // [Web발신] CardName MM/DD BrandName 금액 결제
  /\[web발신\]\s*(.{2,6}카드)\s+(\d{1,2})\/(\d{1,2})\s+(.+?)\s+([\d,]+)원/i,
  // Simple: BrandName MM/DD 금액원 결제
  /(.+?)\s+(\d{1,2})\/(\d{1,2})\s+([\d,]+)원\s*결제/i,
];

// Payment email patterns
const EMAIL_PATTERNS = [
  // OOO님, BrandName 정기결제 안내 금액원이 MM월 DD일에
  /(.+?)\s*님,?\s*(.+?)\s*정기결제\s*안내.*?([\d,]+)원.*?(\d{1,2})월\s*(\d{1,2})일/i,
  // [PG사] BrandName 금액원 결제 완료
  /\[.+?\]\s*(.+?)\s+([\d,]+)원\s*결제\s*완료/i,
  // BrandName 금액원 정기결제
  /(.+?)\s+([\d,]+)원\s*정기결제/i,
];

interface ParsedSMS {
  brandName: string;
  amount: number;
  month: number;
  day: number;
  cardName?: string;
}

function tryMatchSMS(text: string): ParsedSMS | null {
  const lines = text.split('\n');
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    for (const pattern of SMS_PATTERNS) {
      const m = line.match(pattern);
      if (m) {
        const groups = m.slice(1);
        if (pattern === SMS_PATTERNS[4]) {
          // [Web발신] MM/DD HH:MM BrandName 금액원 (CardName) 승인
          return { brandName: normalizeBrandName(groups[2]), amount: parseAmount(groups[3]), month: parseInt(groups[0], 10), day: parseInt(groups[1], 10), cardName: groups[4] };
        }
        if (pattern === SMS_PATTERNS[5]) {
          // [Web발신] CardName MM/DD BrandName 금액 결제
          return { brandName: normalizeBrandName(groups[2]), amount: parseAmount(groups[3]), month: parseInt(groups[1], 10), day: parseInt(groups[0], 10), cardName: groups[0] };
        }
        if (pattern === SMS_PATTERNS[6]) {
          // BrandName MM/DD 금액원 결제
          return { brandName: normalizeBrandName(groups[0]), amount: parseAmount(groups[2]), month: parseInt(groups[1], 10), day: parseInt(groups[0], 10) };
        }
        // Standard patterns: groups = [month, day, brandName, amount, ...]
        return { brandName: normalizeBrandName(groups[2]), amount: parseAmount(groups[3]), month: parseInt(groups[0], 10), day: parseInt(groups[1], 10), cardName: groups[4] };
      }
    }
  }
  return null;
}

function tryMatchEmail(text: string): ParsedSMS | null {
  for (const pattern of EMAIL_PATTERNS) {
    const m = text.match(pattern);
    if (m) {
      const groups = m.slice(1);
      if (pattern === EMAIL_PATTERNS[0]) {
        return { brandName: normalizeBrandName(groups[1]), amount: parseAmount(groups[2]), month: parseInt(groups[3], 10), day: parseInt(groups[4], 10) };
      }
      if (pattern === EMAIL_PATTERNS[1]) {
        return { brandName: normalizeBrandName(groups[0]), amount: parseAmount(groups[1]), month: new Date().getMonth() + 1, day: new Date().getDate() };
      }
      if (pattern === EMAIL_PATTERNS[2]) {
        return { brandName: normalizeBrandName(groups[0]), amount: parseAmount(groups[1]), month: new Date().getMonth() + 1, day: new Date().getDate() };
      }
    }
  }
  return null;
}

function toCandidate(p: ParsedSMS): ExtractedCandidate {
  const dateStr = parseDate(String(p.month), String(p.day));
  const matched = matchPreset(p.brandName);
  return {
    id: 'c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
    brandName: matched?.brandName || p.brandName,
    amount: p.amount,
    currency: 'KRW',
    date: dateStr,
    paymentMethod: p.cardName,
    presetId: matched?.presetId,
    category: matched?.category,
    matchedPresetName: matched?.brandName,
    rawText: p.brandName,
  };
}

export function parsePaymentText(text: string): ExtractedCandidate[] {
  const candidates: ExtractedCandidate[] = [];
  const sms = tryMatchSMS(text);
  if (sms) {
    candidates.push(toCandidate(sms));
    return candidates;
  }
  const email = tryMatchEmail(text);
  if (email) {
    candidates.push(toCandidate(email));
    return candidates;
  }
  return [];
}

function detectDelimiter(firstLine: string): string {
  if (firstLine.includes('\t')) return '\t';
  if (firstLine.includes(';')) return ';';
  return ',';
}

function normalizeColumnName(name: string): string {
  const n = name.replace(/["'\s]/g, '').toLowerCase();
  const map: Record<string, string> = {
    거래일자: 'date', 거래일: 'date', 이용일: 'date', 이용일자: 'date', 날짜: 'date', 일자: 'date',
    결제일: 'date', 승인일: 'date', 거래날짜: 'date',
    내용: 'name', 구분: 'name', 가맹점명: 'name', 서비스명: 'name', 제목: 'name', 결제건: 'name',
    상점명: 'name', 승인처: 'name',
    금액: 'amount', 이용금액: 'amount', 결제금액: 'amount', 거래금액: 'amount', 총금액: 'amount',
    가격: 'amount', 승인금액: 'amount',
    수단: 'method', 결제수단: 'method', 카드: 'method', 카드사: 'method', 승인수단: 'method',
  };
  return map[n] || '';
}

function parseCSVLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function tryParseDate(val: string): string {
  // Try YYYY-MM-DD, MM/DD, YYYY/MM/DD, MM-DD
  const trimmed = val.replace(/["']/g, '').trim();
  const m1 = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m1) return `${m1[1]}-${String(parseInt(m1[2], 10)).padStart(2, '0')}-${String(parseInt(m1[3], 10)).padStart(2, '0')}`;
  const m2 = trimmed.match(/^(\d{1,2})[-/](\d{1,2})$/);
  if (m2) return parseDate(m2[1], m2[2]);
  const m3 = trimmed.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (m3) return `${m3[1]}-${m3[2]}-${m3[3]}`;
  return trimmed;
}

function parseRowsToCandidates(rows: (string | number | undefined)[][]): ExtractedCandidate[] {
  if (rows.length < 2) return [];

  const headerTokens = rows[0].map((c) => String(c ?? ''));
  const colMap: Record<string, number> = {};
  for (let i = 0; i < headerTokens.length; i++) {
    const normalized = normalizeColumnName(headerTokens[i]);
    if (normalized) colMap[normalized] = i;
  }

  const nameIdx = colMap['name'];
  const amountIdx = colMap['amount'];
  const dateIdx = colMap['date'];
  const methodIdx = colMap['method'];

  if (nameIdx === undefined || amountIdx === undefined) return [];

  const candidates: ExtractedCandidate[] = [];

  for (let i = 1; i < rows.length; i++) {
    const tokens = rows[i].map((c) => String(c ?? '').trim());
    if (tokens.length <= Math.max(nameIdx, amountIdx)) continue;

    const rawName = tokens[nameIdx] || '';
    if (!rawName) continue;

    const rawAmount = tokens[amountIdx] || '0';
    const amount = parseAmount(rawAmount);
    if (amount <= 0) continue;

    const dateStr = dateIdx !== undefined ? tryParseDate(tokens[dateIdx] || '') : '';
    const method = methodIdx !== undefined ? (tokens[methodIdx] || '') : '';

    const brand = normalizeBrandName(rawName);
    const matched = matchPreset(brand);

    candidates.push({
      id: 'c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      brandName: matched?.brandName || brand,
      amount,
      currency: 'KRW',
      date: dateStr,
      paymentMethod: method || undefined,
      presetId: matched?.presetId,
      category: matched?.category,
      matchedPresetName: matched?.brandName,
      rawText: rawName,
    });
  }

  return candidates;
}

export function parseCSVContent(csvText: string): ExtractedCandidate[] {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];

  const startIdx = lines[0].startsWith('\uFEFF') ? 1 : 0;
  const delimiter = detectDelimiter(lines[startIdx]);

  const rows: (string | number | undefined)[][] = [];
  for (const line of lines) {
    rows.push(parseCSVLine(line, delimiter));
  }

  return parseRowsToCandidates(rows.slice(startIdx));
}

export function parseExcelContent(buffer: ArrayBuffer): ExtractedCandidate[] {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  const rows: (string | number | undefined)[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  return parseRowsToCandidates(rows);
}
