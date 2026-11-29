import type { UniversityProfile } from '../types/universe';

export const INITIAL_UNIVERSITIES: UniversityProfile[] = [
  {
    id: 'mit',
    name: 'Massachusetts Institute of Technology',
    shortName: 'MIT',
    country: 'United States',
    city: 'Cambridge, MA',
    region: 'North America',
    imageUrl: '/src/assets/images/campus_mit_dome_1795945476615.jpg',
    websiteUrl: 'https://www.mit.edu/',
    scholarshipPageUrl: 'https://sfs.mit.edu/',
    establishedYear: 1861,
    worldRankRange: '#1 Global STEM',
    acceptanceRate: '4.5%',
    studentBodySize: '11,920',
    annualTuitionUsd: 61990,
    annualTuitionDisplay: '$61,990 / yr',
    monthlyLivingUsd: 2450,
    scholarshipAvailability: 'High',
    scholarshipSummary: '100% Need-Blind for all international undergraduates; generous research & fellowship stipends for PhD/MS.',
    overviewEditorial: [
      'Massachusetts Institute of Technology operates less like a traditional lecture hall and more like a high-velocity research laboratory. Located across the Charles River from Boston in Cambridge, MIT prioritizes hands-on building ("Mens et Manus") from freshman year through the Undergraduate Research Opportunities Program (UROP), in which over 90% of undergraduates participate.',
      'For international applicants, MIT stands out as one of the very few elite U.S. institutions that is completely need-blind and meets 100% of demonstrated financial need for non-U.S. citizens. However, admissions heavily favor documented technical initiative, independent research, olympiad distinction, or tangible entrepreneurial impact over standard high grades alone.'
    ],
    howToGetIn: {
      gpaExpectation: '3.95+ unweighted GPA (top 1–2% of graduating class) with the most rigorous calculus, physics, and laboratory coursework available.',
      requiredTests: [
        'SAT (1540–1580 middle 50%) or ACT (35–36) — required again for all applicants',
        'IELTS (7.5+ recommended, 7.0 minimum) or TOEFL iBT (100+ recommended, 90 minimum) for non-native English applicants',
        'Graduate (EECS/MechE): GRE optional in select labs, TOEFL/IELTS strict'
      ],
      applicationTimeline: [
        'August–October: Finalize SAT/English tests, request 2 teacher recommendations (1 STEM, 1 Humanities)',
        'November 1: Early Action (EA) deadline — non-binding, open to international students',
        'January 1–5: Regular Action (RA) deadline and MIT Maker Portfolio / Research Supplement upload',
        'February 15: Financial aid documentation (CSS Profile + family tax translations) due'
      ],
      admissionsStrategy: 'Demonstrate collaborative technical depth rather than a generic checklist of clubs. Submit an authentic Maker Portfolio or research abstract explaining what broke, what you iterated, and how you worked with peers.'
    },
    realConditions: {
      campusCulture: 'Intensely collaborative, quirky, and deeply nerdy. Dorm communities (East Campus, Simmons, Baker) shape daily life far more than Greek organizations, with hackathons, midnight problem-set groups, and informal maker spaces always active.',
      academicPressure: 'Severe ("drinking from a firehose"). First-year Pass/No-Record grading cushions the initial shock, but sophomore and junior core classes carry relentless weekly p-sets and lab deadlines where sleep deprivation is a real risk.',
      housingReality: 'Undergraduates are guaranteed 4 years of on-campus dorm housing ($13,000–$15,000/yr). Graduate students face a tight Cambridge/Somerville rental market ($1,600–$2,400/mo for shared apartments) unless lottery-selected for Sidney-Pacific or Ashdown.',
      partTimeWorkOpportunities: 'Undergraduates earn $17–$24/hr via UROP lab assistantships or campus dining/library roles (capped at 20 hrs/week on F-1 visa). Off-campus internships require CPT authorization after one academic year.',
      postGradWorkVisa: 'F-1 Optional Practical Training (OPT) grants 12 months of U.S. work authorization, extended to 36 months total for STEM-designated majors—making MIT graduates highly sought after by H-1B sponsoring tech and biotech firms.'
    },
    costBreakdown: {
      tuitionPerYear: '$61,990',
      rentPerMonth: '$1,550 (dorm / shared grad housing)',
      foodPerMonth: '$580 (meal plan or groceries)',
      transportAndMiscPerMonth: '$320 (MBTA transit, books, winter gear)',
      totalAnnualEstimate: '$88,500 before need-based aid'
    },
    scholarships: [
      {
        name: 'MIT Need-Based International Aid',
        coverage: 'Up to 100% of tuition, housing, and meals based on family income',
        eligibility: 'All admitted undergraduates regardless of citizenship (full ride typical under $75k family income)',
        deadlineNote: 'CSS Profile due Feb 15',
        deadlineIso: '2027-02-15',
        officialUrl: 'https://sfs.mit.edu/undergraduate-students/types-of-aid/mit-scholarships/'
      },
      {
        name: 'MIT Presidential & Departmental Fellowships',
        coverage: 'Full tuition + ~$4,100/month living stipend + health insurance',
        eligibility: 'Incoming PhD and select research MS candidates nominated by department',
        deadlineNote: 'Automatic with Dec 1–15 grad application',
        deadlineIso: '2026-12-15',
        officialUrl: 'https://oge.mit.edu/finances/fellowships/'
      },
      {
        name: 'Legatum Center Fellowship',
        coverage: 'Tuition support + entrepreneurship seed mentorship',
        eligibility: 'Graduate students building ventures for emerging markets',
        deadlineNote: 'Spring cycle after admission',
        officialUrl: 'https://legatum.mit.edu/fellowships/'
      }
    ],
    topFields: ['Artificial Intelligence & ML', 'Robotics & Autonomous Systems', 'Quantum Computing', 'Bioinformatics & Genomics']
  },
  {
    id: 'oxford',
    name: 'University of Oxford',
    shortName: 'Oxford',
    country: 'United Kingdom',
    city: 'Oxford',
    region: 'Europe',
    imageUrl: '/src/assets/images/campus_oxford_quad_1795945476488.jpg',
    websiteUrl: 'https://www.ox.ac.uk/',
    scholarshipPageUrl: 'https://www.ox.ac.uk/admissions/graduate/fees-and-funding',
    establishedYear: 1096,
    worldRankRange: '#1–3 Global',
    acceptanceRate: '13.5%',
    studentBodySize: '26,400',
    annualTuitionUsd: 54200,
    annualTuitionDisplay: '£39,000–£48,620 / yr',
    monthlyLivingUsd: 1850,
    scholarshipAvailability: 'Moderate',
    scholarshipSummary: 'Limited undergraduate aid for overseas students (Reach Oxford), but strong full-funding pipelines at graduate level (Rhodes, Clarendon).',
    overviewEditorial: [
      'Oxford’s defining feature is not its age, but its tutorial system: weekly one-on-two or one-on-one academic interrogations with leading scholars where students defend original essays or mathematical proofs line by line. You apply both to a specific degree course and to one of 30+ autonomous colleges that act as your housing, dining, and pastoral home.',
      'Unlike U.S. holistic admissions, Oxford is rigorously academic. Extracurricular breadth like varsity sports or volunteering carries almost zero weight unless it directly demonstrates intellectual curiosity in your chosen subject. Admission hinges on subject-specific aptitude tests and intense live academic interviews.'
    ],
    howToGetIn: {
      gpaExpectation: 'A*AA to A*A*A at A-Levels, 39–42/45 IB Diploma, or 3.9+ US GPA with 5s on 3–4 relevant AP exams.',
      requiredTests: [
        'Subject-specific Admissions Test (MAT for Maths/CS, PAT for Physics, LNAT for Law, TSA for PPE)',
        'IELTS Academic 7.5 overall (7.0 minimum in every sub-component) or TOEFL iBT 110',
        'Written work samples required for Humanities and History degrees'
      ],
      applicationTimeline: [
        'August–September: Register early for Oxford subject admissions test',
        'October 15: Strict UCAS application deadline (earlier than standard UK universities)',
        'Late October–November: Sit aptitude test and submit graded written work',
        'December: Shortlisted candidates complete 2–3 virtual or in-person academic interviews; decisions in January'
      ],
      admissionsStrategy: 'Every sentence of your Personal Statement must focus on your subject—books critiqued, research questions explored, and independent problem solving. Prepare for interviews by practicing thinking aloud on unfamiliar problems rather than reciting memorized facts.'
    },
    realConditions: {
      campusCulture: 'Historic, college-centric, and formal yet intellectually vibrant. Formal hall dinners, student union debates, and rowing coexist with intense 8-week "Trinity/Michaelmas/Hilary" terms.',
      academicPressure: 'Short, compressed 8-week terms create intense reading and essay sprints (often 2–3 analytical essays or problem sheets per week), balanced by longer 6-week vacations meant for independent consolidation.',
      housingReality: 'Most colleges guarantee accommodation for first-year undergraduates and many offer 2–3 years (£650–£900/mo). Private housing in East Oxford or Jericho for later years and postgrads is expensive (£850–£1,250/mo shared) with fierce competition.',
      partTimeWorkOpportunities: 'Undergraduates are largely prohibited by Oxford term-time rules from working regular part-time jobs during the 8-week terms due to workload; UK Student Visa allows up to 20 hrs/week mainly used during vacations or by postgrads.',
      postGradWorkVisa: 'The UK Graduate Route grants 2 years of unrestricted post-study work authorization after completing a Bachelor’s or Master’s degree (3 years for PhDs), with options to transition into Skilled Worker sponsorship.'
    },
    costBreakdown: {
      tuitionPerYear: '£42,500 (~$54,200 avg overseas)',
      rentPerMonth: '£820 ($1,050 college/shared flat)',
      foodPerMonth: '£350 ($445 college hall & groceries)',
      transportAndMiscPerMonth: '£280 ($355 bicycle, books, bills)',
      totalAnnualEstimate: '$76,400 (overseas undergraduate)'
    },
    scholarships: [
      {
        name: 'Reach Oxford Scholarship',
        coverage: 'Full tuition fees + living grant + one return airfare per year',
        eligibility: 'Undergraduate applicants from low-income countries with exceptional merit and financial need',
        deadlineNote: 'Apply in Feb after Oct UCAS submission',
        deadlineIso: '2027-02-12',
        officialUrl: 'https://www.ox.ac.uk/admissions/undergraduate/fees-and-funding/oxford-support/reach-oxford-scholarship'
      },
      {
        name: 'Clarendon Fund Scholarships',
        coverage: 'Full course fees + generous annual living stipend (~£19,237+)',
        eligibility: 'All graduate applicants (MSc/DPhil) automatically considered if applying by Dec/Jan deadline',
        deadlineNote: 'December or January graduate deadline',
        deadlineIso: '2026-12-04',
        officialUrl: 'https://www.ox.ac.uk/clarendon'
      },
      {
        name: 'Rhodes Scholarship',
        coverage: 'Full tuition, college fees, ~£19,092/yr stipend, travel & visa costs',
        eligibility: 'Postgraduate applicants across eligible global constituencies with leadership & academic excellence',
        deadlineNote: 'Varies by country (July–October)',
        officialUrl: 'https://www.rhodeshouse.ox.ac.uk/scholarships/the-rhodes-scholarship/'
      }
    ],
    topFields: ['Environmental Policy & Climate Law', 'Bioinformatics & Genomics', 'Artificial Intelligence & ML', 'Traditional Literature']
  },
  {
    id: 'lums',
    name: 'Lahore University of Management Sciences (LUMS)',
    shortName: 'LUMS',
    country: 'Pakistan',
    city: 'Lahore',
    region: 'Asia',
    imageUrl: '/src/assets/images/campus_lums_lahore_1795945477359.jpg',
    websiteUrl: 'https://lums.edu.pk/',
    scholarshipPageUrl: 'https://financial-aid.lums.edu.pk/',
    establishedYear: 1985,
    worldRankRange: '#535 Global / #1 Pakistan Business & CS',
    acceptanceRate: '14%–18%',
    studentBodySize: '5,600',
    annualTuitionUsd: 6400,
    annualTuitionDisplay: 'PKR 1.75M–1.95M (~$6,400 / yr)',
    monthlyLivingUsd: 380,
    scholarshipAvailability: 'High',
    scholarshipSummary: 'Flagship National Outreach Programme (NOP) provides 100%+ full tuition, hostel, and stipend coverage alongside generous merit & need aid.',
    overviewEditorial: [
      'Situated on a tightly secured 100-acre residential campus in DHA Lahore, LUMS is Pakistan’s premier private research university and a recognized launchpad for both South Asian corporate leadership and fully funded graduate placements at Ivy League and European institutions.',
      'Its Suleman Dawood School of Business (AACSB-accredited) and Syed Babar Ali School of Science & Engineering operate on an American liberal-arts credit-hour model with relative grading, modern labs, and an unusually active student society ecosystem that runs late into the evening.'
    ],
    howToGetIn: {
      gpaExpectation: 'Minimum 70% in FSc/Matric (competitive admits average 85%+) or 2 Bs and 1 C minimum in A-Levels (competitive admits carry A*AA–AAB).',
      requiredTests: [
        'LCAT (LUMS Common Admission Test) OR SAT (1350+ competitive for SSE/SDSB, 1450+ for merit scholarships)',
        'SSE Science Subject Test required for Science & Engineering applicants (or ACT Science)',
        'MBA/MS: GMAT / GRE / LGAT + formal interview panel'
      ],
      applicationTimeline: [
        'November–January: Online portal opens; prepare SAT or register for LCAT',
        'February (Early Feb): Application and financial aid submission deadline',
        'March: LCAT & SSE Subject Test sittings in major cities',
        'April–July: Rolling admission offers and financial aid package letters issued'
      ],
      admissionsStrategy: 'Strong SAT scores (1400+) dramatically improve admission odds at SBASSE and SDSB. Submit financial aid documentation early and completely, as LUMS assesses merit admission independently from need-based aid.'
    },
    realConditions: {
      campusCulture: 'Tight-knit, entrepreneurial, and socially dynamic. Students spend long hours in the central academic block, Pepsi Dining Centre (PDC), and student-led societies (LES, SPADES, LCSS) with high freedom of discourse on campus.',
      academicPressure: 'High due to curved/relative grading in core SDSB and Computer Science courses. Maintaining a 3.5+ CGPA requires consistent quiz, project, and class participation performance every week.',
      housingReality: 'On-campus hostels (male & female wings) are clean, air-conditioned/heated, and affordable (~$160/mo equivalent), though triple-occupancy is common in freshman year. Off-campus DHA Phase 4/5 shared flats run $180–$320/mo.',
      partTimeWorkOpportunities: 'Formal off-campus part-time jobs are limited, but on-campus Teaching Assistantships (TA), Research Assistantships (RA), and paid summer internships at Lahore tech startups/multinationals are widely accessible.',
      postGradWorkVisa: 'For domestic graduates, LUMS has the strongest corporate recruitment pipeline in Pakistan and a strong track record placing top-quartile students into fully funded MS/PhD programs in the US, UK, and Germany. International students require employer sponsorship in Pakistan.'
    },
    costBreakdown: {
      tuitionPerYear: '$6,400 (PKR ~1.8M avg full-load)',
      rentPerMonth: '$155 (on-campus hostel)',
      foodPerMonth: '$125 (campus dining & Khokha)',
      transportAndMiscPerMonth: '$100 (books, utilities, local travel)',
      totalAnnualEstimate: '$10,960 (or $0 with NOP full aid)'
    },
    scholarships: [
      {
        name: 'National Outreach Programme (NOP)',
        coverage: '100% tuition waiver + hostel lodging + monthly living stipend + book allowance',
        eligibility: 'High-achieving students across Pakistan facing financial hardship; starts via summer coaching session',
        deadlineNote: 'NOP applications typically due March (prior year)',
        deadlineIso: '2027-03-10',
        officialUrl: 'https://nop.lums.edu.pk/'
      },
      {
        name: 'LUMS Merit Scholarship',
        coverage: '50% to 100% tuition fee waiver',
        eligibility: 'Top ~5%–10% ranked applicants to each school based on entrance test & academic record',
        deadlineNote: 'Automatic consideration upon admission',
        officialUrl: 'https://financial-aid.lums.edu.pk/merit-scholarships'
      },
      {
        name: 'Need-Based Financial Aid & Interest-Free Loans',
        coverage: '25% to 100% tuition support combining grants and deferred loans',
        eligibility: 'Demonstrated household financial need verified via asset/income review',
        deadlineNote: 'Submitted concurrently in February',
        deadlineIso: '2027-02-05',
        officialUrl: 'https://financial-aid.lums.edu.pk/'
      }
    ],
    topFields: ['Artificial Intelligence & ML', 'Financial Engineering & Quant', 'Supply Chain & Logistics', 'Bioinformatics & Genomics']
  },
  {
    id: 'tum',
    name: 'Technical University of Munich (TUM)',
    shortName: 'TUM',
    country: 'Germany',
    city: 'Munich',
    region: 'Europe',
    imageUrl: '/src/assets/images/campus_tum_munich_1795945477897.jpg',
    websiteUrl: 'https://www.tum.de/en/',
    scholarshipPageUrl: 'https://www.tum.de/en/studies/fees-and-financial-aid/scholarships',
    establishedYear: 1868,
    worldRankRange: '#28 Global / #1 Germany Engineering',
    acceptanceRate: '8%–20% (varies by program)',
    studentBodySize: '52,500',
    annualTuitionUsd: 4300,
    annualTuitionDisplay: '€2,000–€6,000 / semester (non-EU) or €152 fee',
    monthlyLivingUsd: 1450,
    scholarshipAvailability: 'Moderate',
    scholarshipSummary: 'Recently introduced non-EU tuition fees (€2k–€6k/sem) offset by automatic merit waivers, TUM tuition scholarships, and DAAD fellowships.',
    overviewEditorial: [
      'Technical University of Munich is Germany’s flagship entrepreneurial engineering powerhouse, split across the downtown Munich main campus, the sprawling Garching science/informatics hub, and Weihenstephan’s life sciences campus. Deeply woven into Bavaria’s industrial backbone (BMW, Siemens, Infineon, Airbus), TUM turns research directly into patents and startups via UnternehmerTUM.',
      'Important recent reality check: starting from Winter 2024/25, Bavaria introduced tuition fees for new non-EU international students (€2,000–€3,000/semester for Bachelor’s, €4,000–€6,000/semester for Master’s), ending the completely free era—though living costs in Munich remain the primary budget constraint, and fee waivers exist for high merit or need.'
    ],
    howToGetIn: {
      gpaExpectation: 'Equivalent to German grade 1.0–2.0 (roughly 3.4–3.8+ US GPA or 80%+ international equivalent) with exact credit-hour matching in core prerequisites.',
      requiredTests: [
        'VPD (Vorprüfungsdokumentation) via uni-assist for international certificates — start 8 weeks early!',
        'German (TestDaF 4x4 / DSH-2) for German-taught Bachelor’s; IELTS 6.5+ / TOEFL 88+ for English-taught Master’s',
        'GRE required for several non-EU Master’s (Informatics, Data Engineering, Electrical Engineering)'
      ],
      applicationTimeline: [
        'February–April: Request uni-assist VPD verification and check module-to-module curriculum matching',
        'May 31: Strict Winter Semester application deadline for most Master’s programs (July 15 for Bachelor’s)',
        'June–August: Aptitude assessment (Eignungsfeststellungsverfahren) stage 1 & 2 interviews',
        'July–September: Blocked account (€11,904/yr proof) and German student visa processing'
      ],
      admissionsStrategy: 'German admissions are curriculum-matching machines. Create a crisp module description PDF mapping your exact undergraduate courses (algorithms, linear algebra, thermodynamics) to TUM’s prerequisite credits—missing 5 ECTS in theoretical CS causes automatic rejection regardless of GPA.'
    },
    realConditions: {
      campusCulture: 'Independent, pragmatic, and research-driven rather than campus-social. Students commute via U-Bahn U6 to Garching, spend hours in MakerSpace, and enjoy Munich’s beer gardens, Alps weekend hikes, and clean urban infrastructure.',
      academicPressure: 'Notorious "GOP" (Grundlagen- und Orientierungsprüfung) exams in early semesters weed out students who fall behind—failure twice in mandatory foundation exams leads to exmatriculation across Germany.',
      housingReality: 'Munich is the hardest and priciest student housing market in Germany. Public Studentenwerk dorms (€350–€480/mo) have 3–5 semester waitlists; private WG shared rooms cost €750–€1,100/mo, so start searching 3 months before arrival and beware rental scams.',
      partTimeWorkOpportunities: 'International students can work 140 full days (or 280 half days) per year. Working-student ("Werkstudent") roles at Munich tech/engineering firms pay €15–€22/hr and often convert directly into full-time offers.',
      postGradWorkVisa: 'Graduates receive an automatic 18-month Job Seeker Residence Permit with unrestricted work rights while looking for degree-relevant employment, followed by fast-track EU Blue Card and permanent residency in 21–33 months.'
    },
    costBreakdown: {
      tuitionPerYear: '€4,000–€12,000 (non-EU) + €304 semester fee',
      rentPerMonth: '€820 (private WG room; €400 if dorm)',
      foodPerMonth: '€310 (Mensa canteen & Aldi/Lidl)',
      transportAndMiscPerMonth: '€200 (Deutschlandticket €49–58 + health insurance €130)',
      totalAnnualEstimate: '€20,000–€28,000 ($21,500–$30,000)'
    },
    scholarships: [
      {
        name: 'TUM Tuition Fee Waiver & Merit Scholarship',
        coverage: '100% waiver of non-EU tuition fees per semester',
        eligibility: 'Need-based and top-merit non-EU admits assessed directly via TUMonline portal',
        deadlineNote: 'Aligned with semester admission offer',
        officialUrl: 'https://www.tum.de/en/studies/fees-and-financial-aid/tuition-fees/waivers-and-scholarships'
      },
      {
        name: 'DAAD Study Scholarships (STEM / Postgraduate)',
        coverage: '€992/month stipend + health insurance + travel allowance',
        eligibility: 'International graduates with strong academic rank and 1–2 years experience/motivation',
        deadlineNote: 'August–November (one year prior)',
        officialUrl: 'https://www.daad.de/en/studying-in-germany/scholarships/'
      },
      {
        name: 'Deutschlandstipendium at TUM',
        coverage: '€300/month non-repayable grant',
        eligibility: 'Enrolled students with top grades and civic/extracurricular commitment',
        deadlineNote: 'June–July annual call',
        officialUrl: 'https://www.tum.de/en/studies/fees-and-financial-aid/scholarships/tum-scholarships/deutschlandstipendium'
      }
    ],
    topFields: ['Robotics & Autonomous Systems', 'Renewable Energy Engineering', 'Artificial Intelligence & ML', 'Quantum Computing']
  },
  {
    id: 'toronto',
    name: 'University of Toronto',
    shortName: 'U of T',
    country: 'Canada',
    city: 'Toronto',
    region: 'North America',
    imageUrl: '/src/assets/images/campus_toronto_hart_1795945478052.jpg',
    websiteUrl: 'https://www.utoronto.ca/',
    scholarshipPageUrl: 'https://future.utoronto.ca/finances/scholarships/',
    establishedYear: 1827,
    worldRankRange: '#21–25 Global / #1 Canada',
    acceptanceRate: '43% overall / ~8%–14% CS & Engineering',
    studentBodySize: '99,000',
    annualTuitionUsd: 45500,
    annualTuitionDisplay: 'CAD $61,720–$67,370 / yr',
    monthlyLivingUsd: 1850,
    scholarshipAvailability: 'Moderate',
    scholarshipSummary: 'Flagship Lester B. Pearson full-ride for top global leaders; otherwise high international tuition with moderate entrance merit awards ($10k–$20k CAD).',
    overviewEditorial: [
      'Spread across historic St. George campus in downtown Toronto plus suburban Mississauga and Scarborough campuses, University of Toronto is North America’s premier public research powerhouse and the birthplace of deep learning research led by Geoffrey Hinton and the Vector Institute.',
      'Students often misread U of T’s headline acceptance rate: while general humanities admit around 40%, Computer Science, Rotman Commerce, and Engineering Science are intensely selective—and even after entering, first-year "POSt" (Program of Study) grade cutoffs act as a secondary filter for top specializations.'
    ],
    howToGetIn: {
      gpaExpectation: 'Low-to-mid 90%s average in Grade 12 (3.8–3.95+ US GPA, 37–41 IB) with high marks in Calculus & Vectors and Physics/Chemistry for Engineering.',
      requiredTests: [
        'IELTS Academic 6.5 overall (minimum 6.0 per band) or TOEFL iBT 100 (22 writing)',
        'SAT/ACT optional for most curricula, recommended if applying from US-pattern schools',
        'Engineering & Rotman Commerce require timed online video/written assessments'
      ],
      applicationTimeline: [
        'October–November: School nomination required for Lester B. Pearson International Scholarship',
        'November 7: Early consideration target via OUAC (Ontario Universities’ Application Centre)',
        'January 15: Main application deadline for St. George Arts & Science, Engineering, and Rotman',
        'February–May: Upload transcripts, supplementary Engineering/Rotman profiles, and receive rolling offers'
      ],
      admissionsStrategy: 'Be strategic about which St. George college you rank first (Trinity, Victoria, and St. Michael’s carry distinct residence/scholarship perks). For Computer Science, target the direct-entry CS stream rather than trying to transfer in from general Arts & Science.'
    },
    realConditions: {
      campusCulture: 'Urban, diverse, and massive—over half of St. George students commute, creating a cosmopolitan city-campus energy centered around Robarts Library, Hart House, and College Street.',
      academicPressure: 'Demanding and notoriously unsentimental ("U of Tears" is a genuine student nickname). Course averages in introductory STEM hover around C+/B- (65%–70%), requiring self-discipline to clear POSt thresholds or qualify for graduate school.',
      housingReality: 'First-year undergraduates are guaranteed residence if requested by March 31 (CAD $14,000–$21,000/yr with meal plan). Toronto’s private rental market is tight and expensive: expect CAD $1,300–$1,800/mo for a bedroom in a shared downtown condo.',
      partTimeWorkOpportunities: 'Canadian study permits allow up to 24 hours/week off-campus during academic terms and full-time during scheduled breaks. PEY Co-op (Professional Experience Year) places Engineering/CS students in paid 12–16 month roles earning CAD $55,000–$80,000.',
      postGradWorkVisa: 'Eligible graduates receive a Post-Graduation Work Permit (PGWP) of up to 3 years (for programs ≥ 2 years), offering one of the clearest pathways in the developed world toward Canadian Permanent Residency via Express Entry.'
    },
    costBreakdown: {
      tuitionPerYear: 'CAD $63,500 (~$45,500 USD)',
      rentPerMonth: 'CAD $1,550 ($1,120 USD shared downtown)',
      foodPerMonth: 'CAD $520 ($375 USD)',
      transportAndMiscPerMonth: 'CAD $480 ($355 USD TTC pass, UHIP health, books)',
      totalAnnualEstimate: 'CAD $92,000 (~$66,500 USD)'
    },
    scholarships: [
      {
        name: 'Lester B. Pearson International Scholarship',
        coverage: '100% tuition, books, incidental fees, and 4 years full residence support',
        eligibility: 'Top international high school students nominated by their school for academic excellence & leadership',
        deadlineNote: 'School nomination by Oct; app by Nov/Jan',
        deadlineIso: '2027-01-15',
        officialUrl: 'https://future.utoronto.ca/pearson/'
      },
      {
        name: 'U of T International Scholar Awards',
        coverage: 'CAD $25,000–$100,000 total spread over 4 years',
        eligibility: 'Automatic merit consideration for top incoming international undergraduates',
        deadlineNote: 'Automatic upon OUAC submission',
        officialUrl: 'https://future.utoronto.ca/finances/scholarships/'
      },
      {
        name: 'Connaught International Scholarship (PhD)',
        coverage: 'Tuition differential + minimum CAD $35,000+ funding package',
        eligibility: 'Top-ranked incoming international doctoral students',
        deadlineNote: 'Nominated by graduate department',
        officialUrl: 'https://www.sgs.utoronto.ca/awards/connaught-international-scholarship/'
      }
    ],
    topFields: ['Artificial Intelligence & ML', 'Bioinformatics & Genomics', 'Nursing & Health Informatics', 'Financial Engineering & Quant']
  },
  {
    id: 'melbourne',
    name: 'University of Melbourne',
    shortName: 'UniMelb',
    country: 'Australia',
    city: 'Melbourne',
    region: 'Australia',
    imageUrl: '/src/assets/images/campus_melbourne_sandstone_1795945478797.jpg',
    websiteUrl: 'https://www.unimelb.edu.au/',
    scholarshipPageUrl: 'https://scholarships.unimelb.edu.au/',
    establishedYear: 1853,
    worldRankRange: '#13 Global / #1 Australia',
    acceptanceRate: '70% (grade-threshold based)',
    studentBodySize: '54,000',
    annualTuitionUsd: 36500,
    annualTuitionDisplay: 'AUD $48,000–$56,000 / yr',
    monthlyLivingUsd: 1650,
    scholarshipAvailability: 'Moderate',
    scholarshipSummary: 'Automatic 10%–100% Melbourne International Undergraduate Scholarships plus full-tuition Graduate Research Scholarships with AUD $37,000/yr stipends.',
    overviewEditorial: [
      'Positioned in Parkville just north of Melbourne’s central business district, the University of Melbourne runs the "Melbourne Model"—broad three-year undergraduate degrees (Arts, Science, Commerce, Biomedicine) paired with specialized graduate professional degrees in Engineering, Law, or Medicine.',
      'Unlike U.S. holistic admissions, Australian Group of Eight admissions are transparent and grade-driven: if you meet the guaranteed ATAR/IB/A-Level entry score and English prerequisite, you receive an offer. The challenge for international students is managing high living costs in Melbourne while balancing recent Australian visa and work-hour regulations.'
    ],
    howToGetIn: {
      gpaExpectation: 'IB 31–39+, A-Levels AAB–BBB (varies by faculty; Commerce & Biomedicine higher), or 85%–90%+ national high school equivalent.',
      requiredTests: [
        'IELTS Academic 6.5 overall (no band below 6.0) or TOEFL iBT 79+ (higher 7.0+ for Law/Education/Medicine)',
        'SAT/ACT accepted for US-curriculum applicants (typically 1320–1420+ depending on degree)',
        'No interviews or essays required for standard undergraduate Science/Commerce/Arts entry'
      ],
      applicationTimeline: [
        'Two main intakes: Semester 1 (late February start — apply by Oct/Nov) and Semester 2 (late July start — apply by Apr/May)',
        'Submit certified academic transcripts and English test results via UniMelb portal or authorized agent',
        'Receive conditional/unconditional offer, pay 1st semester tuition deposit + OSHC health cover',
        'Apply for Australian Student Visa (Subclass 500) at least 8–10 weeks prior to orientation'
      ],
      admissionsStrategy: 'Verify exact mathematics prerequisites early—Melbourne Commerce and Engineering pathways strictly enforce Calculus/Advanced Math at high school level. Apply well ahead of intake deadlines to maximize automatic merit fee-remission consideration.'
    },
    realConditions: {
      campusCulture: 'Cosmopolitan, coffee-obsessed, and intellectually independent. Students enjoy historic sandstone cloisters alongside modern timber pavilions, with easy tram access into Fitzroy, Carlton, and CBD.',
      academicPressure: 'Balanced and manageable during mid-semester, though final exams carry 50%–70% of subject weighting. Expect strong emphasis on independent self-study outside 12–16 weekly contact hours.',
      housingReality: 'Residential colleges (Ormond, Trinity) offer rich community life at premium cost (AUD $32,000+/yr catered). Most international students rent shared apartments in Carlton/North Melbourne or purpose-built student housing (AUD $320–$480/week).',
      partTimeWorkOpportunities: 'Subclass 500 student visas permit 48 hours per fortnight during semester and unlimited hours during scheduled breaks. High minimum wage (AUD $24+/hr) in hospitality, retail, and campus tutoring genuinely covers day-to-day living expenses.',
      postGradWorkVisa: 'Temporary Graduate Visa (Subclass 485) grants 2 years of post-study work rights for Bachelor’s and Master’s by coursework (3 years for Master’s by research/PhD), providing solid runway for skilled migration or employer sponsorship.'
    },
    costBreakdown: {
      tuitionPerYear: 'AUD $52,500 (~$35,000 USD)',
      rentPerMonth: 'AUD $1,650 ($1,080 USD shared apartment)',
      foodPerMonth: 'AUD $520 ($340 USD groceries & cafes)',
      transportAndMiscPerMonth: 'AUD $350 ($230 USD Myki tram, OSHC, phone)',
      totalAnnualEstimate: 'AUD $82,740 (~$54,800 USD)'
    },
    scholarships: [
      {
        name: 'Melbourne International Undergraduate Scholarship',
        coverage: 'AUD $10,000 fee remission in year 1, 50% fee remission, or 100% 3-year tuition remission',
        eligibility: 'Automatically assessed for high-achieving international students who hold an unconditional offer',
        deadlineNote: 'No separate application required',
        officialUrl: 'https://scholarships.unimelb.edu.au/awards/melbourne-international-undergraduate-scholarship'
      },
      {
        name: 'Melbourne Research Scholarship (MRS)',
        coverage: '100% tuition fee offset + AUD $37,000/yr living stipend + relocation grant',
        eligibility: 'Top domestic and international Master’s by Research & PhD applicants',
        deadlineNote: 'Round 1 closes October 31',
        deadlineIso: '2027-10-31',
        officialUrl: 'https://scholarships.unimelb.edu.au/awards/graduate-research-scholarships'
      },
      {
        name: 'Australia Awards / Faculty Bursaries',
        coverage: 'Partial to full tuition and living support depending on partner country',
        eligibility: 'Applicants from Indo-Pacific & partner nations returning to contribute locally',
        deadlineNote: 'Typically February–April',
        deadlineIso: '2027-04-30',
        officialUrl: 'https://www.dfat.gov.au/people-to-people/australia-awards'
      }
    ],
    topFields: ['Bioinformatics & Genomics', 'Nursing & Health Informatics', 'Architecture & Urbanism', 'Environmental Policy & Climate Law']
  }
];
