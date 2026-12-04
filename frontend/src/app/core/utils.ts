export const SERVICE_TYPES = [
  'Plumbing', 'Cleaning', 'Tutoring', 'IT Support', 'Gardening',
  'Electrical', 'Painting', 'Moving', 'Appliance Repair', 'Pest Control',
];

export const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Chennai', 'Hyderabad'];

export const CATEGORIES = [
  { name: 'Plumbing', emoji: '🔧' },
  { name: 'Cleaning', emoji: '🧹' },
  { name: 'Tutoring', emoji: '📚' },
  { name: 'IT Support', emoji: '💻' },
  { name: 'Gardening', emoji: '🌱' },
  { name: 'Electrical', emoji: '💡' },
  { name: 'Painting', emoji: '🎨' },
  { name: 'Moving', emoji: '📦' },
  { name: 'Appliance Repair', emoji: '🔌' },
  { name: 'Pest Control', emoji: '🐜' },
];

export function categoryIcon(name: string): string {
  return CATEGORIES.find((c) => c.name === name)?.emoji ?? '🛠️';
}

/** Server timestamps are UTC, either "2026-12-01 10:00:00" or ISO without a zone. */
export function parseUtc(value: string | null | undefined): Date | null {
  if (!value) return null;
  let s = String(value).replace(' ', 'T');
  if (!/[zZ]|[+-]\d\d:?\d\d$/.test(s)) s += 'Z';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function avatarUrl(name: string, photoUrl?: string | null): string {
  if (photoUrl) return photoUrl;
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1F3A52&color=fff&size=128&bold=true`;
}

export function bookingCode(id: number): string {
  return `WL-${String(id).padStart(6, '0')}`;
}

/** Shrinks a photo in the browser so the upload stays small. */
export function compressImage(file: File, maxDim = 900, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that image.')); };
    img.src = url;
  });
}

export function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(new Error('Could not read that file.'));
    r.readAsDataURL(file);
  });
}
