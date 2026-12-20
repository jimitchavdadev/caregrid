export const SEED_DEPARTMENTS = [
  { code: 'ED', name: 'Emergency Department', floor: 'Ground Floor' },
  { code: 'ICU', name: 'Intensive Care Unit', floor: '2nd Floor' },
  { code: 'CARD', name: 'Cardiology', floor: '3rd Floor' },
  { code: 'GMED', name: 'General Medicine', floor: '4th Floor' },
  { code: 'PEDS', name: 'Pediatrics', floor: '5th Floor' },
];

export const SEED_WARDS = [
  { code: 'ED-OBS', name: 'ED Observation Bay', deptCode: 'ED', beds: ['ED-101', 'ED-102', 'ED-103', 'ED-104'] },
  { code: 'ICU-A', name: 'Critical Care Pod A', deptCode: 'ICU', beds: ['ICU-201', 'ICU-202', 'ICU-203'] },
  { code: 'CARD-W', name: 'Cardiac Telemetry Ward', deptCode: 'CARD', beds: ['CARD-301', 'CARD-302', 'CARD-303', 'CARD-304'] },
  { code: 'GMED-N', name: 'General Medical North', deptCode: 'GMED', beds: ['GM-401', 'GM-402', 'GM-403', 'GM-404'] },
  { code: 'PEDS-S', name: 'Pediatric Care Suite', deptCode: 'PEDS', beds: ['PED-501', 'PED-502', 'PED-503'] },
];

export const SEED_PATIENTS = [
  { mrn: 'MRN-2026-1001', firstName: 'Aarav', lastName: 'Mehta', dob: '1968-04-12', gender: 'Male', phone: '+91-98201-11001', allergies: 'Penicillin', emergencyContact: 'Priya Mehta (+91-98201-11002)' },
  { mrn: 'MRN-2026-1002', firstName: 'Elena', lastName: 'Rostova', dob: '1984-09-23', gender: 'Female', phone: '+91-98201-11003', allergies: 'None', emergencyContact: 'Victor Rostov (+91-98201-11004)' },
  { mrn: 'MRN-2026-1003', firstName: 'Marcus', lastName: 'Chen', dob: '1954-01-15', gender: 'Male', phone: '+91-98201-11005', allergies: 'Sulfa drugs', emergencyContact: 'Lin Chen (+91-98201-11006)' },
  { mrn: 'MRN-2026-1004', firstName: 'Zara', lastName: 'Khan', dob: '2019-06-30', gender: 'Female', phone: '+91-98201-11007', allergies: 'Peanuts', emergencyContact: 'Imran Khan (+91-98201-11008)' },
  { mrn: 'MRN-2026-1005', firstName: 'David', lastName: 'Okafor', dob: '1976-11-08', gender: 'Male', phone: '+91-98201-11009', allergies: 'None', emergencyContact: 'Ngozi Okafor (+91-98201-11010)' },
  { mrn: 'MRN-2026-1006', firstName: 'Ananya', lastName: 'Iyer', dob: '1991-02-19', gender: 'Female', phone: '+91-98201-11011', allergies: 'Latex', emergencyContact: 'Karthik Iyer (+91-98201-11012)' },
];
