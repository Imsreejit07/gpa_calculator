import {
  CurriculumCoursePreset,
  GradeDefinition,
  MdmStream,
  SemesterPreset,
  SubjectRecord,
} from '../types/academic';

export const DEFAULT_GRADE_SCALE: GradeDefinition[] = [
  { id: 'ap', label: 'A+', points: 10, minPercent: null, maxPercent: null, isPassing: true },
  { id: 'a', label: 'A', points: 9, minPercent: null, maxPercent: null, isPassing: true },
  { id: 'bp', label: 'B+', points: 8, minPercent: null, maxPercent: null, isPassing: true },
  { id: 'b', label: 'B', points: 7, minPercent: null, maxPercent: null, isPassing: true },
  { id: 'cp', label: 'C+', points: 6, minPercent: null, maxPercent: null, isPassing: true },
  { id: 'c', label: 'C', points: 5, minPercent: null, maxPercent: null, isPassing: true },
  { id: 'd', label: 'D', points: 4, minPercent: null, maxPercent: null, isPassing: true },
  { id: 'f', label: 'F', points: 0, minPercent: null, maxPercent: null, isPassing: false },
];

export const MDM_STREAMS: MdmStream[] = [
  {
    id: 'digital-forensics',
    name: 'Digital Forensics',
    coordinators: ['Dr. Ruhul Amin', 'Dr. Satyanarayana Vollala'],
    courses: [
      'Introduction to Digital Forensics',
      'Computer and File System Forensics',
      'Network and Cloud Forensics',
      'Mobile and IoT Device Forensics',
      'Malware Analysis and Forensic Reporting',
    ],
  },
  {
    id: 'business-informatics',
    name: 'Business Informatics',
    coordinators: ['Dr. Amit Agarwal', 'Dr. Vinay Kumar'],
    courses: [
      'Fundamentals of Business Informatics',
      'Enterprise Resource Planning (ERP) Systems',
      'Business Data Analytics',
      'Business Process Management',
      'Digital Transformation and Strategic IT Management',
    ],
  },
  {
    id: 'digital-humanities',
    name: 'Digital Humanities',
    coordinators: ['Dr. Shresha Yadav', 'Dr. Shrivishal Tripati'],
    courses: [
      'Introduction to Digital Humanities',
      'Digital Text Analysis and Corpus Linguistics',
      'Digital Archives, Mapping, and Storytelling',
      'Data, Culture, and Algorithmic Interpretation',
      'Research Methods and Project in Digital Humanities',
    ],
  },
  {
    id: 'ev-technology',
    name: 'Electrical Vehicle Technology',
    coordinators: ['Dr. Bipin Mandi', 'Dr. Lakender Murmu'],
    courses: [
      'Fundamentals of Electric Vehicles',
      'Electric Drive Systems and Motor Control',
      'Battery Management Systems (BMS) and Charging Infrastructure',
      'Power Electronics for EVs',
      'EV System Integration and Autonomous Features',
    ],
  },
  {
    id: 'quantum-technologies',
    name: 'Quantum Technologies',
    coordinators: ['Prof. Rajarshi Mahapatra', 'Dr. P P Paltani'],
    courses: [
      'Introduction to Quantum Computing',
      'Quantum Materials and Devices',
      'Fundamentals of Photonics',
      'Quantum Information Theory',
      'Quantum Communication and Networks',
    ],
  },
  {
    id: 'iev',
    name: 'Innovation, Entrepreneurial and Venture Development (IEV)',
    coordinators: ['Prof. Srinivasa K G', 'Dr. Amit Agarwal'],
    courses: [
      'Creativity, Innovation, and Entrepreneurship Fundamentals',
      'Business Model Development and Validation',
      'Technology Prototyping and Product Development',
      'Startup Finance, Legal, and Regulatory Framework',
      'Venture Launch and Growth Strategies',
    ],
  },
];

const SEM_3_CUSTOM_COURSES: CurriculumCoursePreset[] = [
  { name: 'Optimization Techniques', code: 'MA-L-xx-C', type: 'BSC', credits: 3, hours: '2-1-0-0' },
  { name: 'Embedded Systems Design', code: 'EC-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-2' },
  { name: 'Communication System', code: 'EC-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-2' },
  { name: 'Design and Analysis of Algorithms', code: 'CS-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-2' },
  { name: 'Object Oriented Programming', code: 'CS-L-xx-C', type: 'PCC', credits: 2, hours: '1-0-2-2' },
  { name: 'Electronic Circuit-1', code: 'EC-L-xx-C', type: 'PSC', credits: 2, hours: '1-0-2-0' },
  { name: 'Electromagnetic Field Theory', code: 'EC-L-xx-C', type: 'PSC', credits: 2, hours: '1-0-2-0' },
  { name: 'Multi-Disciplinary Minor-1', code: 'MD-L-xx-E', type: 'MDM', credits: 3, hours: '3-0-0-0', mdmSlot: 1 },
  { name: 'Introduction to Finance', code: 'HS-L-xx-C', type: 'HSMC (AEC)', credits: 1, hours: '1-0-2-0' },
];

const SEM_3_OFFICIAL_COURSES: CurriculumCoursePreset[] = [
  { name: 'Optimization Techniques', code: 'MA-L-xx-C', type: 'BSC', credits: 3, hours: '2-1-0-0' },
  { name: 'Embedded Systems Design', code: 'EC-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-2' },
  { name: 'Communication System', code: 'EC-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-2' },
  { name: 'Design and Analysis of Algorithms', code: 'CS-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-2' },
  { name: 'Object Oriented Programming', code: 'CS-L-xx-C', type: 'PCC', credits: 2, hours: '1-0-2-2' },
  { name: 'Electronic Circuit-1', code: 'EC-L-xx-C', type: 'PSC', credits: 2, hours: '1-0-2-0' },
  { name: 'Electromagnetic Field Theory', code: 'EC-L-xx-C', type: 'PSC', credits: 2, hours: '1-0-2-0' },
  { name: 'Multi-Disciplinary Minor-1', code: 'MD-L-xx-E', type: 'MDM', credits: 3, hours: '3-0-0-0', mdmSlot: 1 },
  { name: 'Course on Indian Knowledge Systems', code: 'HS-L-xx-C', type: 'HSMC (AEC)', credits: 2, hours: '2-0-0-0' },
];

export const SEMESTER_PRESETS: SemesterPreset[] = [
  {
    semester: 1,
    title: 'Semester 1',
    headingCredits: 21,
    listedCredits: 21,
    courses: [
      { name: 'Linear Algebra and Matrix Analysis', code: 'MA-L-xx-C', type: 'BSC', credits: 3, hours: '2-1-0-0' },
      { name: 'Calculus', code: 'MA-L-xx-C', type: 'BSC', credits: 3, hours: '2-1-0-0' },
      { name: 'Problem Solving with C Programming', code: 'CS-L-xx-C', type: 'ESC/VSEC', credits: 3, hours: '2-0-2-2' },
      { name: 'Digital Electronics using Verilog', code: 'EC-L-xx-C', type: 'ESC', credits: 3, hours: '2-0-2-0' },
      { name: 'International Language Competency', code: 'HS-L-xx-C', type: 'HSMC (AEC)', credits: 2, hours: '1-0-2-2' },
      { name: 'IT Workshop: Full Stack Prototyping with AI Support', code: 'DA-L-xx-C', type: 'VSEC', credits: 2, hours: '1-0-2-2' },
      { name: 'Entrepreneurship and Design Thinking', code: 'HS-L-xx-C', type: 'HSMC', credits: 2, hours: '1-0-2-2' },
      { name: 'Internet of Things', code: 'EC-L-xx-C', type: 'VSEC', credits: 2, hours: '1-0-2-2' },
      { name: 'Environmental Studies', code: 'HS-L-xx-C', type: 'HSMC (VEC)', credits: 1, hours: '1-0-0-0' },
    ],
  },
  {
    semester: 2,
    title: 'Semester 2',
    headingCredits: 21,
    listedCredits: 21,
    courses: [
      { name: 'Quantum Mechanics', code: 'PH-L-xx-C', type: 'BSC', credits: 3, hours: '2-1-0-0' },
      { name: 'Probability and Statistics', code: 'MA-L-xx-C', type: 'BSC', credits: 3, hours: '2-1-0-0' },
      { name: 'Data Structures', code: 'CS-L-xx-C', type: 'ESC/VSEC', credits: 3, hours: '2-0-2-2' },
      { name: 'Signals and Systems', code: 'EC-L-xx-C', type: 'ESC', credits: 3, hours: '2-0-2-0' },
      { name: 'Introduction to AIML', code: 'DA-L-xx-C', type: 'ESC/VSEC', credits: 2, hours: '1-0-2-2' },
      { name: 'Communication and Discourse Strategies', code: 'HS-L-xx-C', type: 'HSMC (AEC)', credits: 2, hours: '1-0-2-2' },
      { name: 'Human Values and Professional Ethics', code: 'HS-L-xx-C', type: 'HSMC (VEC)', credits: 2, hours: '2-0-0-2' },
      { name: '3D Printing and Prototype Design', code: 'EC-L-xx-C', type: 'VSEC', credits: 2, hours: '1-0-2-2' },
      { name: 'Constitution of India', code: 'HS-L-xx-C', type: 'HSMC (VEC)', credits: 1, hours: '1-0-0-0' },
    ],
  },
  {
    semester: 3,
    title: 'Semester 3',
    headingCredits: 22,
    listedCredits: 22,
    courses: SEM_3_CUSTOM_COURSES,
    officialReferenceCourses: SEM_3_OFFICIAL_COURSES,
    officialReferenceCredits: 23,
    customNote:
      'Customized Semester 3 active (22 credits): Indian Knowledge Systems (2 cr) excluded; Introduction to Finance (1 cr) added; Multi-Disciplinary Minor-1 (3 cr) retained. Official July 2025 PDF reference (23 credits) remains available via preset toggle.',
  },
  {
    semester: 4,
    title: 'Semester 4',
    headingCredits: 22,
    listedCredits: 22,
    courses: [
      { name: 'Machine Learning Algorithms', code: 'DA-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-2' },
      { name: 'Digital Signal Processing', code: 'EC-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-2' },
      { name: 'Digital Communication I', code: 'EC-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-2' },
      { name: 'Applied Antenna Engineering', code: 'EC-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-0' },
      { name: 'Electronics Circuit-2', code: 'EC-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-0' },
      { name: 'Network Analysis', code: 'EC-L-xx-C', type: 'PCC', credits: 2, hours: '1-0-2-0' },
      { name: 'FPGA based System Design', code: 'EC-L-xx-C', type: 'PCC', credits: 2, hours: '1-0-2-0' },
      { name: 'Multi-Disciplinary Minor-2', code: 'MD-L-xx-E', type: 'MDM', credits: 3, hours: '3-0-0-0', mdmSlot: 2 },
      { name: 'Experiential Learning through Mini Project', code: 'EC-L-xx-C', type: 'EL', credits: 2, hours: '0-0-2-2' },
      { name: 'Community Services / NSS / ISR Activities', code: 'HS-L-xx-C', type: 'HSMC (CEA)', credits: 1, hours: '0-0-0-2' },
    ],
  },
  {
    semester: 5,
    title: 'Semester 5',
    headingCredits: 21,
    listedCredits: 21,
    courses: [
      { name: 'Microelectronics', code: 'EC-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-2' },
      { name: 'Digital Communication II', code: 'EC-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-2' },
      { name: 'Control Systems', code: 'EC-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-0' },
      { name: 'VLSI Design and IC Technology', code: 'EC-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-2' },
      { name: 'Introduction to Robotics and UAV', code: 'EC-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-2' },
      { name: 'Project-I (Research Methodology)', code: 'EC-L-xx-C', type: 'ELC', credits: 2, hours: '0-0-4-2' },
      { name: 'Multi-Disciplinary Minor-3', code: 'MD-L-xx-E', type: 'MDM', credits: 3, hours: '3-0-0-0', mdmSlot: 3 },
      { name: 'Introduction to Finance', code: 'HS-L-xx-C', type: 'HSMC (AEC)', credits: 1, hours: '1-0-2-0' },
    ],
    customNote:
      'Note: Introduction to Finance (1 cr) appears in the official Semester 5 table. If you already completed it in your customized Semester 3, verify whether another elective replaces it in Semester 5.',
  },
  {
    semester: 6,
    title: 'Semester 6',
    headingCredits: 20,
    listedCredits: 25,
    courses: [
      { name: 'Microwave, mmWave & RFIC for Emerging Technologies', code: 'EC-L-xx-C', type: 'PCC', credits: 3, hours: '2-0-2-2' },
      { name: 'Testing and Verification of VLSI Circuits', code: 'EC-L-xx-C', type: 'PCC', credits: 2, hours: '1-0-2-0' },
      { name: 'Project-II', code: 'EC-L-xx-C', type: 'ELC', credits: 2, hours: '0-0-4-0' },
      { name: 'Open Elective-I', code: 'OE-L-xx-E', type: 'OE', credits: 3, hours: '3-0-0-0' },
      { name: 'Program Elective-I', code: 'PE-L-xx-E', type: 'PEC', credits: 3, hours: '3-0-0-0' },
      { name: 'Program Elective-II', code: 'PE-L-xx-E', type: 'PEC', credits: 3, hours: '3-0-0-0' },
      { name: 'Program Elective-III', code: 'PE-L-xx-E', type: 'PEC', credits: 3, hours: '3-0-0-0' },
      { name: 'Multi-Disciplinary Minor-4', code: 'MD-L-xx-E', type: 'MDM', credits: 3, hours: '3-0-0-0', mdmSlot: 4 },
      { name: 'Indian/Foreign Language', code: 'HS-L-xx-C', type: 'HSMC (AEC)', credits: 1, hours: '1-0-2-0' },
      { name: 'Co-Curricular & Extracurricular Activities', code: 'HS-L-xx-C', type: 'CCA', credits: 2, hours: '-' },
    ],
    discrepancyNote:
      'Curriculum discrepancy detected: The July 2025 PDF heading for Semester 6 states 20 credits, while the listed courses and total row sum to 25 credits. Confirm or edit your actual registered subjects and credits below.',
  },
  {
    semester: 7,
    title: 'Semester 7',
    headingCredits: 21,
    listedCredits: 19,
    courses: [
      { name: 'Minor Project', code: 'CS-L-xx-C', type: 'ELC', credits: 2, hours: '0-0-4-0' },
      { name: 'Program Elective-III', code: 'PE-L-xx-E', type: 'PEC', credits: 3, hours: '3-0-0-0' },
      { name: 'Program Elective-IV', code: 'PE-L-xx-E', type: 'PEC', credits: 3, hours: '3-0-0-0' },
      { name: 'Open Elective-II', code: 'OE-L-xx-E', type: 'OEC', credits: 3, hours: '3-0-0-0' },
      { name: 'Multi-Disciplinary Minor-5', code: 'MD-L-xx-E', type: 'MDM', credits: 3, hours: '3-0-0-0', mdmSlot: 5 },
      { name: 'Indian Knowledge Systems / selected IKS course', code: 'HS-L-xx-C', type: 'HSMC (IKS)', credits: 2, hours: '2-0-0-0' },
      { name: 'Internship (Summer Semester)', code: 'CS-L-xx-C', type: 'ELC', credits: 3, hours: '0-0-0-6' },
    ],
    discrepancyNote:
      'Curriculum discrepancy detected: The July 2025 PDF heading for Semester 7 states 21 credits, while the listed courses and total row sum to 19 credits (including the 3-credit Summer Semester Internship evaluated at the start of Semester 7). Confirm your actual registered credits.',
  },
  {
    semester: 8,
    title: 'Semester 8',
    headingCredits: 12,
    listedCredits: 6,
    courses: [
      { name: 'Major Project', code: 'CS-L-xx-C', type: 'ELC', credits: 6, hours: '-' },
    ],
    discrepancyNote:
      'Curriculum discrepancy detected: The July 2025 PDF heading for Semester 8 states 12 credits, while its only listed course (Major Project) and total row indicate 6 credits (MOOC/NPTEL or internship-cum-projects may account for remaining credits). Confirm your registered courses and credits.',
  },
];

export function getSemesterPreset(semester: number): SemesterPreset {
  return SEMESTER_PRESETS.find((s) => s.semester === semester) ?? SEMESTER_PRESETS[0];
}

export function getCurriculumPriorCredits(
  semester: number,
  options?: { sem3UseOfficial23?: boolean }
): number {
  let sum = 0;
  for (let s = 1; s < semester; s++) {
    const preset = getSemesterPreset(s);
    if (s === 3 && options?.sem3UseOfficial23 && preset.officialReferenceCredits) {
      sum += preset.officialReferenceCredits;
    } else {
      sum += preset.listedCredits;
    }
  }
  return sum;
}

export function getCurriculumRemainingCredits(
  semester: number,
  options?: { sem3UseOfficial23?: boolean }
): number {
  let sum = 0;
  for (let s = semester + 1; s <= 8; s++) {
    const preset = getSemesterPreset(s);
    if (s === 3 && options?.sem3UseOfficial23 && preset.officialReferenceCredits) {
      sum += preset.officialReferenceCredits;
    } else {
      sum += preset.listedCredits;
    }
  }
  return sum;
}

export function buildSubjectsForSemester(
  semester: number,
  options?: { sem3UseOfficial23?: boolean; defaultMinGrade?: string; defaultLikelyGrade?: string; defaultMaxGrade?: string }
): SubjectRecord[] {
  const preset = getSemesterPreset(semester);
  const useOfficialSem3 = semester === 3 && Boolean(options?.sem3UseOfficial23) && preset.officialReferenceCourses;
  const sourceCourses = useOfficialSem3 ? preset.officialReferenceCourses! : preset.courses;

  const minG = options?.defaultMinGrade ?? 'B';
  const likelyG = options?.defaultLikelyGrade ?? 'A';
  const maxG = options?.defaultMaxGrade ?? 'A+';

  return sourceCourses.map((course, idx) => ({
    id: `sem${semester}-sub-${idx + 1}`,
    name: course.name,
    code: course.code,
    type: course.type,
    credits: course.credits,
    minGradeLabel: minG,
    likelyGradeLabel: likelyG,
    maxGradeLabel: maxG,
    actualGradeLabel: null,
    gradeProbabilities: null,
    assessments: [],
  }));
}
