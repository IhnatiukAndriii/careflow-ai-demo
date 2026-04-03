export interface EmergencyContact {
  name: string | null;
  phone: string | null;
  relationship: string | null;
}

export interface Medication {
  name: string;
  dosage: string | null;
  frequency: string | null;
}

export interface Patient {
  id?: string;
  first_name: string;
  last_name: string;
  dob: string | null;
  medicare_id: string | null;
  medicaid_id: string | null;
  address: string | null;
  phone: string | null;
  emergency_contact: EmergencyContact | null;
  primary_diagnosis: string | null;
  secondary_diagnoses: string[] | null;
  medications: Medication[] | null;
  allergies: string[] | null;
  physician: string | null;
  payer: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Referral {
  id?: string;
  patient_id: string | null;
  referral_source: string | null;
  referral_date: string | null;
  raw_json: Record<string, unknown> | null;
  status: "pending" | "processed" | "failed";
  created_at?: string;
}

export interface SocPacket {
  id?: string;
  patient_id: string | null;
  referral_id: string | null;
  packet_data: Record<string, unknown> | null;
  status: "draft" | "ready" | "signed";
  created_at?: string;
  updated_at?: string;
}

export interface Signature {
  id?: string;
  soc_packet_id: string;
  signer_role: string;
  signer_name: string;
  signed_at?: string;
  signature_data: string | null;
}

export interface AuditLogEntry {
  id?: string;
  table_name: string;
  record_id: string | null;
  action: "insert" | "update" | "delete";
  actor_id: string | null;
  changes: Record<string, unknown> | null;
  created_at?: string;
}

export interface PatientIdProfile {
  id?: string;
  patient_id: string;
  id_type: string;
  id_value: string;
  verified: boolean;
  created_at?: string;
}

export interface PrefillRequest {
  raw_referral: string;
}

export interface PrefillResponse {
  patient: Patient;
  referral_source: string | null;
}
