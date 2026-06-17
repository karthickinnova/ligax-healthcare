export type PatientStatus = "stable" | "critical" | "observation" | "discharged";
export type OrderStatus = "pending" | "in-progress" | "completed" | "cancelled";
export type OrderPriority = "routine" | "urgent" | "stat";

export interface Patient {
  id: string;
  mrn: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: "male" | "female" | "other";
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
  type: "lab" | "imaging" | "medication" | "procedure" | "consult";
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
  status: "pending-review" | "accepted" | "rejected";
  reviewedById?: string;
  reviewedAt?: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  userId: string;
  userRole: string;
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
  role: "physician" | "nurse" | "radiologist" | "admin" | "pharmacist";
  department: string;
  npi?: string;
}
