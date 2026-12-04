export interface User {
  id: number;
  name: string;
  email: string;
  role: 'seeker' | 'provider' | null;
  has_phone: boolean;
}

export interface Badge { key: string; label: string; }

// Loosely typed on purpose: the API returns joined rows with many optional columns.
export type Row = Record<string, any>;
