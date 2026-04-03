CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TYPE referral_status AS ENUM ('pending', 'processed', 'failed');
CREATE TYPE soc_status AS ENUM ('draft', 'ready', 'signed');
CREATE TYPE audit_action AS ENUM ('insert', 'update', 'delete');

CREATE TABLE patients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  dob DATE,
  medicare_id TEXT,
  medicaid_id TEXT,
  address TEXT,
  phone TEXT,
  emergency_contact JSONB,
  primary_diagnosis TEXT,
  secondary_diagnoses TEXT[],
  medications JSONB[],
  allergies TEXT[],
  physician TEXT,
  payer TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE referrals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
  referral_source TEXT,
  referral_date DATE DEFAULT CURRENT_DATE,
  raw_json JSONB,
  status referral_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE soc_packets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
  referral_id UUID REFERENCES referrals(id) ON DELETE SET NULL,
  packet_data JSONB,
  status soc_status DEFAULT 'draft',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE signatures (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  soc_packet_id UUID REFERENCES soc_packets(id) ON DELETE CASCADE,
  signer_role TEXT NOT NULL,
  signer_name TEXT NOT NULL,
  signed_at TIMESTAMPTZ DEFAULT NOW(),
  signature_data TEXT
);

CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  table_name TEXT NOT NULL,
  record_id UUID,
  action audit_action NOT NULL,
  actor_id UUID,
  changes JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE patient_id_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
  id_type TEXT NOT NULL,
  id_value TEXT NOT NULL,
  verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE soc_packets ENABLE ROW LEVEL SECURITY;
ALTER TABLE signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_id_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read patients" ON patients FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert patients" ON patients FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update patients" ON patients FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can read referrals" ON referrals FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert referrals" ON referrals FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update referrals" ON referrals FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can read soc_packets" ON soc_packets FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert soc_packets" ON soc_packets FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update soc_packets" ON soc_packets FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can read signatures" ON signatures FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert signatures" ON signatures FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can read audit_log" ON audit_log FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert audit_log" ON audit_log FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can read patient_id_profiles" ON patient_id_profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert patient_id_profiles" ON patient_id_profiles FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update patient_id_profiles" ON patient_id_profiles FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access patients" ON patients FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access referrals" ON referrals FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access soc_packets" ON soc_packets FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access signatures" ON signatures FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access audit_log" ON audit_log FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access patient_id_profiles" ON patient_id_profiles FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER patients_updated_at BEFORE UPDATE ON patients FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER soc_packets_updated_at BEFORE UPDATE ON soc_packets FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE OR REPLACE FUNCTION log_audit()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_log (table_name, record_id, action, changes)
  VALUES (
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    TG_OP::audit_action,
    CASE
      WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD)
      WHEN TG_OP = 'INSERT' THEN to_jsonb(NEW)
      ELSE jsonb_build_object('old', to_jsonb(OLD), 'new', to_jsonb(NEW))
    END
  );
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER patients_audit AFTER INSERT OR UPDATE OR DELETE ON patients FOR EACH ROW EXECUTE FUNCTION log_audit();
CREATE TRIGGER referrals_audit AFTER INSERT OR UPDATE OR DELETE ON referrals FOR EACH ROW EXECUTE FUNCTION log_audit();
CREATE TRIGGER soc_packets_audit AFTER INSERT OR UPDATE OR DELETE ON soc_packets FOR EACH ROW EXECUTE FUNCTION log_audit();
