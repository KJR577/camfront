// Course catalogues transcribed from the three syllabus PDFs (St. Joseph's College, School of Computing Sciences).
// Row: [type, courseCode, title, credits, optionGroup?]  - rows sharing an optionGroup are "choose one" alternatives.
// Courses with no code in the PDF (Annexure pools, "Extra credit", Allied Optional Practical "@" in Sem III, Part V activities) are not listed.
const one = (type, code, title, credits) => [type, code, title, credits];
const alt = (group, type, credits, list) => list.map(([code, title]) => [type, code, title, credits, group]);

const BSC_2023 = {
  1: [...alt('GL-1', 'GL', 3, [['23UTA11GL01', 'General Tamil - 1'], ['23UFR11GL01', 'French - 1'], ['23UHI11GL01', 'Hindi - 1'], ['23USA11GL01', 'Sanskrit - 1']]),
    one('GE', '23UEN12GE01', 'General English - 1', 3), one('CC', '23UCS13CC01', 'Core Course - 1: Python Programming', 3), one('CP', '23UCS13CP01', 'Core Practical - 1: Python Programming', 4),
    one('AC', '23UCS13AC01', 'Allied Course - 1: Numerical Methods', 3), one('FC', '23UCS14FC01', 'Foundation Course: Problem Solving Techniques', 1), one('VE', '23UHE14VE01', 'Value Education - 1: Essentials of Humanity', 1),
    one('AE', '23UEN14AE01', 'Ability Enhancement Compulsory Course - 1: Communicative English', 3)],
  2: [...alt('GL-2', 'GL', 3, [['23UTA21GL02', 'General Tamil - 2'], ['23UFR21GL02', 'French - 2'], ['23UHI21GL02', 'Hindi - 2'], ['23USA21GL02', 'Sanskrit - 2']]),
    one('GE', '23UEN22GE02', 'General English - 2', 3), one('CC', '23UCS23CC02', 'Core Course - 2: Object Oriented Programming with C++', 3), one('CC', '23UCS23CC03', 'Core Course - 3: Data Structures and Algorithms', 3),
    one('CP', '23UCS23CP02', 'Core Practical - 2: C++ and Data Structures', 2), one('AC', '23UCS23AC02', 'Allied Course - 2: Statistical Methods', 4), one('VE', '23UHE24VE02', 'Value Education - 2: Fundamentals of Human Rights', 1),
    one('AE', '23UHE24AE01', 'Ability Enhancement Compulsory Course - 2: Environmental Studies', 1)],
  3: [...alt('GL-3', 'GL', 3, [['23UTA31GL03', 'General Tamil - 3'], ['23UFR31GL03', 'French - 3'], ['23UHI31GL03', 'Hindi - 3'], ['23USA31GL03', 'Sanskrit - 3']]),
    one('GE', '23UEN32GE03', 'General English - 3', 3), one('CC', '23UCS33CC04', 'Core Course - 4: Discrete Mathematics', 4), one('CC', '23UCS33CC05', 'Core Course - 5: Database Systems', 4), one('CP', '23UCS33CP03', 'Core Practical - 3: RDBMS', 2),
    ...alt('AO-1', 'AO', 3, [['23UCS33AO01A', 'Allied Optional - 1: Applied Physics - 1'], ['23UCS33AO01B', 'Allied Optional - 1: Principles of Electronics']]),
    ...alt('VE-3', 'VE', 1, [['23UHE34VE03A', 'Value Education - 3: Social Ethics - 1'], ['23UHE34VE03B', 'Value Education - 3: Religious Doctrine - 1']])],
  4: [...alt('GL-4', 'GL', 3, [['23UTA41GL04B', 'General Tamil - 4: Scientific Tamil'], ['23UFR41GL04', 'French - 4'], ['23UHI41GL04', 'Hindi - 4'], ['23USA41GL04', 'Sanskrit - 4']]),
    one('GE', '23UEN42GE04', 'General English - 4', 3), one('CC', '23UCS43CC06', 'Core Course - 6: Java Programming', 4), one('CC', '23UCS43CC07', 'Core Course - 7: Digital Computer Fundamentals and Microprocessor', 4), one('CP', '23UCS43CP04', 'Core Practical - 4: Java Programming', 2),
    ...alt('AO-2', 'AO', 3, [['23UCS43AO02A', 'Allied Optional - 2: Applied Physics - 2'], ['23UCS43AO02B', 'Allied Optional - 2: Communication Electronics']]),
    ...alt('OP-1', 'OP', 2, [['23UCS43OP01A', 'Allied Optional Practical: Applied Physics'], ['23UCS43OP01B', 'Allied Optional Practical: Electronics']]),
    ...alt('VE-4', 'VE', 1, [['23UHE44VE04A', 'Value Education - 4: Social Ethics - 2'], ['23UHE44VE04B', 'Value Education - 4: Religious Doctrine - 2']])],
  5: [one('CC', '23UCS53CC08', 'Core Course - 8: Web Application Development', 3), one('CC', '23UCS53CC09', 'Core Course - 9: Operations Research', 3), one('CP', '23UCS53CP05', 'Core Practical - 5: Web Application Development', 2), one('CP', '23UCS53CP06', 'Core Practical - 6: Digital and Microprocessor', 2),
    ...alt('ES-1', 'ES', 3, [['23UCS53ES01A', 'Discipline Specific Elective - 1: Operating Systems'], ['23UCS53ES01B', 'Discipline Specific Elective - 1: Digital Marketing']]),
    ...alt('ES-2', 'ES', 3, [['23UCS53ES02A', 'Discipline Specific Elective - 2: Computer Networks'], ['23UCS53ES02B', 'Discipline Specific Elective - 2: Security in Computing']]),
    one('IS', '23UCS53IS01', 'Internship', 2), one('SP', '23UCS53SP01', 'Self-paced Learning: Web Ethics', 2), one('SEC', '23USS54SE01', 'Skill Enhancement Course - 2: Soft Skills', 1)],
  6: [one('CC', '23UCS63CC10', 'Core Course - 10: Software Engineering', 4), one('CC', '23UCS63CC11', 'Core Course - 11: Mobile Application Development', 3), one('CP', '23UCS63CP07', 'Core Practical - 7: Mobile Application Development', 2),
    ...alt('ES-3', 'ES', 3, [['23UCS63ES03A', 'Discipline Specific Elective - 3: Big Data Analytics'], ['23UCS63ES03B', 'Discipline Specific Elective - 3: Cloud Computing']]),
    ...alt('ES-4', 'ES', 3, [['23UCS63ES04A', 'Discipline Specific Elective - 4: Internet of Things'], ['23UCS63ES04B', 'Discipline Specific Elective - 4: Artificial Intelligence and Machine Learning']]),
    one('PW', '23UCS63PW01', 'Project Work and Viva Voce', 2), one('CE', '23UCS63CE01', 'Comprehensive Examination', 2)],
};

const BSC_2025 = {
  1: [...alt('GL-1', 'GL', 3, [['25UTA11GL01', 'General Tamil - 1'], ['25UFR11GL01', 'Language French - 1'], ['25UHI11GL01', 'Language Hindi - 1'], ['25USA11GL01', 'Language Sanskrit - 1']]),
    ...alt('GE-1', 'GE', 3, [['25UEN12GE01A', 'General English - 1: Pre-Intermediate Stream'], ['25UEN12GE01B', 'General English - 1: Intermediate Stream']]),
    one('CC', '25UCS13CC01', 'Core Course - 1: Problem Solving using C', 4), one('CC', '25UCS13CC02', 'Core Course - 2: Digital Computer Fundamentals', 3), one('CP', '25UCS13CP01', 'Core Practical - 1: Programming with C', 2),
    one('AC', '25UCS13AC01', 'Allied Course - 1: Numerical Methods', 4), one('VE', '25UHE14VE01', 'Value Education - 1: Essentials of Humanity', 1), one('AECC', '25UEN14AE01', 'Communicative English', 2)],
  2: [...alt('GL-2', 'GL', 3, [['25UTA21GL02', 'General Tamil - 2'], ['25UFR21GL02', 'Language French - 2'], ['25UHI21GL02', 'Language Hindi - 2'], ['25USA21GL02', 'Language Sanskrit - 2']]),
    ...alt('GE-2', 'GE', 3, [['25UEN22GE02A', 'General English - 2: Pre-Intermediate Stream'], ['25UEN22GE02B', 'General English - 2: Intermediate Stream']]),
    one('CC', '25UCS23CC03', 'Core Course - 3: Python Programming', 3), one('CC', '25UCS23CC04', 'Core Course - 4: Data Structures and Algorithms', 3), one('CP', '25UCS23CP02', 'Core Practical - 2: Python Programming and Data Structures', 2),
    one('AC', '25UCS23AC02', 'Allied Course - 2: Statistical Methods', 4), one('AECC', '25UHE24AE02', 'Environmental Studies', 1), one('VE', '25UHE24VE02', 'Value Education - 2: Fundamentals of Human Rights', 1), one('SL', '25UCS24SL01', 'Online Courses: (NPTEL/SWAYAM)', 2)],
  3: [...alt('GL-3', 'GL', 3, [['25UTA31GL03', 'General Tamil - 3'], ['25UFR31GL03', 'Language French - 3'], ['25UHI31GL03', 'Language Hindi - 3'], ['25USA31GL03', 'Language Sanskrit - 3']]),
    one('GE', '25UEN32GE03B', 'General English - 3: English for Science - 1', 3), one('CC', '25UCS33CC05', 'Core Course - 5: Web Development Fundamentals (NSQF - SSC/Q0503)', 3),
    one('CC', '25UCS33CC06', 'Core Course - 6: Relational Database Management Systems (Internship Embedded Course)', 3), one('CP', '25UCS33CP03', 'Core Practical - 3: Relational Database Management Systems', 2),
    ...alt('AO-1', 'AO', 3, [['25UCS33AO01A', 'Allied Optional - 1: Applied Physics - 1'], ['25UCS33AO01B', 'Allied Optional - 1: Principles of Electronics']]),
    ...alt('VE-3', 'VE', 1, [['25UHE34VE03A', 'Value Education - 3: Social Ethics - 1'], ['25UHE34VE03B', 'Value Education - 3: Religious Doctrine - 1']]),
    ...alt('SEC-1', 'SEC', 1, [['25UNC34SE01', 'Skill Enhancement Course - 1: Introduction to NCC'], ['25USS34SE01', 'Skill Enhancement Course - 1: Soft Skills']]), one('SL', '25UAI34SL02', 'Artificial Intelligence (Online)', 2)],
  4: [...alt('GL-4', 'GL', 3, [['25UTA41GL04B', 'General Tamil - 4: Scientific Tamil'], ['25UFR41GL04', 'Language French - 4'], ['25UHI41GL04', 'Language Hindi - 4'], ['25USA41GL04', 'Language Sanskrit - 4']]),
    one('GE', '25UEN42GE04B', 'General English - 4: English for Science - 2', 3), one('CC', '25UCS43CC07', 'Core Course - 7: Java Programming', 3), one('CC', '25UCS43CC08', 'Core Course - 8: Discrete Mathematics', 3), one('CP', '25UCS43CP04', 'Core Practical - 4: Java Programming', 2),
    ...alt('AO-2', 'AO', 3, [['25UCS43AO02A', 'Allied Optional - 2: Applied Physics - 2'], ['25UCS43AO02B', 'Allied Optional - 2: Communication Electronics']]),
    ...alt('OP-1', 'OP', 2, [['25UCS43OP01A', 'Allied Optional Practical: Applied Physics'], ['25UCS43OP01B', 'Allied Optional Practical: Electronics']]),
    ...alt('VE-4', 'VE', 1, [['25UHE44VE04A', 'Value Education - 4: Social Ethics - 2'], ['25UHE44VE04B', 'Value Education - 4: Religious Doctrine - 2']]),
    ...alt('SEC-2', 'SEC', 1, [['25UNC44SE02', 'Skill Enhancement Course - 2: NCC (Special Subject)'], ['25UCS44SE02', 'Skill Enhancement Course - 2: E-Services']]), one('SL', '25UCS44SL03', 'Self Learning: Web Ethics', 2)],
  5: [one('CC', '25UCS53CC09', 'Core Course - 9: Operations Research', 3), one('CC', '25UCS53CC10', 'Core Course - 10: Web Application Development', 2), one('CC', '25UCS53CC11', 'Core Course - 11: Computer Architecture and Microprocessor (Internship Embedded Course)', 2),
    one('CP', '25UCS53CP05', 'Core Practical - 5: Web Application Development', 2), one('CP', '25UCS53CP06', 'Core Practical - 6: Hardware Lab', 2),
    ...alt('DSE-1', 'DSE', 3, [['25UCS53ES01A', 'Discipline Specific Elective - 1: Computer Networks'], ['25UCS53ES01B', 'Discipline Specific Elective - 1: Digital Marketing']]),
    ...alt('DSE-2', 'DSE', 3, [['25UCS53ES02A', 'Discipline Specific Elective - 2: Recent Trends in Computer Science'], ['25UCS53ES02B', 'Discipline Specific Elective - 2: Object-Oriented Modeling and Design with UML']]),
    one('IS', '25UCS53IS01', 'Internship', 1), one('OE', '25UCS54OE01', 'Open Elective - 1 (WS): Web User Interface Design', 2),
    ...alt('SL-5', 'SL', 2, [['25UCS54SL04A', 'Certificate Course - 1: Data Analysis using Python and Spreadsheet'], ['25UCS54SL04B', 'Certificate Course - 2: Data Analysis using Python'], ['25UCS54SL04C', 'Certificate Course - 3: Data Visualization Tools'], ['25UCS54SL04D', 'Certificate Course - 4: Programming Using XML']])],
  6: [one('CC', '25UCS63CC12', 'Core Course - 12: Mobile Application Development using Android', 3), one('CC', '25UCS63CC13', 'Core Course - 13: Software Engineering', 2), one('CC', '25UCS63CC14', 'Core Course - 14: Operating Systems', 2), one('CP', '25UCS63CP07', 'Core Practical - 7: Mobile Application Development using Android', 2),
    ...alt('DSE-3', 'DSE', 3, [['25UCS63ES03A', 'Discipline Specific Elective - 3: Fundamentals of Data Science'], ['25UCS63ES03B', 'Discipline Specific Elective - 3: Cloud Computing']]),
    ...alt('DSE-4', 'DSE', 3, [['25UCS63ES04A', 'Discipline Specific Elective - 4: Internet of Things'], ['25UCS63ES04B', 'Discipline Specific Elective - 4: Big Data Analytics']]),
    one('PW', '25UCS63PW01', 'Project Work and Viva Voce', 2), ...alt('EL-1', 'EL', 1, [['25UCS63EL01A', 'Project'], ['25UCS63EL01B', 'Industrial Visit'], ['25UCS63EL01C', 'Field Visit']]),
    one('CE', '25UCS63CE01', 'Comprehensive Examination', 2), one('OE', '25UCS64OE02', 'Open Elective - 2: Design Thinking', 2)],
};

const MCA_2025 = {
  1: [one('CC', '25PCA1CC01', 'Core Course - 1: C++ and Data Structures', 4), one('CC', '25PCA1CC02', 'Core Course - 2: Digital Computer Architecture', 4), one('CC', '25PCA1CC03', 'Core Course - 3: Advanced Database Systems', 3),
    one('CP', '25PCA1CP01', 'Core Practical - 1: Data Structures using C++', 3), one('CP', '25PCA1CP02', 'Core Practical - 2: SQL & NoSQL', 2),
    ...alt('DSE-1', 'DSE', 3, [['25PCA1ES01A', 'Discipline Specific Elective - 1: Accounting and Financial Management'], ['25PCA1ES01B', 'Discipline Specific Elective - 1: Graph and Automata Theory']]),
    one('AEC', '25PCA1AE01', 'Ability Enhancement Course: Programming in Java', 1),
    ...alt('OE-1', 'OE', 2, [['25PCA1OE01A', 'Open Elective - 1 (WS): AI Tools & Applications'], ['25PCA1OE01B', 'Open Elective - 1 (WS): Internet of Things']]),
    one('SL', '25PGC1SL01', 'Global Citizenship Education (Online)', 1), one('BC', '25PCA1BC01', 'Bridge Course (mandatory for non-CS stream students)', 2)],
  2: [one('CC', '25PCA2CC04', 'Core Course - 4: Programming Smart Devices (Internship Embedded Course)', 4), one('CC', '25PCA2CC05', 'Core Course - 5: Software Engineering', 4), one('CC', '25PCA2CC06', 'Core Course - 6: Data Analysis using Python (Internship Embedded Course)', 4),
    one('CP', '25PCA2CP03', 'Core Practical - 3: Programming Smart Devices', 3), one('CP', '25PCA2CP04', 'Core Practical - 4: Data Analysis using Python', 3),
    ...alt('OE-2', 'OE', 2, [['25PCA2OE02A', 'Open Elective - 2 (BS): Web Design'], ['25PCA2OE02B', 'Open Elective - 2 (BS): Cyber Security']]),
    one('SEC', '25PSS2SE01', 'Skill Enhancement Course: Soft Skills', 2), one('SL', '25PCA2SL02', 'Online Courses: NPTEL/SWAYAM', 2)],
  3: [one('CC', '25PCA3CC07', 'Core Course - 7: Distributed Technologies', 3), one('CC', '25PCA3CC08', 'Core Course - 8: Computer Networks and Security', 3), one('CC', '25PCA3CC09', 'Core Course - 9: Operations Research', 3),
    one('CP', '25PCA3CP05', 'Core Practical - 5: Building Web Applications', 3), one('CP', '25PCA3CP06', 'Core Practical - 6: Web Application Development with MERN Stack', 3),
    ...alt('DSE-2', 'DSE', 3, [['25PCA3ES02A', 'Discipline Specific Elective - 2: Advanced Application Development and Deployment'], ['25PCA3ES02B', 'Discipline Specific Elective - 2: Immersive Technologies'], ['25PCA3ES02C', 'Discipline Specific Elective - 2: Human Computer Interaction']]),
    one('RM', '25SCS3RM01', 'Research Methodology', 2), one('SL', '25PCA3SL03', 'Self-Learning: Organizational Behaviour', 1), one('IS', '25PCA3IS01', 'Internship', 2)],
  4: [...alt('DSE-3', 'DSE', 3, [['25PCA4ES03A', 'Discipline Specific Elective - 3: Artificial Intelligence Technologies'], ['25PCA4ES03B', 'Discipline Specific Elective - 3: Advanced Computing Technologies']]),
    one('PW', '25PCA4PW01', 'Project Work and Viva Voce', 13), one('CE', '25PCA4CE01', 'Comprehensive Examination', 2)],
};

// Each syllabus is stored in its OWN MongoDB collection.
const SYLLABI = [
  { key: 'BSC_CS_2023', collection: 'courses_bsc_cs_2023', label: 'B.Sc Computer Science (LOCF Syllabus 2023)', level: 'UG', degree: 'B.Sc', semesters: 6, data: BSC_2023, programme: { name: 'B.Sc Computer Science (2023 Syllabus)', code: 'BSC23' } },
  { key: 'BSC_CS_2025', collection: 'courses_bsc_cs_2025', label: 'B.Sc Computer Science (LOCF Syllabus 2025)', level: 'UG', degree: 'B.Sc', semesters: 6, data: BSC_2025, programme: { name: 'B.Sc Computer Science (2025 Syllabus)', code: 'BSC25' } },
  { key: 'MCA_2025', collection: 'courses_mca_2025', label: 'MCA Computer Applications (LOCF Syllabus 2025)', level: 'PG', degree: 'MCA', semesters: 4, data: MCA_2025, programme: { name: 'MCA Computer Applications (2025 Syllabus)', code: 'MCA25' } },
];
const TYPE_NAMES = { GL: 'General Language', GE: 'General English', CC: 'Core Course', CP: 'Core Practical', AC: 'Allied Course', AO: 'Allied Optional', OP: 'Allied Optional Practical', FC: 'Foundation Course', VE: 'Value Education', AE: 'Ability Enhancement', AECC: 'Ability Enhancement', AEC: 'Ability Enhancement', SEC: 'Skill Enhancement', SP: 'Self-paced Learning', ES: 'Discipline Specific Elective', DSE: 'Discipline Specific Elective', IS: 'Internship', PW: 'Project Work', CE: 'Comprehensive Examination', EL: 'Elective (Project / Visit)', OE: 'Open Elective', SL: 'Self Learning / Online', RM: 'Research Methodology', BC: 'Bridge Course' };
export { SYLLABI, TYPE_NAMES };
