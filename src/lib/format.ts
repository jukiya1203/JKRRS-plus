export const fmtYen = (n: number): string => `¥${n.toLocaleString('ja-JP')}`;

export const monthKey = (d: Date | string): string => {
  const date = typeof d === 'string' ? new Date(d) : d;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};

export const monthLabel = (key: string): string => {
  const [, m] = key.split('-');
  return `${parseInt(m, 10)}月`;
};

export const firstDayOfMonth = (key: string): string => `${key}-01`;

export const todayStr = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const dateLabel = (iso: string): string => {
  const d = new Date(iso + (iso.length === 10 ? 'T00:00:00' : ''));
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

export const monthRange = (key: string): { start: string; end: string } => {
  const [y, m] = key.split('-').map(Number);
  const start = `${key}-01`;
  const end = `${y}-${String(m).padStart(2, '0')}-${new Date(y, m, 0).getDate()}`;
  return { start, end };
};

export const addMonths = (key: string, delta: number): string => {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  cash: '現金',
  bank: '銀行',
  ewallet: '電子マネー',
};

export const CHILD_ITEM_PRESETS = ['服', 'おむつ', 'ミルク・食事', '保育料', 'お小遣い', 'おもちゃ', '病院', 'その他'];
