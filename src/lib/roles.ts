export const ROLES = {
  PASIEN: 'Ibu Hamil (Pasien)',
  PETUGAS: 'Petugas KIA Puskesmas',
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES] | string;

export function isStaffRole(role?: string | null): boolean {
  if (!role) return false;
  const normalized = role.toLowerCase();
  return (
    normalized.includes('petugas') ||
    normalized.includes('admin') ||
    normalized.includes('bidan') ||
    normalized.includes('pakar')
  );
}
