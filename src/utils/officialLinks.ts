import type { UniversityProfile } from '../types/universe';

const CURATED_WEBSITE_BY_ID: Record<string, string> = {
  mit: 'https://www.mit.edu/',
  oxford: 'https://www.ox.ac.uk/',
  lums: 'https://lums.edu.pk/',
  tum: 'https://www.tum.de/en/',
  toronto: 'https://www.utoronto.ca/',
  melbourne: 'https://www.unimelb.edu.au/',
  'global-united-states-stanford': 'https://www.stanford.edu/',
  'global-united-states-harvard': 'https://www.harvard.edu/',
  'global-canada-mcgill': 'https://www.mcgill.ca/',
  'global-canada-waterloo': 'https://uwaterloo.ca/',
  'global-mexico-unam': 'https://www.unam.mx/',
  'global-jamaica-uwi-mona': 'https://www.mona.uwi.edu/',
  'global-cuba-uh': 'https://www.uh.cu/',
  'global-dominican-republic-uasd': 'https://uasd.edu.do/',
  'global-bahamas-ub': 'https://www.ub.edu.bs/',
  'global-barbados-uwi-cave-hill': 'https://www.cavehill.uwi.edu/',
  'global-trinidad-and-tobago-uwi-st-augustine': 'https://sta.uwi.edu/',
  'global-haiti-ueh': 'https://www.ueh.edu.ht/',
  'global-grenada-sgu': 'https://www.sgu.edu/',
  'global-belize-ub-belize': 'https://www.ub.edu.bz/',
  'global-costa-rica-ucr': 'https://www.ucr.ac.cr/',
  'global-panama-utp': 'https://utp.ac.pa/',
  'global-guatemala-usac': 'https://www.usac.edu.gt/',
  'global-honduras-unah': 'https://www.unah.edu.hn/',
  'global-el-salvador-ues': 'https://www.ues.edu.sv/',
  'global-nicaragua-unan': 'https://www.unan.edu.ni/',
  'global-brazil-usp': 'https://www5.usp.br/',
  'global-argentina-uba': 'https://www.uba.ar/',
  'global-chile-uc-chile': 'https://www.uc.cl/',
  'global-colombia-unal': 'https://unal.edu.co/',
  'global-peru-pucp': 'https://www.pucp.edu.pe/',
  'global-venezuela-ucv': 'https://www.ucv.ve/',
  'global-ecuador-usfq': 'https://www.usfq.edu.ec/',
  'global-bolivia-umsa': 'https://www.umsa.bo/',
  'global-paraguay-una': 'https://www.una.py/',
  'global-uruguay-udelar': 'https://udelar.edu.uy/',
  'global-guyana-ug': 'https://www.uog.edu.gy/',
  'global-suriname-adekus': 'https://www.uvs.edu/',
  'global-united-kingdom-cambridge': 'https://www.cam.ac.uk/',
  'global-switzerland-eth-zurich': 'https://ethz.ch/en.html',
  'global-switzerland-epfl': 'https://www.epfl.ch/en/',
  'global-france-sorbonne': 'https://www.sorbonne-universite.fr/en',
  'global-netherlands-tu-delft': 'https://www.tudelft.nl/en/',
  'global-belgium-ku-leuven': 'https://www.kuleuven.be/english/',
  'global-sweden-kth': 'https://www.kth.se/en',
  'global-norway-ntnu': 'https://www.ntnu.edu/',
  'global-finland-aalto': 'https://www.aalto.fi/en',
  'global-denmark-dtu': 'https://www.dtu.dk/english/',
  'global-iceland-h': 'https://english.hi.is/',
  'global-ireland-tcd': 'https://www.tcd.ie/',
  'global-italy-polimi': 'https://www.polimi.it/en/',
  'global-spain-ub': 'https://web.ub.edu/en/',
  'global-portugal-ulisboa': 'https://www.ulisboa.pt/en',
  'global-austria-tu-wien': 'https://www.tuwien.at/en/',
  'global-luxembourg-uni-lu': 'https://www.uni.lu/en/',
  'global-poland-uw': 'https://en.uw.edu.pl/',
  'global-czech-republic-cuni': 'https://cuni.cz/UKEN-1.html',
  'global-slovakia-uniba': 'https://uniba.sk/en/',
  'global-hungary-elte': 'https://www.elte.hu/en/',
  'global-romania-ub-romania': 'https://unibuc.ro/?lang=en',
  'global-bulgaria-su-sofia': 'https://www.uni-sofia.bg/eng',
  'global-greece-nkua': 'https://en.uoa.gr/',
  'global-cyprus-ucy': 'https://www.ucy.ac.cy/?lang=en',
  'global-malta-um': 'https://www.um.edu.mt/',
  'global-estonia-utartu': 'https://ut.ee/en',
  'global-latvia-ul': 'https://www.lu.lv/en/',
  'global-lithuania-vu': 'https://www.vu.lt/en/',
  'global-slovenia-ul-slovenia': 'https://www.uni-lj.si/eng/',
  'global-croatia-unizg': 'https://www.unizg.hr/homepage/',
  'global-serbia-ubg': 'https://www.bg.ac.rs/en/',
  'global-bosnia-and-herzegovina-unsa': 'https://www.unsa.ba/en',
  'global-montenegro-ucg': 'https://www.ucg.ac.me/',
  'global-north-macedonia-ukim': 'https://www.ukim.edu.mk/en_index.php',
  'global-albania-ut-tirana': 'https://unitir.edu.al/',
  'global-kosovo-up': 'https://uni-pr.edu/',
  'global-ukraine-knu': 'https://knu.ua/en/',
  'global-belarus-bsu': 'https://bsu.by/en/',
  'global-moldova-usm': 'https://usm.md/',
  'global-russia-msu': 'https://msu.ru/en/',
  'global-georgia-tsu': 'https://www.tsu.ge/en',
  'global-armenia-ysu': 'https://www.ysu.am/en',
  'global-azerbaijan-ada': 'https://www.ada.edu.az/',
  'global-andorra-uda': 'https://www.uda.ad/',
  'global-monaco-ium': 'https://www.monaco.edu/',
  'global-liechtenstein-unili': 'https://www.uni.li/en',
  'global-san-marino-unirsm': 'https://www.unirsm.sm/en/',
  'global-turkey-bo-azi-i': 'https://bogazici.edu.tr/en_US',
  'global-saudi-arabia-kfupm': 'https://www.kfupm.edu.sa/',
  'global-united-arab-emirates-khalifa-univ': 'https://www.ku.ac.ae/',
  'global-qatar-qu': 'https://www.qu.edu.qa/',
  'global-kuwait-ku': 'https://www.ku.edu.kw/',
  'global-bahrain-uob': 'https://www.uob.edu.bh/',
  'global-oman-squ': 'https://www.squ.edu.om/',
  'global-jordan-uj': 'https://www.ju.edu.jo/',
  'global-lebanon-aub': 'https://www.aub.edu.lb/',
  'global-israel-technion': 'https://www.technion.ac.il/en/',
  'global-palestine-bzu': 'https://www.birzeit.edu/en',
  'global-iran-sharif': 'https://en.sharif.edu/',
  'global-iraq-uob': 'https://en.uobaghdad.edu.iq/',
  'global-syria-du-syria': 'https://www.damascusuniversity.edu.sy/',
  'global-yemen-su-yemen': 'https://su.edu.ye/',
  'global-singapore-nus': 'https://www.nus.edu.sg/',
  'global-japan-utokyo': 'https://www.u-tokyo.ac.jp/en/',
  'global-south-korea-snu': 'https://en.snu.ac.kr/',
  'global-south-korea-kaist': 'https://www.kaist.ac.kr/en/',
  'global-china-tsinghua': 'https://www.tsinghua.edu.cn/en/',
  'global-taiwan-ntu-taiwan': 'https://www.ntu.edu.tw/english/',
  'global-india-iit-bombay': 'https://www.iitb.ac.in/',
  'global-pakistan-nust': 'https://nust.edu.pk/',
  'global-bangladesh-buet': 'https://www.buet.ac.bd/',
  'global-sri-lanka-uoc': 'https://cmb.ac.lk/',
  'global-nepal-tu-nepal': 'https://tu.edu.np/',
  'global-bhutan-rub': 'https://www.rub.edu.bt/',
  'global-maldives-mnu': 'https://mnu.edu.mv/',
  'global-afghanistan-ku-kabul': 'https://ku.edu.af/',
  'global-malaysia-um-malaysia': 'https://www.um.edu.my/',
  'global-indonesia-ui': 'https://www.ui.ac.id/en/',
  'global-thailand-chula': 'https://www.chula.ac.th/en/',
  'global-vietnam-vnu-hanoi': 'https://vnu.edu.vn/eng/',
  'global-philippines-up-diliman': 'https://upd.edu.ph/',
  'global-brunei-ubd': 'https://ubd.edu.bn/',
  'global-cambodia-rupp': 'https://www.rupp.edu.kh/',
  'global-laos-nuol': 'https://www.nuol.edu.la/',
  'global-myanmar-uy': 'https://www.uy.edu.mm/',
  'global-timor-leste-untl': 'https://untl.edu.tl/',
  'global-mongolia-num': 'https://www.num.edu.mn/en/',
  'global-kazakhstan-kaznu': 'https://www.kaznu.kz/en',
  'global-uzbekistan-tuit': 'https://tuit.uz/en',
  'global-kyrgyzstan-auca': 'https://auca.kg/',
  'global-tajikistan-tnu': 'https://tnu.tj/',
  'global-turkmenistan-tsu-ashgabat': 'https://tdu.edu.tm/',
  'global-north-korea-kisu': 'http://www.ryongnamsan.edu.kp/',
  'global-new-zealand-auckland': 'https://www.auckland.ac.nz/',
  'global-fiji-usp-fiji': 'https://www.usp.ac.fj/',
  'global-papua-new-guinea-upng': 'https://www.upng.ac.pg/',
  'global-samoa-nus-samoa': 'https://nus.edu.ws/',
  'global-tonga-tnu-tonga': 'https://www.tongaeducation.gov.to/',
  'global-vanuatu-nuv': 'https://www.univ.edu.vu/',
  'global-solomon-islands-sinu': 'https://www.sinu.edu.sb/',
  'global-kiribati-usp-kiribati': 'https://www.usp.ac.fj/kiribati-campus/',
  'global-micronesia-com-fsm': 'https://www.comfsm.fm/',
  'global-marshall-islands-cmi': 'https://www.cmi.edu/',
  'global-palau-pcc': 'https://pcc.palau.edu/',
  'global-tuvalu-usp-tuvalu': 'https://www.usp.ac.fj/tuvalu-campus/',
  'global-nauru-usp-nauru': 'https://www.usp.ac.fj/nauru-campus/',
  'global-south-africa-uct': 'https://www.uct.ac.za/',
  'global-egypt-cairo-univ': 'https://cu.edu.eg/Home',
  'global-morocco-um5': 'https://www.um5.ac.ma/um5/',
  'global-tunisia-utm': 'https://utm.rnu.tn/utm/en/',
  'global-algeria-usthb': 'https://www.usthb.dz/',
  'global-libya-uot-libya': 'https://uot.edu.ly/',
  'global-sudan-uofk': 'https://uofk.edu/',
  'global-south-sudan-uoj': 'https://uoj.edu.ss/',
  'global-ethiopia-aau': 'https://www.aau.edu.et/',
  'global-kenya-uon': 'https://www.uonbi.ac.ke/',
  'global-uganda-makerere': 'https://www.mak.ac.ug/',
  'global-tanzania-udsm': 'https://www.udsm.ac.tz/',
  'global-rwanda-ur-cmu-africa': 'https://www.ur.ac.rw/',
  'global-burundi-ub-burundi': 'https://www.ub.edu.bi/',
  'global-somalia-snu-somalia': 'https://snu.edu.so/',
  'global-djibouti-ud-djibouti': 'https://www.univ.edu.dj/',
  'global-eritrea-eit-eritrea': 'https://www.eit.edu.er/',
  'global-nigeria-ui-ibadan': 'https://www.ui.edu.ng/',
  'global-ghana-ug-legon': 'https://www.ug.edu.gh/',
  'global-senegal-ucad': 'https://www.ucad.sn/',
  'global-ivory-coast-ufhb': 'https://www.univ-fhb.edu.ci/',
  'global-cameroon-uy1': 'https://uy1.uninet.cm/',
  'global-mali-usttb': 'https://usttb.edu.ml/',
  'global-burkina-faso-ujkz': 'https://www.ujkz.bf/',
  'global-niger-uam-niger': 'https://www.uam.edu.ne/',
  'global-chad-undj': 'https://www.universite-ndjamena.td/',
  'global-mauritania-una-mauritania': 'https://www.una.mr/',
  'global-gambia-utg': 'https://www.utg.edu.gm/',
  'global-guinea-bissau-uac': 'https://www.uac.gw/',
  'global-guinea-uganc': 'https://uganc.edu.gn/',
  'global-sierra-leone-fbc-usl': 'https://usl.edu.sl/',
  'global-liberia-ul-liberia': 'https://ul.edu.lr/',
  'global-togo-ul-togo': 'https://www.univ-lome.tg/',
  'global-benin-uac-benin': 'https://uac.bj/',
  'global-cabo-verde-uni-cv': 'https://www.unicv.edu.cv/',
  'global-democratic-republic-of-the-congo-unikin': 'https://www.unikin.ac.cd/',
  'global-republic-of-the-congo-umng': 'https://umng.cg/',
  'global-gabon-uob-gabon': 'https://uob.ga/',
  'global-central-african-republic-ub-bangui': 'https://univ-bangui.org/',
  'global-equatorial-guinea-unge': 'https://unge.gq/',
  'global-s-o-tom-and-pr-ncipe-ustp': 'https://ustp.st/',
  'global-angola-uan': 'https://uan.ao/',
  'global-namibia-unam-namibia': 'https://www.unam.edu.na/',
  'global-botswana-ub-botswana': 'https://www.ub.bw/',
  'global-zimbabwe-uz': 'https://www.uz.ac.zw/',
  'global-zambia-unza': 'https://www.unza.zm/',
  'global-malawi-unima': 'https://www.unima.ac.mw/',
  'global-mozambique-uem': 'https://www.uem.mz/',
  'global-madagascar-unitana': 'https://www.univ-antananarivo.mg/',
  'global-mauritius-uom': 'https://www.uom.ac.mu/',
  'global-seychelles-unisey': 'https://www.unisey.ac.sc/',
  'global-comoros-udc': 'https://www.univ-comores.km/',
  'global-eswatini-uneswa': 'https://www.uneswa.ac.sz/',
  'global-lesotho-nul': 'https://www.nul.ls/',
  'global-antigua-and-barbuda-uwi-five-islands': 'https://fiveislands.uwi.edu/',
  'global-dominica-dsc': 'https://www.dsc.edu.dm/',
  'global-saint-kitts-and-nevis-cfbc': 'https://cfbc.edu.kn/',
  'global-saint-lucia-salcc': 'https://salcc.edu.lc/',
  'global-saint-vincent-and-the-grenadines-svgcc': 'https://www.svgcc.vc/',
  'global-vatican-city-gregoriana': 'https://www.unigre.it/en/',
};

const CURATED_SCHOLARSHIP_BY_ID: Record<string, string> = {
  mit: 'https://sfs.mit.edu/',
  oxford: 'https://www.ox.ac.uk/admissions/graduate/fees-and-funding',
  lums: 'https://financial-aid.lums.edu.pk/',
  tum: 'https://www.tum.de/en/studies/fees-and-financial-aid/scholarships',
  toronto: 'https://future.utoronto.ca/finances/scholarships/',
  melbourne: 'https://scholarships.unimelb.edu.au/',
  'global-united-states-stanford': 'https://financialaid.stanford.edu/',
  'global-united-states-harvard': 'https://college.harvard.edu/financial-aid',
  'global-canada-mcgill': 'https://www.mcgill.ca/studentaid/scholarships-aid',
  'global-canada-waterloo': 'https://uwaterloo.ca/student-awards-financial-aid/',
  'global-united-kingdom-cambridge': 'https://www.cambridgetrust.org/scholarships/',
  'global-switzerland-eth-zurich': 'https://ethz.ch/students/en/studies/financial/scholarships.html',
  'global-switzerland-epfl': 'https://www.epfl.ch/education/studies/en/financing-study/scholarships/',
  'global-netherlands-tu-delft': 'https://www.tudelft.nl/en/education/practical-matters/scholarships',
  'global-sweden-kth': 'https://www.kth.se/en/studies/master/scholarships',
  'global-finland-aalto': 'https://www.aalto.fi/en/admission-services/scholarships-and-tuition-fees',
  'global-singapore-nus': 'https://www.nus.edu.sg/oam/scholarships',
  'global-japan-utokyo': 'https://www.u-tokyo.ac.jp/en/prospective-students/scholarships.html',
  'global-south-korea-kaist': 'https://admission.kaist.ac.kr/intl-undergraduate/aid/scholarships',
  'global-south-korea-snu': 'https://en.snu.ac.kr/admission/overview/scholarships',
  'global-china-tsinghua': 'https://www.tsinghua.edu.cn/en/Admissions/Scholarships.htm',
  'global-australia-melbourne': 'https://scholarships.unimelb.edu.au/',
  'global-south-africa-uct': 'https://www.students.uct.ac.za/students/fees-funding/scholarships/undergraduate',
  'global-saudi-arabia-kfupm': 'https://admissions.kfupm.edu.sa/en/scholarships',
  'global-turkey-bo-azi-i': 'https://www.turkiyeburslari.gov.tr/',
  'global-hungary-elte': 'https://stipendiumhungaricum.hu/',
};

const NATIONAL_SCHOLARSHIP_PORTALS: Record<string, { name: string; url: string }> = {
  Germany: { name: 'DAAD Germany Scholarships', url: 'https://www.daad.de/en/studying-in-germany/scholarships/' },
  'United Kingdom': { name: 'UK Chevening & GREAT Scholarships', url: 'https://www.chevening.org/scholarships/' },
  'United States': { name: 'EducationUSA Financial Aid Guide', url: 'https://educationusa.state.gov/your-5-steps-us-study/finance-your-studies' },
  Canada: { name: 'EduCanada International Scholarships', url: 'https://www.educanada.ca/scholarships-bourses/index.aspx?lang=eng' },
  Australia: { name: 'Study Australia Scholarships', url: 'https://www.studyaustralia.gov.au/en/plan-your-studies/scholarships' },
  Japan: { name: 'MEXT & JASSO Study in Japan', url: 'https://www.studyinjapan.go.jp/en/planning/by-style/scholarships/' },
  'South Korea': { name: 'Study in Korea (GKS)', url: 'https://www.studyinkorea.go.kr/' },
  France: { name: 'Campus France Scholarship Finder', url: 'https://www.campusfrance.org/en/bursaries-foreign-students' },
  Sweden: { name: 'Swedish Institute Scholarships', url: 'https://si.se/en/apply/scholarships/' },
  Netherlands: { name: 'Study in NL Scholarships', url: 'https://www.studyinnl.org/finances' },
  Hungary: { name: 'Stipendium Hungaricum', url: 'https://stipendiumhungaricum.hu/' },
  Turkey: { name: 'Türkiye Scholarships', url: 'https://www.turkiyeburslari.gov.tr/' },
  China: { name: 'CSC China Government Scholarships', url: 'https://www.campuschina.org/' },
  India: { name: 'Study in India Scholarships', url: 'https://www.studyinindia.gov.in/' },
  Pakistan: { name: 'HEC Pakistan Scholarships', url: 'https://www.hec.gov.pk/english/scholarshipsgrants/Pages/default.aspx' },
  Switzerland: { name: 'Swiss Government Excellence Scholarships', url: 'https://www.sbfi.admin.ch/sbfi/en/home/education/scholarships-and-grants/swiss-government-excellence-scholarships.html' },
  Norway: { name: 'Study in Norway Funding', url: 'https://studyinnorway.no/' },
  Finland: { name: 'Study in Finland Scholarships', url: 'https://www.studyinfinland.fi/scholarships' },
  Ireland: { name: 'Education in Ireland Scholarships', url: 'https://www.educationinireland.com/en/How-do-I-apply-/Tuition-Costs-Scholarships/' },
  'New Zealand': { name: 'Manaaki New Zealand Scholarships', url: 'https://www.nzscholarships.govt.nz/' },
  Taiwan: { name: 'Study in Taiwan MOE Scholarships', url: 'https://www.studyintaiwan.org/scholarship' },
  Malaysia: { name: 'Study in Malaysia (MIS)', url: 'https://biasiswa.mohe.gov.my/INTER/' },
  Indonesia: { name: 'KNB Indonesia Scholarship', url: 'https://knb.kemdikbud.go.id/' },
  Brazil: { name: 'PEC-G / CAPES Brazil Grants', url: 'https://www.gov.br/capes/pt-br' },
};

export function sanitizeExternalUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function resolveOfficialWebsiteUrl(
  uni: Pick<UniversityProfile, 'id' | 'name' | 'websiteUrl'>
): string {
  const direct = sanitizeExternalUrl(uni.websiteUrl);
  if (direct) return direct;
  const curated = CURATED_WEBSITE_BY_ID[uni.id];
  if (curated) return curated;
  return `https://www.google.com/search?q=${encodeURIComponent(`${uni.name} official website`)}`;
}

export function resolveOfficialScholarshipPageUrl(
  uni: Pick<UniversityProfile, 'id' | 'name' | 'country' | 'websiteUrl' | 'scholarshipPageUrl'>
): { url: string; label: string } {
  const direct = sanitizeExternalUrl(uni.scholarshipPageUrl);
  if (direct) {
    return { url: direct, label: 'Official Scholarship Page' };
  }

  const curated = CURATED_SCHOLARSHIP_BY_ID[uni.id];
  if (curated) {
    return { url: curated, label: 'Official Scholarship Page' };
  }

  const website = resolveOfficialWebsiteUrl(uni);
  try {
    const parsed = new URL(website);
    if (!parsed.hostname.includes('google.com')) {
      const host = parsed.hostname.replace(/^www\./, '');
      return {
        url: `https://www.google.com/search?q=${encodeURIComponent(
          `site:${host} scholarships financial aid international`
        )}`,
        label: 'University Scholarships Page',
      };
    }
  } catch {
    // fallback below
  }

  return {
    url: `https://www.google.com/search?q=${encodeURIComponent(
      `${uni.name} official scholarships international financial aid`
    )}`,
    label: 'Official Scholarships Search',
  };
}

export function resolveNationalScholarshipPortal(
  country: string
): { name: string; url: string } | null {
  return NATIONAL_SCHOLARSHIP_PORTALS[country] ?? null;
}

export function resolveSingleScholarshipUrl(
  uni: Pick<UniversityProfile, 'id' | 'name' | 'country' | 'websiteUrl' | 'scholarshipPageUrl'>,
  scholarshipName: string,
  explicitUrl?: string
): string {
  const direct = sanitizeExternalUrl(explicitUrl);
  if (direct) return direct;

  const website = resolveOfficialWebsiteUrl(uni);
  try {
    const parsed = new URL(website);
    if (!parsed.hostname.includes('google.com')) {
      const host = parsed.hostname.replace(/^www\./, '');
      return `https://www.google.com/search?q=${encodeURIComponent(
        `site:${host} "${scholarshipName}"`
      )}`;
    }
  } catch {
    // fallback below
  }

  return `https://www.google.com/search?q=${encodeURIComponent(
    `${uni.name} ${scholarshipName} official application`
  )}`;
}
