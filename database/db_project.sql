-- Tables

DROP TABLE IF EXISTS request_status_logs;
DROP TABLE IF EXISTS request_requirements;
DROP TABLE IF EXISTS document_requests;
DROP TABLE IF EXISTS requirements;
DROP TABLE IF EXISTS barangay_officials;
DROP TABLE IF EXISTS document_types;
DROP TABLE IF EXISTS residents;
DROP TABLE IF EXISTS puroks;

CREATE TABLE puroks (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  purok_name     VARCHAR(50)  NOT NULL,
  zone_leader    VARCHAR(100) NOT NULL,
  leader_contact VARCHAR(20)  NOT NULL,
  CONSTRAINT uq_puroks_name UNIQUE (purok_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE residents (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  purok_id        INT          NOT NULL,
  full_name       VARCHAR(120) NOT NULL,
  birth_date      DATE         NOT NULL,
  sex             ENUM('Male', 'Female') NOT NULL,
  contact_number  VARCHAR(20)  NOT NULL,
  house_address   VARCHAR(180) NOT NULL,
  residency_since SMALLINT     NOT NULL,
  is_active       TINYINT(1)   NOT NULL DEFAULT 1,
  CONSTRAINT uq_residents_contact UNIQUE (contact_number),
  CONSTRAINT chk_residents_residency CHECK (residency_since BETWEEN 1940 AND 2026),
  CONSTRAINT fk_residents_purok
    FOREIGN KEY (purok_id) REFERENCES puroks(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE document_types (
  id                     INT AUTO_INCREMENT PRIMARY KEY,
  type_name              VARCHAR(80)   NOT NULL,
  standard_fee           DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
  validity_days          INT           NOT NULL DEFAULT 180,
  requires_blotter_check TINYINT(1)    NOT NULL DEFAULT 0,
  CONSTRAINT uq_document_types_name UNIQUE (type_name),
  CONSTRAINT chk_document_types_fee CHECK (standard_fee >= 0),
  CONSTRAINT chk_document_types_validity CHECK (validity_days > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE barangay_officials (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  full_name      VARCHAR(120) NOT NULL,
  position       VARCHAR(60)  NOT NULL,
  contact_number VARCHAR(20)  NOT NULL,
  is_active      TINYINT(1)   NOT NULL DEFAULT 1,
  CONSTRAINT uq_officials_contact UNIQUE (contact_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE document_requests (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  resident_id      INT           NOT NULL,
  document_type_id INT           NOT NULL,
  processed_by     INT           NULL,
  purpose          VARCHAR(150)  NOT NULL,
  copies           INT           NOT NULL DEFAULT 1,
  fee_paid         DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
  status           ENUM('pending', 'processing', 'ready', 'released', 'rejected') NOT NULL DEFAULT 'pending',
  date_requested   DATE          NOT NULL,
  remarks          TEXT          NULL,
  created_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_requests_copies CHECK (copies BETWEEN 1 AND 10),
  CONSTRAINT chk_requests_fee CHECK (fee_paid >= 0 AND fee_paid <= 5000),
  CONSTRAINT fk_requests_resident
    FOREIGN KEY (resident_id) REFERENCES residents(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_requests_document_type
    FOREIGN KEY (document_type_id) REFERENCES document_types(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_requests_official
    FOREIGN KEY (processed_by) REFERENCES barangay_officials(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE requirements (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  requirement_name VARCHAR(80)  NOT NULL,
  description      VARCHAR(200) NOT NULL,
  CONSTRAINT uq_requirements_name UNIQUE (requirement_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE request_requirements (
  request_id         INT          NOT NULL,
  requirement_id     INT          NOT NULL,
  is_verified        TINYINT(1)   NOT NULL DEFAULT 0,
  submitted_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  verification_notes VARCHAR(200) NULL,
  PRIMARY KEY (request_id, requirement_id),
  CONSTRAINT fk_req_reqs_request
    FOREIGN KEY (request_id) REFERENCES document_requests(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_req_reqs_requirement
    FOREIGN KEY (requirement_id) REFERENCES requirements(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE request_status_logs (
  request_id INT          NOT NULL,
  log_seq    INT          NOT NULL,
  status     ENUM('pending', 'processing', 'ready', 'released', 'rejected') NOT NULL,
  updated_by INT          NOT NULL,
  remarks    VARCHAR(250) NULL,
  logged_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (request_id, log_seq),
  CONSTRAINT chk_status_logs_seq CHECK (log_seq >= 1),
  CONSTRAINT fk_status_logs_request
    FOREIGN KEY (request_id) REFERENCES document_requests(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_status_logs_official
    FOREIGN KEY (updated_by) REFERENCES barangay_officials(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed data

INSERT INTO puroks (id, purok_name, zone_leader, leader_contact) VALUES
(1, 'Purok 1 - Centro',     'Rodrigo Mendoza',   '09171120001'),
(2, 'Purok 2 - Mabini',     'Lourdes Villanueva','09171120002'),
(3, 'Purok 3 - Rizal',      'Ernesto Bautista',  '09171120003'),
(4, 'Purok 4 - Bonifacio',  'Teresita Aquino',   '09171120004'),
(5, 'Purok 5 - Sampaguita', 'Danilo Soriano',    '09171120005');

INSERT INTO residents (id, purok_id, full_name, birth_date, sex, contact_number, house_address, residency_since, is_active) VALUES
(1,  1, 'Maria Clara Santos',    '1994-05-14', 'Female', '09182341001', 'Zone 1, Purok 1, Brgy. Mabalodbalod, Tigaon, Camarines Sur', 2005, 1),
(2,  1, 'Jose Miguel Reyes',     '1988-11-02', 'Male',   '09182341002', 'National Rd., Purok 1, Brgy. Mabalodbalod, Tigaon, Camarines Sur', 1999, 1),
(3,  2, 'Marisol Dela Cruz',     '2001-03-21', 'Female', '09182341003', 'Purok 2 - Mabini, Brgy. Mabalodbalod, Tigaon, Camarines Sur', 2010, 1),
(4,  2, 'Carlo Antonio Navarro', '1997-08-09', 'Male',   '09182341004', 'Mabini Ext., Purok 2, Brgy. Mabalodbalod, Tigaon, Camarines Sur', 2015, 1),
(5,  3, 'Elena Rose Mercado',    '1979-12-30', 'Female', '09182341005', 'Rizal Ext., Purok 3, Brgy. Mabalodbalod, Tigaon, Camarines Sur', 1996, 1),
(6,  3, 'Rafael Luis Castillo',  '2003-07-18', 'Male',   '09182341006', 'Chapel Side, Purok 3, Brgy. Mabalodbalod, Tigaon, Camarines Sur', 2018, 1),
(7,  4, 'Jocelyn Mae Bautista',  '1991-01-25', 'Female', '09182341007', 'Bonifacio Rd., Purok 4, Brgy. Mabalodbalod, Tigaon, Camarines Sur', 2012, 1),
(8,  4, 'Mark Anthony Ocampo',   '1985-06-11', 'Male',   '09182341008', 'Near Covered Court, Purok 4, Brgy. Mabalodbalod, Tigaon, Camarines Sur', 2008, 1),
(9,  5, 'Kristine Joy Pascual',  '1999-09-04', 'Female', '09182341009', 'Sampaguita Lane, Purok 5, Brgy. Mabalodbalod, Tigaon, Camarines Sur', 2016, 1),
(10, 5, 'Paulo Gabriel Velasco', '1992-04-17', 'Male',   '09182341010', 'Rosal St., Purok 5, Brgy. Mabalodbalod, Tigaon, Camarines Sur', 2011, 1),
(11, 2, 'Nelia Grace Fernandez', '1968-02-19', 'Female', '09182341011', 'Upper Mabini, Purok 2, Brgy. Mabalodbalod, Tigaon, Camarines Sur', 1989, 1),
(12, 1, 'Kevin Patrick Ramos',   '2002-10-08', 'Male',   '09182341012', 'Centro Hall Rd., Purok 1, Brgy. Mabalodbalod, Tigaon, Camarines Sur', 2019, 1);

INSERT INTO document_types (id, type_name, standard_fee, validity_days, requires_blotter_check) VALUES
(1, 'Barangay Clearance',          50.00,  180, 1),
(2, 'Certificate of Indigency',     0.00,   90, 0),
(3, 'Certificate of Residency',    40.00,  180, 0),
(4, 'Barangay Business Clearance', 250.00, 365, 1),
(5, 'First-Time Jobseeker Cert',    0.00,  180, 1),
(6, 'Certificate of Good Moral',   50.00,  180, 1);

INSERT INTO barangay_officials (id, full_name, position, contact_number, is_active) VALUES
(1, 'Hon. Ricardo Morales', 'Punong Barangay',    '09195550101', 1),
(2, 'Sec. Rowena Alcantara', 'Barangay Secretary', '09195550102', 1),
(3, 'Treas. Noel Cabrera',  'Barangay Treasurer', '09195550103', 1),
(4, 'Kgd. Patricia Domingo','Barangay Kagawad',   '09195550104', 1),
(5, 'Clk. Jerome Evangelista','Records Clerk',    '09195550105', 1);

INSERT INTO requirements (id, requirement_name, description) VALUES
(1, 'Valid Government ID',      'Any government-issued photo ID showing current name and photo'),
(2, 'Purok Leader Endorsement', 'Signed residency endorsement slip from the assigned Purok Leader'),
(3, 'Community Tax Certificate','Current year Cedula issued by the barangay or municipal treasurer'),
(4, 'DTI / SEC Registration',   'Business name registration certificate for commercial establishments'),
(5, 'Oath of Undertaking',      'Signed RA 11261 First-Time Jobseeker oath form'),
(6, 'Previous Clearance Copy',  'Expired clearance or barangay receipt for renewal requests');

INSERT INTO document_requests (id, resident_id, document_type_id, processed_by, purpose, copies, fee_paid, status, date_requested, remarks, created_at, updated_at) VALUES
(1,  1,  1, 2, 'Local employment application at Naga City',             1, 50.00,  'released',   '2026-10-12', 'Cleared blotter check; claimed in person',         '2026-10-12 09:10:00', '2026-10-12 14:20:00'),
(2,  3,  2, 5, 'CHED tertiary scholarship renewal requirement',         2, 0.00,   'released',   '2026-10-15', 'Fee waived for indigent student applicant',        '2026-10-15 10:05:00', '2026-10-15 15:10:00'),
(3,  2,  4, 3, 'Sari-sari store municipal permit renewal',              1, 250.00, 'released',   '2026-10-19', 'OR #44120 issued after DTI verification',          '2026-10-19 08:40:00', '2026-10-20 11:00:00'),
(4,  6,  5, 2, 'First-time job application (RA 11261 exemption)',       1, 0.00,   'released',   '2026-10-24', 'Signed Oath of Undertaking attached',              '2026-10-24 13:15:00', '2026-10-24 16:30:00'),
(5,  5,  3, 5, 'Postal ID and bank account opening verification',       1, 40.00,  'released',   '2026-11-02', 'Confirmed 30-year residency with Purok 3 leader',  '2026-11-02 09:30:00', '2026-11-02 11:45:00'),
(6,  8,  1, 4, 'Security guard license renewal (SOSIA)',                2, 100.00, 'released',   '2026-11-05', 'Two certified copies paid at PHP 50 each',         '2026-11-05 10:20:00', '2026-11-06 09:00:00'),
(7,  11, 2, 2, 'DSWD senior medical assistance application',            1, 0.00,   'released',   '2026-11-09', 'Prioritized senior citizen desk request',          '2026-11-09 08:15:00', '2026-11-09 10:00:00'),
(8,  4,  4, 3, 'Motorparts repair shop business permit',                1, 250.00, 'rejected',   '2026-11-12', 'Missing updated DTI registration certificate',     '2026-11-12 14:00:00', '2026-11-13 10:15:00'),
(9,  7,  3, 5, 'Pag-IBIG housing loan address verification',             1, 40.00,  'released',   '2026-11-16', 'Verified house address in Purok 4',                '2026-11-16 11:00:00', '2026-11-16 15:25:00'),
(10, 10, 6, 1, 'Civil Service Exam filing character certification',     1, 50.00,  'ready',      '2026-11-20', 'Signed by Punong Barangay; ready for pickup',      '2026-11-20 09:45:00', '2026-11-21 13:10:00'),
(11, 9,  1, 2, 'NBI clearance supporting barangay clearance',           1, 50.00,  'ready',      '2026-11-25', 'Printed and stamped; texted resident for pickup',  '2026-11-25 10:30:00', '2026-11-26 09:15:00'),
(12, 12, 5, 5, 'Junior IT support internship jobseeker certificate',    1, 0.00,   'ready',      '2026-11-28', 'Zero fee under RA 11261',                          '2026-11-28 14:20:00', '2026-11-29 10:00:00'),
(13, 1,  3, 5, 'Voter transfer supporting residency proof',             1, 40.00,  'processing', '2026-12-01', 'Awaiting dry seal stamping',                       '2026-12-01 09:05:00', '2026-12-02 08:30:00'),
(14, 3,  1, 4, 'BPO customer service pre-employment requirement',       1, 50.00,  'processing', '2026-12-03', 'Blotter log verification ongoing',                 '2026-12-03 13:40:00', '2026-12-04 09:20:00'),
(15, 5,  4, 3, 'Bakery and refreshment stall annual renewal',           1, 250.00, 'processing', '2026-12-05', 'Payment receipt recorded; awaiting inspection',    '2026-12-05 10:15:00', '2026-12-06 11:00:00'),
(16, 6,  2, 2, 'Hospital bill financial assistance at BMC',             2, 0.00,   'ready',      '2026-12-07', 'Urgent medical indigency endorsement prepared',    '2026-12-07 08:30:00', '2026-12-07 16:00:00'),
(17, 2,  6, 4, 'Firearm license renewal character clearance',           1, 50.00,  'pending',    '2026-12-09', 'Submitted ID and Cedula; awaiting review',         '2026-12-09 11:10:00', '2026-12-09 11:10:00'),
(18, 7,  1, NULL, 'Overseas employment agency clearance requirement',   2, 100.00, 'pending',    '2026-12-10', 'Queued at front desk for assignment',              '2026-12-10 09:25:00', '2026-12-10 09:25:00'),
(19, 9,  2, NULL, 'Municipal burial assistance supporting certificate', 1, 0.00,   'pending',    '2026-12-11', 'Walk-in filing received late afternoon',          '2026-12-11 16:05:00', '2026-12-11 16:05:00'),
(20, 10, 3, NULL, 'Electric meter installation residency proof',        1, 40.00,  'pending',    '2026-12-11', 'Awaiting Purok 5 leader endorsement verification', '2026-12-11 16:40:00', '2026-12-11 16:40:00');

INSERT INTO request_requirements (request_id, requirement_id, is_verified, submitted_at, verification_notes) VALUES
(1,  1, 1, '2026-10-12 09:10:00', 'Verified UMID card'),
(1,  3, 1, '2026-10-12 09:12:00', '2026 Cedula checked'),
(2,  1, 1, '2026-10-15 10:05:00', 'School ID and PhilSys ID presented'),
(2,  2, 1, '2026-10-15 10:06:00', 'Endorsed by Lourdes Villanueva'),
(3,  1, 1, '2026-10-19 08:40:00', 'Driver license verified'),
(3,  4, 1, '2026-10-19 08:41:00', 'DTI certificate valid until 2028'),
(4,  1, 1, '2026-10-24 13:15:00', 'PhilSys ePhilID verified'),
(4,  5, 1, '2026-10-24 13:18:00', 'Oath signed by applicant'),
(8,  1, 1, '2026-11-12 14:00:00', 'Valid ID checked'),
(8,  4, 0, '2026-11-12 14:02:00', 'Submitted DTI certificate expired in 2025'),
(14, 1, 1, '2026-12-03 13:40:00', 'Passport verified'),
(14, 2, 1, '2026-12-03 13:42:00', 'Purok 2 slip attached'),
(15, 3, 1, '2026-12-05 10:15:00', '2026 Cedula verified'),
(15, 4, 1, '2026-12-05 10:16:00', 'DTI registration active'),
(17, 1, 1, '2026-12-09 11:10:00', 'Voter ID checked'),
(18, 1, 0, '2026-12-10 09:25:00', 'Photocopy pending original sight check');

INSERT INTO request_status_logs (request_id, log_seq, status, updated_by, remarks, logged_at) VALUES
(1,  1, 'pending',    5, 'Request logged at front desk',              '2026-10-12 09:10:00'),
(1,  2, 'processing', 2, 'Blotter clearance check passed',            '2026-10-12 10:30:00'),
(1,  3, 'ready',      2, 'Signed and sealed for pickup',              '2026-10-12 13:15:00'),
(1,  4, 'released',   2, 'Claimed by Maria Clara Santos',             '2026-10-12 14:20:00'),
(2,  1, 'pending',    5, 'Indigency request filed',                   '2026-10-15 10:05:00'),
(2,  2, 'released',   5, 'Verified Purok 2 endorsement and released', '2026-10-15 15:10:00'),
(3,  1, 'pending',    5, 'Business renewal filed',                    '2026-10-19 08:40:00'),
(3,  2, 'processing', 3, 'Assessed PHP 250 business clearance fee',   '2026-10-19 10:00:00'),
(3,  3, 'released',   3, 'Issued clearance and OR #44120',            '2026-10-20 11:00:00'),
(8,  1, 'pending',    5, 'New shop clearance submitted',              '2026-11-12 14:00:00'),
(8,  2, 'rejected',   3, 'Rejected due to expired DTI registration',  '2026-11-13 10:15:00'),
(10, 1, 'pending',    5, 'Good moral application logged',             '2026-11-20 09:45:00'),
(10, 2, 'ready',      1, 'Signed by Punong Barangay',                 '2026-11-21 13:10:00'),
(14, 1, 'pending',    5, 'Pre-employment clearance filed',            '2026-12-03 13:40:00'),
(14, 2, 'processing', 4, 'Assigned to Kagawad for blotter check',     '2026-12-04 09:20:00'),
(18, 1, 'pending',    5, 'Walk-in application queued',                '2026-12-10 09:25:00'),
(20, 1, 'pending',    5, 'Logged; waiting Purok 5 confirmation',      '2026-12-11 16:40:00');

-- Indexes

CREATE INDEX idx_document_requests_status_date
  ON document_requests (status, date_requested DESC, id DESC);

CREATE INDEX idx_document_requests_resident_id
  ON document_requests (resident_id);

CREATE INDEX idx_document_requests_doc_type_date
  ON document_requests (document_type_id, date_requested DESC);

CREATE INDEX idx_residents_purok_id
  ON residents (purok_id);

CREATE INDEX idx_status_logs_logged_at
  ON request_status_logs (logged_at DESC);

-- Analytical queries

-- Q1: Total request volume, released count, and total fees collected per document type
SELECT
  dt.type_name,
  COUNT(dr.id) AS total_requests,
  SUM(CASE WHEN dr.status = 'released' THEN 1 ELSE 0 END) AS released_count,
  COALESCE(SUM(dr.fee_paid), 0.00) AS total_fees_collected
FROM document_types dt
LEFT JOIN document_requests dr ON dr.document_type_id = dt.id
GROUP BY dt.id, dt.type_name
ORDER BY total_requests DESC, total_fees_collected DESC;

-- Q2: Request distribution across Puroks and current status
SELECT
  p.purok_name,
  dr.status,
  COUNT(dr.id) AS request_count
FROM puroks p
JOIN residents r ON r.purok_id = p.id
JOIN document_requests dr ON dr.resident_id = r.id
GROUP BY p.id, p.purok_name, dr.status
ORDER BY p.purok_name ASC, request_count DESC;

-- Q3: Workload and fees handled by each Barangay Official
SELECT
  bo.full_name,
  bo.position,
  COUNT(dr.id) AS assigned_requests,
  COALESCE(SUM(dr.fee_paid), 0.00) AS fees_processed
FROM barangay_officials bo
LEFT JOIN document_requests dr ON dr.processed_by = bo.id
GROUP BY bo.id, bo.full_name, bo.position
ORDER BY assigned_requests DESC;

-- Q4: Open requests (pending/processing) that still have unverified requirements
SELECT
  dr.id AS request_id,
  r.full_name AS resident_name,
  dt.type_name AS document_type,
  dr.status,
  req.requirement_name,
  rr.verification_notes
FROM document_requests dr
JOIN residents r ON r.id = dr.resident_id
JOIN document_types dt ON dt.id = dr.document_type_id
JOIN request_requirements rr ON rr.request_id = dr.id
JOIN requirements req ON req.id = rr.requirement_id
WHERE dr.status IN ('pending', 'processing')
  AND rr.is_verified = 0
ORDER BY dr.date_requested ASC;

-- Q5: Monthly request volume and fee revenue summary
SELECT
  DATE_FORMAT(date_requested, '%Y-%m') AS request_month,
  COUNT(*) AS total_requests,
  SUM(copies) AS total_copies_issued,
  SUM(fee_paid) AS total_revenue
FROM document_requests
GROUP BY DATE_FORMAT(date_requested, '%Y-%m')
ORDER BY request_month DESC;
