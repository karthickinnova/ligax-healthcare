// Shared clinical types for LigaX Healthcare monorepo

export type PatientStatus = "stable" | "critical" | "observation" | "discharged";
export type OrderStatus = "pending" | "in-progress" | "completed" | "cancelled";
export type OrderPriority = "routine" | "urgent" | "stat";
export type UserRole = "physician" | "nurse" | "radiologist" | "admin" | "pharmacist";
export type Gender = "male" | "female" | "other";
export type OrderType = "lab" | "imaging" | "medication" | "procedure" | "consult";
export type DiagnosticStatus = "pending-review" | "accepted" | "rejected";

export interface Patient {
  id: string;
  mrn: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Gender;
  status: PatientStatus;
  ward: string;
  bedNumber: string;
  admittedAt: string;
  attendingPhysicianId: string;
  primaryDiagnosis?: string;
}

export interface VitalSigns {
  id: string;
  patientId: string;
  recordedAt: string;
  recordedById: string;
  heartRate: number;
  systolicBp: number;
  diastolicBp: number;
  temperature: number;
  oxygenSaturation: number;
  respiratoryRate: number;
  painScore?: number;
}

export interface ClinicalOrder {
  id: string;
  patientId: string;
  type: OrderType;
  description: string;
  status: OrderStatus;
  priority: OrderPriority;
  orderedById: string;
  orderedAt: string;
  completedAt?: string;
  result?: string;
}

export interface DiagnosticSuggestion {
  id: string;
  patientId: string;
  generatedAt: string;
  modelVersion: string;
  condition: string;
  confidence: number;
  supportingEvidence: string[];
  status: DiagnosticStatus;
  reviewedById?: string;
  reviewedAt?: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  userId: string;
  userRole: UserRole;
  action: string;
  resourceType: string;
  resourceId: string;
  ipAddress: string;
  sessionId: string;
  patientId?: string;
  changeDetails?: Record<string, unknown>;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  department: string;
  npi?: string;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}
