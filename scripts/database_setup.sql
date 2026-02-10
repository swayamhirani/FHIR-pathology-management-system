-- FHIR Pathology Information System Database Setup
-- PostgreSQL with PostGIS extension for spatial queries

-- Enable PostGIS extension for geospatial queries
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create schemas
CREATE SCHEMA IF NOT EXISTS fhir;
CREATE SCHEMA IF NOT EXISTS audit;

-- FHIR Resource base table
CREATE TABLE fhir.resources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    resource_type VARCHAR(50) NOT NULL,
    resource_id VARCHAR(100) NOT NULL,
    version_id INTEGER DEFAULT 1,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    resource_data JSONB NOT NULL,
    is_deleted BOOLEAN DEFAULT FALSE,
    UNIQUE(resource_type, resource_id)
);


-- Create indexes for performance
CREATE INDEX idx_resources_type ON fhir.resources(resource_type);
CREATE INDEX idx_resources_type_id ON fhir.resources(resource_type, resource_id);
CREATE INDEX idx_resources_data ON fhir.resources USING GIN(resource_data);
CREATE INDEX idx_resources_updated ON fhir.resources(last_updated);

-- Patients table (denormalized for quick queries)
CREATE TABLE fhir.patients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fhir_id VARCHAR(100) UNIQUE NOT NULL,
    identifier VARCHAR(100),
    family_name VARCHAR(100),
    given_name VARCHAR(100),
    email VARCHAR(255),
    phone VARCHAR(50),
    gender VARCHAR(20),
    birth_date DATE,
    address_line VARCHAR(255),
    city VARCHAR(100),
    postal_code VARCHAR(20),
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Practitioners table
CREATE TABLE fhir.practitioners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fhir_id VARCHAR(100) UNIQUE NOT NULL,
    identifier VARCHAR(100),
    family_name VARCHAR(100),
    given_name VARCHAR(100),
    email VARCHAR(255),
    phone VARCHAR(50),
    specialty VARCHAR(100),
    qualification JSONB,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Organizations (Labs) table with geospatial support
CREATE TABLE fhir.organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fhir_id VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) DEFAULT 'laboratory',
    email VARCHAR(255),
    phone VARCHAR(50),
    address_line VARCHAR(255),
    city VARCHAR(100),
    postal_code VARCHAR(20),
    location GEOMETRY(POINT, 4326), -- PostGIS point for lat/lng
    services JSONB,
    operating_hours JSONB,
    rating DECIMAL(2,1),
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create spatial index for location queries
CREATE INDEX idx_organizations_location ON fhir.organizations USING GIST(location);

-- Service Requests table
CREATE TABLE fhir.service_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fhir_id VARCHAR(100) UNIQUE NOT NULL,
    status VARCHAR(50) DEFAULT 'active',
    intent VARCHAR(50) DEFAULT 'order',
    priority VARCHAR(50) DEFAULT 'routine',
    patient_id UUID REFERENCES fhir.patients(id),
    practitioner_id UUID REFERENCES fhir.practitioners(id),
    organization_id UUID REFERENCES fhir.organizations(id),
    test_codes JSONB,
    reason_code VARCHAR(255),
    notes TEXT,
    authored_on TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Diagnostic Reports table
CREATE TABLE fhir.diagnostic_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fhir_id VARCHAR(100) UNIQUE NOT NULL,
    status VARCHAR(50) DEFAULT 'final',
    patient_id UUID REFERENCES fhir.patients(id),
    service_request_id UUID REFERENCES fhir.service_requests(id),
    organization_id UUID REFERENCES fhir.organizations(id),
    test_code VARCHAR(100),
    test_name VARCHAR(255),
    conclusion TEXT,
    effective_date_time TIMESTAMP WITH TIME ZONE,
    issued TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Observations table
CREATE TABLE fhir.observations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fhir_id VARCHAR(100) UNIQUE NOT NULL,
    status VARCHAR(50) DEFAULT 'final',
    patient_id UUID REFERENCES fhir.patients(id),
    diagnostic_report_id UUID REFERENCES fhir.diagnostic_reports(id),
    test_code VARCHAR(100),
    test_name VARCHAR(255),
    value_quantity JSONB,
    value_string TEXT,
    interpretation VARCHAR(50),
    reference_range JSONB,
    effective_date_time TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Appointments table
CREATE TABLE fhir.appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fhir_id VARCHAR(100) UNIQUE NOT NULL,
    status VARCHAR(50) DEFAULT 'booked',
    patient_id UUID REFERENCES fhir.patients(id),
    organization_id UUID REFERENCES fhir.organizations(id),
    service_request_id UUID REFERENCES fhir.service_requests(id),
    start_time TIMESTAMP WITH TIME ZONE,
    end_time TIMESTAMP WITH TIME ZONE,
    appointment_type VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tasks table for workflow management
CREATE TABLE fhir.tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fhir_id VARCHAR(100) UNIQUE NOT NULL,
    status VARCHAR(50) DEFAULT 'requested',
    intent VARCHAR(50) DEFAULT 'order',
    priority VARCHAR(50) DEFAULT 'routine',
    patient_id UUID REFERENCES fhir.patients(id),
    organization_id UUID REFERENCES fhir.organizations(id),
    service_request_id UUID REFERENCES fhir.service_requests(id),
    task_type VARCHAR(100),
    description TEXT,
    assigned_to VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Audit log table for compliance
CREATE TABLE audit.audit_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    resource_type VARCHAR(50),
    resource_id VARCHAR(100),
    action VARCHAR(50), -- CREATE, READ, UPDATE, DELETE
    user_id VARCHAR(100),
    user_role VARCHAR(50),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ip_address INET,
    user_agent TEXT,
    changes JSONB
);

-- Create indexes for performance
CREATE INDEX idx_service_requests_patient ON fhir.service_requests(patient_id);
CREATE INDEX idx_service_requests_status ON fhir.service_requests(status);
CREATE INDEX idx_diagnostic_reports_patient ON fhir.diagnostic_reports(patient_id);
CREATE INDEX idx_observations_patient ON fhir.observations(patient_id);
CREATE INDEX idx_appointments_patient ON fhir.appointments(patient_id);
CREATE INDEX idx_appointments_org ON fhir.appointments(organization_id);
CREATE INDEX idx_tasks_status ON fhir.tasks(status);
CREATE INDEX idx_audit_timestamp ON audit.audit_log(timestamp);
CREATE INDEX idx_audit_resource ON audit.audit_log(resource_type, resource_id);

-- Functions for geospatial queries
CREATE OR REPLACE FUNCTION find_nearby_labs(
    user_lat DECIMAL,
    user_lng DECIMAL,
    radius_km INTEGER DEFAULT 10
)
RETURNS TABLE (
    id UUID,
    fhir_id VARCHAR,
    name VARCHAR,
    address_line VARCHAR,
    city VARCHAR,
    phone VARCHAR,
    services JSONB,
    rating DECIMAL,
    distance_km DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        o.id,
        o.fhir_id,
        o.name,
        o.address_line,
        o.city,
        o.phone,
        o.services,
        o.rating,
        ROUND(
            ST_Distance(
                ST_GeogFromText('POINT(' || user_lng || ' ' || user_lat || ')'),
                ST_GeogFromText('POINT(' || ST_X(o.location) || ' ' || ST_Y(o.location) || ')')
            ) / 1000, 2
        ) AS distance_km
    FROM fhir.organizations o
    WHERE o.active = TRUE
    AND ST_DWithin(
        ST_GeogFromText('POINT(' || user_lng || ' ' || user_lat || ')'),
        ST_GeogFromText('POINT(' || ST_X(o.location) || ' ' || ST_Y(o.location) || ')'),
        radius_km * 1000
    )
    ORDER BY distance_km;
END;
$$ LANGUAGE plpgsql;

-- Trigger function for audit logging
CREATE OR REPLACE FUNCTION audit_trigger_function()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO audit.audit_log (resource_type, resource_id, action, changes)
        VALUES (TG_TABLE_NAME, NEW.fhir_id, 'CREATE', to_jsonb(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO audit.audit_log (resource_type, resource_id, action, changes)
        VALUES (TG_TABLE_NAME, NEW.fhir_id, 'UPDATE', 
                jsonb_build_object('old', to_jsonb(OLD), 'new', to_jsonb(NEW)));
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO audit.audit_log (resource_type, resource_id, action, changes)
        VALUES (TG_TABLE_NAME, OLD.fhir_id, 'DELETE', to_jsonb(OLD));
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create audit triggers
CREATE TRIGGER audit_patients AFTER INSERT OR UPDATE OR DELETE ON fhir.patients
    FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

CREATE TRIGGER audit_service_requests AFTER INSERT OR UPDATE OR DELETE ON fhir.service_requests
    FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

CREATE TRIGGER audit_diagnostic_reports AFTER INSERT OR UPDATE OR DELETE ON fhir.diagnostic_reports
    FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

-- Insert sample data
INSERT INTO fhir.organizations (fhir_id, name, address_line, city, location, services, rating, phone) VALUES
('lab-001', 'City Diagnostics Center', '123 Main Street', 'Downtown', 
 ST_GeomFromText('POINT(-74.0060 40.7128)', 4326),
 '["Blood Tests", "Urine Analysis", "X-Ray", "ECG"]'::jsonb, 4.5, '+1-555-0123'),
('lab-002', 'HealthLab Express', '456 Oak Avenue', 'Midtown',
 ST_GeomFromText('POINT(-73.9851 40.7589)', 4326),
 '["Blood Tests", "Pathology", "Radiology"]'::jsonb, 4.3, '+1-555-0456'),
('lab-003', 'MedTest Laboratory', '789 Pine Road', 'Uptown',
 ST_GeomFromText('POINT(-73.9712 40.7831)', 4326),
 '["Specialized Tests", "Blood Tests", "Molecular Diagnostics"]'::jsonb, 4.7, '+1-555-0789');

-- Insert sample practitioner
INSERT INTO fhir.practitioners (fhir_id, family_name, given_name, email, specialty) VALUES
('prac-001', 'Johnson', 'Sarah', 'dr.johnson@hospital.com', 'Internal Medicine');

-- Insert sample patient
INSERT INTO fhir.patients (fhir_id, family_name, given_name, email, phone, birth_date) VALUES
('patient-001', 'Doe', 'John', 'john.doe@email.com', '+1-555-1234', '1990-05-15');

COMMIT;
