import type { PermissionKey, PortalScope, UserRole } from '@crewx/shared-types';

const ALL_PERMISSIONS: PermissionKey[] = [
  'users.read',
  'users.write',
  'users.suspend',
  'roles.assign',
  'clients.read',
  'clients.verify',
  'clients.flag',
  'freelancers.read',
  'freelancers.verify',
  'events.read',
  'events.write',
  'events.approve',
  'recruitment.manage',
  'attendance.verify',
  'support.manage',
  'support.escalate',
  'commission.read',
  'commission.write',
  'commission.approve',
  'financials.read',
  'financials.reconcile',
  'payouts.read',
  'payouts.approve',
  'payouts.process',
  'subscriptions.manage',
  'ads.manage',
  'reports.operations',
  'reports.financial',
  'audit.read',
  'settings.manage',
];

export const ROLE_PERMISSION_MATRIX: Record<UserRole, PermissionKey[]> = {
  super_admin: ALL_PERMISSIONS,
  admin: ALL_PERMISSIONS.filter((p) => p !== 'settings.manage'),
  finance_admin: [
    'clients.read',
    'freelancers.read',
    'events.read',
    'commission.read',
    'commission.write',
    'commission.approve',
    'financials.read',
    'financials.reconcile',
    'payouts.read',
    'payouts.approve',
    'payouts.process',
    'subscriptions.manage',
    'reports.financial',
    'audit.read',
  ],
  operations_manager: [
    'clients.read',
    'clients.verify',
    'clients.flag',
    'freelancers.read',
    'freelancers.verify',
    'events.read',
    'events.write',
    'events.approve',
    'recruitment.manage',
    'attendance.verify',
    'support.manage',
    'support.escalate',
    'reports.operations',
  ],
  operations_executive: [
    'clients.read',
    'clients.flag',
    'freelancers.read',
    'freelancers.verify',
    'events.read',
    'recruitment.manage',
    'attendance.verify',
    'support.manage',
    'support.escalate',
    'reports.operations',
  ],
  support_executive: [
    'clients.read',
    'freelancers.read',
    'events.read',
    'support.manage',
    'support.escalate',
  ],
  client: ['events.read', 'events.write'],
  freelancer: ['events.read'],
};

export const PORTAL_ALLOWED_ROLES: Record<PortalScope, UserRole[]> = {
  client_mobile: ['client'],
  manpower_mobile: ['freelancer'],
  operations_web: [
    'super_admin',
    'admin',
    'operations_manager',
    'operations_executive',
    'support_executive',
  ],
  admin_web: ['super_admin', 'admin', 'finance_admin'],
};

export function hasPermission(role: UserRole | null | undefined, permission: PermissionKey): boolean {
  if (!role) return false;
  return ROLE_PERMISSION_MATRIX[role]?.includes(permission) ?? false;
}

export function canAccessPortal(role: UserRole | null | undefined, portal: PortalScope): boolean {
  if (!role) return false;
  return PORTAL_ALLOWED_ROLES[portal].includes(role);
}

export function getRoleDisplayName(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    super_admin: 'Super Admin',
    admin: 'Admin',
    finance_admin: 'Finance Admin',
    operations_manager: 'Operations Manager',
    operations_executive: 'Operations Executive',
    support_executive: 'Support Executive',
    client: 'Client',
    freelancer: 'Freelancer',
  };
  return labels[role];
}
