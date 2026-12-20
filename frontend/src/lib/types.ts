export type UserRole = 'ADMIN' | 'DOCTOR' | 'NURSE' | 'OPS_COORDINATOR' | 'BILLING';
export type BedStatus = 'AVAILABLE' | 'OCCUPIED' | 'CLEANING' | 'MAINTENANCE';
export type AcuityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type BillingStatus = 'DRAFT' | 'QUEUED' | 'HANDED_OFF' | 'SETTLED';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  floor: string;
}

export interface StaffMember {
  id: string;
  employeeCode: string;
  fullName: string;
  roleTitle: string;
  specialty?: string | null;
  departmentId: string;
  department?: Department;
}

export interface Patient {
  id: string;
  mrn: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  allergies?: string | null;
  emergencyContact: string;
  admissions?: { id: string; admissionCode: string; acuity: AcuityLevel }[];
}

export interface Bed {
  id: string;
  bedCode: string;
  roomNumber: string;
  bedType: string;
  status: BedStatus;
  ward: { id: string; code: string; name: string; department: Department };
  admissions?: { id: string; patient: { id: string; mrn: string; firstName: string; lastName: string } }[];
}

export interface Admission {
  id: string;
  admissionCode: string;
  acuity: AcuityLevel;
  chiefComplaint: string;
  status: 'ACTIVE' | 'DISCHARGED' | 'TRANSFERRED';
  admittedAt: string;
  dischargedAt?: string | null;
  patient: Patient;
  department: Department;
  bed: Bed;
  attending: StaffMember;
  billingHandoff?: { id: string; status: BillingStatus; totalCents: number; handoffRef?: string | null } | null;
}

export interface Appointment {
  id: string;
  scheduledStart: string;
  scheduledEnd: string;
  reason: string;
  status: 'SCHEDULED' | 'CHECKED_IN' | 'IN_CONSULTATION' | 'COMPLETED' | 'CANCELLED';
  patient: Patient;
  doctor: StaffMember;
  department: Department;
}

export interface StaffShift {
  id: string;
  shiftType: 'MORNING' | 'EVENING' | 'NIGHT' | 'ON_CALL';
  shiftStart: string;
  shiftEnd: string;
  notes?: string | null;
  staff: StaffMember;
  department: Department;
}

export interface BillingHandoff {
  id: string;
  handoffRef?: string | null;
  status: BillingStatus;
  totalCents: number;
  jobId?: string | null;
  items: { id: string; code: string; description: string; quantity: number; unitCents: number }[];
  admission: { admissionCode: string; patient: Patient; department: Department };
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  summary: string;
  traceId?: string | null;
  createdAt: string;
}

export interface DashboardSummary {
  kpis: {
    totalPatients: number;
    activeAdmissions: number;
    totalBeds: number;
    occupiedBeds: number;
    availableBeds: number;
    cleaningBeds: number;
    occupancyRatePct: number;
    upcomingAppointments: number;
    onDutyStaff: number;
    pendingBillingCount: number;
    pendingBillingCents: number;
  };
  acuityBreakdown: Record<AcuityLevel, number>;
  departmentOccupancy: {
    departmentId: string;
    code: string;
    name: string;
    totalBeds: number;
    occupiedBeds: number;
    availableBeds: number;
    occupancyPct: number;
  }[];
  recentAuditLogs: AuditLog[];
}
