import type { Offering } from "../api/client";
import { semesterIndex, type Plan } from "../planner/domain";

type Assignment = Offering["assignments"][number];
type Mapping = {
  programmeId: string;
  variantId: string;
  sourceProgramme: string;
  sourceVersions: readonly string[];
  earliestStart?: string;
};

// Exact identities reviewed against published catalogue snapshot
// 173b2163-8e84-43c6-9891-0dbd649a8108 (2026-09-23), plus direct
// checks of listed source assignments. Each entry pins its source version.
// This map supports browsing only; it is not a recognition or eligibility rule.
export const sourceAssignmentMap: readonly Mapping[] = [
  {
    programmeId: "bachelor-digitinf-informatics",
    variantId: "major-120",
    sourceProgramme: "Computer Science 120",
    sourceVersions: ["2022_1/V_01"],
    earliestStart: "AS-2021",
  },
  {
    programmeId: "bachelor-sci-mathematics",
    variantId: "major-120",
    sourceProgramme: "Mathematics 120",
    sourceVersions: ["2026_1/V_01"],
    earliestStart: "AS-2026",
  },
  {
    programmeId: "bachelor-sci-mathematics",
    variantId: "minor-60",
    sourceProgramme: "Mathematics 60 (MATH 60)",
    sourceVersions: ["2026_1/V_01"],
    earliestStart: "AS-2026",
  },
  {
    programmeId: "bachelor-digitinf-businessinformatics",
    variantId: "major-180",
    sourceProgramme: "Ba - Business Informatics - 180 ECTS",
    sourceVersions: ["2020-SA_V03"],
  },
  {
    programmeId: "bachelor-eco-economics",
    variantId: "major-180",
    sourceProgramme: "Ba - Economics - 180 ECTS",
    sourceVersions: ["2018-SA_V04"],
  },
  {
    programmeId: "bachelor-pedpsy-psychology",
    variantId: "major-180",
    sourceProgramme: "Psychology 180",
    sourceVersions: ["SA19_BA_fr_de_bil_v02"],
  },
  {
    programmeId: "bachelor-ius-law",
    variantId: "major-180",
    sourceProgramme: "Law 180",
    sourceVersions: ["20221107"],
  },
  {
    programmeId: "bachelor-ius-lawparttime",
    variantId: "major-180",
    sourceProgramme: "Part-time Law Studies 180",
    sourceVersions: ["20221107"],
  },
  {
    programmeId: "bachelor-sci-biochemistry",
    variantId: "major-120",
    sourceProgramme: "Biochemistry 120",
    sourceVersions: ["2023_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-biology",
    variantId: "major-120",
    sourceProgramme: "Biology 120",
    sourceVersions: ["2025_1/V_01"],
    earliestStart: "AS-2025",
  },
  {
    programmeId: "bachelor-sci-chemistry",
    variantId: "major-150",
    sourceProgramme: "Chemistry 150",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-chemistry",
    variantId: "major-120-teaching",
    sourceProgramme: "Chemistry, option Teaching 150",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-chemistry",
    variantId: "minor-60",
    sourceProgramme: "Chemistry 60",
    sourceVersions: ["2025_1/V_01"],
    earliestStart: "AS-2022",
  },
  {
    programmeId: "bachelor-lang-german",
    variantId: "minor-60",
    sourceProgramme: "German 60",
    sourceVersions: ["SA23_BA_de_v01"],
  },
  {
    programmeId: "bachelor-hist-history",
    variantId: "major-120",
    sourceProgramme: "History 120",
    sourceVersions: ["SA16_BA_bi_v01", "SA16_BA_bi_v02"],
  },
  {
    programmeId: "bachelor-hist-contemporaryhistory",
    variantId: "major-120",
    sourceProgramme: "Contemporary History 120",
    sourceVersions: ["SA26_BA_fr_de_bi_v01"],
  },
  {
    programmeId: "master-digitinf-businessinformatics",
    variantId: "major-90",
    sourceProgramme: "Ma - Business Informatics - 90 ECTS",
    sourceVersions: ["2020-SA_V01"],
  },
  {
    programmeId: "master-digitinf-informatics",
    variantId: "major-90",
    sourceProgramme: "MSc in Computer science (BeNeFri)",
    sourceVersions: ["2023_1/V_01"],
  },
  {
    programmeId: "master-eco-economics",
    variantId: "major-90",
    sourceProgramme: "Ma - Economics - 90 ECTS",
    sourceVersions: ["2021-SA_V05 - Dès le SA-2025"],
    earliestStart: "AS-2025",
  },
  // Coverage pass 2026-12-09: every (programme, version) pair below was taken verbatim
  // from published catalogue snapshot (AS-2026 + SS-2027) and cross-checked with a
  // decision-model second opinion. Browsing aid only; never an eligibility rule.
  {
    programmeId: "bachelor-artmus-arthistory",
    variantId: "major-120",
    sourceProgramme: "Art History 120",
    sourceVersions: [
      "SA14_BA_120_bi_v02",
      "SA14_BA_120_bi_v03",
      "SA23_BA_120_bi_v01",
    ],
  },
  {
    programmeId: "bachelor-artmus-arthistory",
    variantId: "minor-30",
    sourceProgramme: "Art History 30",
    sourceVersions: ["SA14_BA_30_bi_v01", "SA24_BA_30_bi_v01"],
  },
  {
    programmeId: "bachelor-artmus-arthistory",
    variantId: "minor-60",
    sourceProgramme: "Art History 60",
    sourceVersions: ["SA14_BA_60_bi_v01", "SA23_BA_60_bi_v01"],
  },
  {
    programmeId: "bachelor-artmus-musicology",
    variantId: "major-120",
    sourceProgramme: "Musicology and History of Opera 120",
    sourceVersions: ["SA20_BA_bi_v01", "SA25_BA_bi_v01"],
  },
  {
    programmeId: "bachelor-artmus-musicology",
    variantId: "minor-30",
    sourceProgramme: "Musicology and History of Opera 30",
    sourceVersions: ["SA20_BA_bi_v01", "SA25_BA_bi_v01"],
  },
  {
    programmeId: "bachelor-artmus-musicology",
    variantId: "minor-60",
    sourceProgramme: "Musicology and History of Opera 60",
    sourceVersions: ["SA20_BA_bi_v01", "SA25_BA_bi_v01"],
  },
  {
    programmeId: "bachelor-com-businesscommunication",
    variantId: "minor-60",
    sourceProgramme: "MiBa - Business Communication : Economics - 60 ECTS",
    sourceVersions: ["2022-SA_V01"],
  },
  {
    programmeId: "bachelor-com-businesscommunication",
    variantId: "minor-60",
    sourceProgramme: "MiBa - Business Communication : Management - 60 ECTS",
    sourceVersions: ["2022-SA_V01"],
  },
  {
    programmeId: "bachelor-com-businesscommunication",
    variantId: "minor-60",
    sourceProgramme:
      "NfBa - Business Communication : Business Informatics - 60 ECTS",
    sourceVersions: ["2022-SA_V01"],
  },
  {
    programmeId: "bachelor-com-mediacommunicationfrench",
    variantId: "major-90",
    sourceProgramme: "Ba - Communication Studies - 90 ECTS",
    sourceVersions: ["2023-SA_V03"],
  },
  {
    programmeId: "bachelor-com-mediacommunicationfrench",
    variantId: "minor-30",
    sourceProgramme: "MiBa - Communication et médias - 30 ECTS",
    sourceVersions: ["2022-SA_V01"],
  },
  {
    programmeId: "bachelor-com-mediacommunicationgerman",
    variantId: "major-120",
    sourceProgramme: "Ba - Communication and Media Research - 120 ECTS",
    sourceVersions: ["2026-SA_V01"],
  },
  {
    programmeId: "bachelor-com-mediacommunicationgerman",
    variantId: "minor-30",
    sourceProgramme: "MiBa - Communication and Media Research - 30 ECTS",
    sourceVersions: ["2015-SA_V01"],
  },
  {
    programmeId: "bachelor-com-mediacommunicationgerman",
    variantId: "minor-30",
    sourceProgramme: "MiBa -Mass Media and Communication Research - 30 ECTS",
    sourceVersions: ["2021-SA_V02"],
  },
  {
    programmeId: "bachelor-com-mediacommunicationgerman",
    variantId: "minor-60",
    sourceProgramme: "BcBa - Media and communication studies - 60 ECTS",
    sourceVersions: ["2021-SA_V03"],
  },
  {
    programmeId: "bachelor-digitinf-businessinformatics",
    variantId: "minor-30",
    sourceProgramme: "BcBa - Business Informatics - 30 ECTS",
    sourceVersions: ["2021-SA_V03 - Toutes options"],
  },
  {
    programmeId: "bachelor-digitinf-businessinformatics",
    variantId: "minor-60",
    sourceProgramme: "MiBa - Computer Management - 60 ECTS",
    sourceVersions: ["2021-SA_V03 - Toutes options"],
  },
  {
    programmeId: "bachelor-digitinf-informatics",
    variantId: "minor-30",
    sourceProgramme: "Computer Science 30",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "bachelor-digitinf-informatics",
    variantId: "minor-60",
    sourceProgramme: "Computer Science 60",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "bachelor-eco-ecoius",
    variantId: "major-120",
    sourceProgramme: "Ba - Management and Economics - 120 ECTS",
    sourceVersions: ["2018-SA_V03"],
  },
  {
    programmeId: "bachelor-eco-economics",
    variantId: "minor-30",
    sourceProgramme: "MiBa - Economics - 30 ECTS",
    sourceVersions: ["2009-SA_V01"],
  },
  {
    programmeId: "bachelor-eco-economics",
    variantId: "minor-60",
    sourceProgramme: "MiBa - Economie politique - 60 ECTS",
    sourceVersions: ["2009-SA_V01"],
  },
  {
    programmeId: "bachelor-eco-management",
    variantId: "major-180",
    sourceProgramme: "Ba - Management - 180 ECTS",
    sourceVersions: ["2019-SA_V03"],
  },
  {
    programmeId: "bachelor-eco-management",
    variantId: "minor-30",
    sourceProgramme: "MiBa - Business Administration - 30 ECTS",
    sourceVersions: ["2025-SA_V02 - Toutes options"],
  },
  {
    programmeId: "bachelor-eco-management",
    variantId: "minor-60",
    sourceProgramme: "MiBa - Business Administration - 60 ECTS",
    sourceVersions: ["2015-SA_V02 - Toutes Options"],
  },
  {
    programmeId: "bachelor-hist-contemporaryhistory",
    variantId: "minor-30",
    sourceProgramme: "Contemporary History 30",
    sourceVersions: ["SA16_BA_bi_v01", "SA16_BA_de_v01", "SA16_BA_fr_v01"],
  },
  {
    programmeId: "bachelor-hist-contemporaryhistory",
    variantId: "minor-60",
    sourceProgramme: "Contemporary History 60",
    sourceVersions: [
      "SA16_BA_bi_v01",
      "SA16_BA_de_v01",
      "SA16_BA_fr_v01",
      "SA26_BA_fr_de_bi_v01",
    ],
  },
  {
    programmeId: "bachelor-hist-history",
    variantId: "minor-30",
    sourceProgramme: "History 30",
    sourceVersions: ["SA16_BA_bi_v01"],
  },
  {
    programmeId: "bachelor-hist-history",
    variantId: "minor-60",
    sourceProgramme: "History 60",
    sourceVersions: ["SA16_BA_bi_v01"],
  },
  {
    programmeId: "bachelor-hist-modernhistory",
    variantId: "major-120",
    sourceProgramme: "History of Modern Times 120",
    sourceVersions: [
      "SA16_BA_bi_v01",
      "SA16_BA_bi_v02",
      "SA16_BA_de_v02",
      "SA16_BA_fr_v02",
    ],
  },
  {
    programmeId: "bachelor-ius-law",
    variantId: "minor-30",
    sourceProgramme: "Law 30",
    sourceVersions: ["20160125"],
  },
  {
    programmeId: "bachelor-ius-law",
    variantId: "minor-60",
    sourceProgramme: "Law 60",
    sourceVersions: ["20160125"],
  },
  {
    programmeId: "bachelor-lang-bilingualism",
    variantId: "major-180",
    sourceProgramme:
      "French and German: Bilingualism and Cultural Exchange 180",
    sourceVersions: ["SA17_BA_de_fr_V01", "SA23_BA180_de_fr_V01"],
  },
  {
    programmeId: "bachelor-lang-classics",
    variantId: "major-120",
    sourceProgramme: "Classical Philology 120",
    sourceVersions: ["SA17_BA_fr_dt_bil_V01", "SA26_BA_fr_dt_bil_V01"],
  },
  {
    programmeId: "bachelor-lang-english",
    variantId: "major-120",
    sourceProgramme: "English Language and Literature 120",
    sourceVersions: ["SA15_BA_ang_V02"],
  },
  {
    programmeId: "bachelor-lang-english",
    variantId: "minor-60",
    sourceProgramme: "English Language and Literature 60",
    sourceVersions: ["SA15_BA_ang_V01"],
  },
  {
    programmeId: "bachelor-lang-french",
    variantId: "major-120",
    sourceProgramme: "French 120",
    sourceVersions: ["SA16_BA_fr_V04"],
  },
  {
    programmeId: "bachelor-lang-french",
    variantId: "minor-60",
    sourceProgramme: "French 60",
    sourceVersions: ["SA16_BA_fr_V01"],
  },
  {
    programmeId: "bachelor-lang-german",
    variantId: "major-120",
    sourceProgramme: "German 120",
    sourceVersions: ["SA16_BA_dt_V02", "SA23_BA_de_v01"],
  },
  {
    programmeId: "bachelor-lang-germanliterature",
    variantId: "minor-60",
    sourceProgramme: "German Literary Studies 60",
    sourceVersions: ["SA17_BA_de_V01", "SA23_BA_de_v01"],
  },
  {
    programmeId: "bachelor-lang-greekstudies",
    variantId: "minor-30",
    sourceProgramme: "Greek Studies 30",
    sourceVersions: ["SA17_BA_fr_dt_V02", "SA26_BA_fr_dt_v01"],
  },
  {
    programmeId: "bachelor-lang-greekstudies",
    variantId: "minor-60",
    sourceProgramme: "Greek Studies 60",
    sourceVersions: ["SA17_BA_fr_dt_bil_V01", "SA26_BA_fr_dt_bil_V01"],
  },
  {
    programmeId: "bachelor-lang-italian",
    variantId: "major-120",
    sourceProgramme: "Italian 120",
    sourceVersions: ["SA22_BA_120_ital_v01"],
  },
  {
    programmeId: "bachelor-lang-italian",
    variantId: "minor-30",
    sourceProgramme: "Italian 30",
    sourceVersions: ["SA22_BA_30_ital_v01"],
  },
  {
    programmeId: "bachelor-lang-italian",
    variantId: "minor-60",
    sourceProgramme: "Italian 60",
    sourceVersions: ["SA22_BA_60_ital_v01"],
  },
  {
    programmeId: "bachelor-lang-latinstudies",
    variantId: "minor-30",
    sourceProgramme: "Latin Studies 30",
    sourceVersions: ["SA17_BA_fr_dt_V02", "SA26_BA_fr_dt_v01"],
  },
  {
    programmeId: "bachelor-lang-latinstudies",
    variantId: "minor-60",
    sourceProgramme: "Latin Studies 60",
    sourceVersions: ["SA17_BA_fr_de_bil_V01", "SA26_BA_fr_de_bil_V01"],
  },
  {
    programmeId: "bachelor-lang-rhaetoromance",
    variantId: "minor-30",
    sourceProgramme: "Rhaeto-Romance 30",
    sourceVersions: ["SA15_BA_rhéto_V01"],
  },
  {
    programmeId: "bachelor-lang-rhaetoromance",
    variantId: "minor-60",
    sourceProgramme: "Rhaeto-Romance 60",
    sourceVersions: ["SA15_BA_rhéto_V01"],
  },
  {
    programmeId: "bachelor-lang-slavicstudies",
    variantId: "major-120",
    sourceProgramme: "Slavic Studies 120",
    sourceVersions: [
      "SA15_BA_slav_V01",
      "SA15_BA_slav_V02",
      "SA24_BA_slav_v01",
    ],
  },
  {
    programmeId: "bachelor-lang-slavicstudies",
    variantId: "minor-60",
    sourceProgramme: "Slavic Studies 60",
    sourceVersions: ["SA15_BA_slav_V01", "SA24_BA_slav_v01"],
  },
  {
    programmeId: "bachelor-lang-spanish",
    variantId: "major-120",
    sourceProgramme: "Spanish 120",
    sourceVersions: ["SA16_BA_esp_V02", "SA23_BA_esp_V01"],
  },
  {
    programmeId: "bachelor-lang-spanish",
    variantId: "minor-30",
    sourceProgramme: "Spanish 30",
    sourceVersions: ["SA23_BA_esp_V01"],
  },
  {
    programmeId: "bachelor-lang-spanish",
    variantId: "minor-60",
    sourceProgramme: "Spanish 60",
    sourceVersions: ["SA23_BA_esp_V01"],
  },
  {
    programmeId: "bachelor-medspo-biomedicalsciences",
    variantId: "major-120",
    sourceProgramme: "Biomedical Sciences 120",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "bachelor-medspo-humanmedicine",
    variantId: "major-180",
    sourceProgramme: "BMed, Bachelor in Human Medicine",
    sourceVersions: ["2025_1/V_01"],
  },
  {
    programmeId: "bachelor-medspo-sportsciences",
    variantId: "major-120-teaching",
    sourceProgramme:
      "BSc in Sport Sciences and Motor Control, option Teaching 120",
    sourceVersions: ["2023_1/V_01"],
  },
  {
    programmeId: "bachelor-medspo-sportsciences",
    variantId: "major-180",
    sourceProgramme:
      "BSc in Sport Sciences and Motor Control, option Health - Performance - Research 180",
    sourceVersions: ["2023_1/V_01"],
  },
  {
    programmeId: "bachelor-medspo-sportsciences",
    variantId: "minor-30",
    sourceProgramme: "Sport Sciences and Motor Control 30",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "bachelor-medspo-sportsciences",
    variantId: "minor-60",
    sourceProgramme:
      "Sport Sciences and Motor Control for Biomedical Sciences 60",
    sourceVersions: ["2025_1/V_01"],
  },
  {
    programmeId: "bachelor-multi-frenchforeignlanguage",
    variantId: "minor-60",
    sourceProgramme: "French as a Foreign Language 60",
    sourceVersions: ["SA21_BA_fr_v01", "SA26_BA_fr_v01"],
  },
  {
    programmeId: "bachelor-multi-germanforeignlanguage",
    variantId: "minor-60",
    sourceProgramme: "German as a Foreign Language 60",
    sourceVersions: ["SA14_BA_de_V01"],
  },
  {
    programmeId: "bachelor-pedpsy-educationalsciences",
    variantId: "major-120",
    sourceProgramme: "Educational Sciences 120",
    sourceVersions: [
      "SA14_BA_fr_v02_transition",
      "SA25_BA_bil_v01_transition",
      "SA25_BA_de_v01_transition",
      "SA25_BA_major_bil_v01",
      "SA25_BA_major_de_v01",
      "SA25_BA_major_fr_v01",
    ],
  },
  {
    programmeId: "bachelor-pedpsy-educationalsciences",
    variantId: "minor-60",
    sourceProgramme: "Education Sciences 60",
    sourceVersions: ["SA25_BA_Minor_bil_V01"],
  },
  {
    programmeId: "bachelor-pedpsy-educationalsciences",
    variantId: "minor-60",
    sourceProgramme: "Educational Sciences 60",
    sourceVersions: [
      "SA14_BA_fr_v01_transition",
      "SA20_BA_de_v01_transition",
      "SA25_BA_minor_de_v01",
      "SA25_BA_minor_fr_v01",
    ],
  },
  {
    programmeId: "bachelor-pedpsy-educationpsychology",
    variantId: "major-120",
    sourceProgramme: "Education / Psychology 120",
    sourceVersions: [
      "SA14_BA_fr_v02_transition",
      "SA20_BA_bil_v01_transition",
      "SA20_BA_de_v01_transition",
      "SA25_BA_fr_v01_transition",
      "SA25_BA_major_bil_v01",
      "SA25_BA_major_de_v01",
      "SA25_BA_major_fr_v01",
    ],
  },
  {
    programmeId: "bachelor-pedpsy-educationpsychology",
    variantId: "minor-60",
    sourceProgramme: "Education / Psychology 60",
    sourceVersions: [
      "SA20_BA_de_v01_transition",
      "SA25_BA_fr_v01_transition",
      "SA25_BA_minor_bil_v01",
      "SA25_BA_minor_de_v01",
      "SA25_BA_minor_fr_v01",
    ],
  },
  {
    programmeId: "bachelor-pedpsy-psychology",
    variantId: "minor-30",
    sourceProgramme: "Psychology 30",
    sourceVersions: ["SA19_BA_fr_de_bil_v01"],
  },
  {
    programmeId: "bachelor-pedpsy-psychology",
    variantId: "minor-60",
    sourceProgramme: "Psychology 60",
    sourceVersions: ["SA19_BA_fr_de_bil_v01"],
  },
  {
    programmeId: "bachelor-pedpsy-specialeducation",
    variantId: "major-180",
    sourceProgramme: "Special Education 180",
    sourceVersions: [
      "SA25_BA_de_v01_transition",
      "SA25_BA_mono_de_v01",
      "SA26_BA_fr_v01_transition",
      "SA26_BA_mono_fr_v01",
    ],
  },
  {
    programmeId: "bachelor-pedpsy-specialeduminor",
    variantId: "minor-60",
    sourceProgramme: "Special Education 60",
    sourceVersions: [
      "SA23_BA_de_v01_transition",
      "SA23_BA_fr_v01_transition",
      "SA25_BA_minor_de_v01",
      "SA25_BA_minor_fr_v01",
    ],
  },
  {
    programmeId: "bachelor-pedpsy-speechtherapy",
    variantId: "major-180",
    sourceProgramme: "Speech and Language Therapy 180",
    sourceVersions: ["SA23_BA_de_v01_transition", "SA25_BA_mono_de_v01"],
  },
  {
    programmeId: "bachelor-phi-philosophy",
    variantId: "major-120",
    sourceProgramme: "Philosophy 120",
    sourceVersions: [
      "SA17_BA_bi_v01",
      "SA17_BA_bi_v02",
      "SA20_BA_bi_v01",
      "SH05_BA_bi_v01",
    ],
  },
  {
    programmeId: "bachelor-phi-philosophy",
    variantId: "minor-30",
    sourceProgramme: "Philosophy 30",
    sourceVersions: ["SA17_BA_bi_v01"],
  },
  {
    programmeId: "bachelor-phi-philosophy",
    variantId: "minor-60",
    sourceProgramme: "Philosophy 60",
    sourceVersions: ["SA17_BA_bi_v01", "SA20_BA_bi_v01"],
  },
  {
    programmeId: "bachelor-sci-biochemistry",
    variantId: "minor-30",
    sourceProgramme: "Biochemistry 30",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-biochemistry",
    variantId: "minor-60",
    sourceProgramme: "Biochemistry 60",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-biology",
    variantId: "minor-30",
    sourceProgramme: "Biology - from genes to ecosystems 30",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-biology",
    variantId: "minor-30",
    sourceProgramme: "Biology A (for non biologists) 30",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-biology",
    variantId: "minor-60",
    sourceProgramme: "Biology B (for biologists and non biologists) 60",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-chemistry",
    variantId: "minor-30",
    sourceProgramme: "Chemistry 30",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-earthsciences",
    variantId: "major-150",
    sourceProgramme: "Earth Sciences 150",
    sourceVersions: ["2023_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-earthsciences",
    variantId: "minor-30",
    sourceProgramme: "Earth Sciences 30",
    sourceVersions: ["2023_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-earthsciences",
    variantId: "minor-60",
    sourceProgramme: "Earth Sciences 60",
    sourceVersions: ["2023_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-environmentalsciences",
    variantId: "minor-30",
    sourceProgramme: "Environmental Sciences and Humanities [BA] 30 ECTS",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-environmentalsciences",
    variantId: "minor-60",
    sourceProgramme:
      "Environmental Sciences and Humanities, Option Environmental Law 60 ECTS",
    sourceVersions: ["2023_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-environmentalsciences",
    variantId: "minor-60",
    sourceProgramme:
      "Environmental Sciences and Humanities, Option Environmental Management 60 ECTS",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-geography",
    variantId: "major-120",
    sourceProgramme: "Geography 120",
    sourceVersions: ["2023_1/V_02"],
  },
  {
    programmeId: "bachelor-sci-geography",
    variantId: "minor-30",
    sourceProgramme: "Geography 30",
    sourceVersions: ["2023_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-mathematics",
    variantId: "minor-30",
    sourceProgramme: "Mathematics 30 (MATH 30A, B and C)",
    sourceVersions: ["2026_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-physics",
    variantId: "major-150",
    sourceProgramme: "Physics 150",
    sourceVersions: ["2023_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-physics",
    variantId: "minor-30",
    sourceProgramme: "Physics 30 (PHYS1-30 and PHYS2-30)",
    sourceVersions: ["2023_1/V_01"],
  },
  {
    programmeId: "bachelor-sci-physics",
    variantId: "minor-60",
    sourceProgramme: "Physics 60 (PHYS3-60 and PHYS4-60)",
    sourceVersions: ["2023_1/V_02"],
  },
  {
    programmeId: "bachelor-soc-easterneuropeanstudies",
    variantId: "major-120",
    sourceProgramme: "Eastern European Studies 120",
    sourceVersions: ["SA13_BA_bi_v01", "SA13_BA_bi_v02", "SA22_BA_bi_v01"],
  },
  {
    programmeId: "bachelor-soc-easterneuropeanstudies",
    variantId: "minor-60",
    sourceProgramme: "Eastern European Studies 60",
    sourceVersions: ["SA13_BA_bi_v01", "SA22_BA_bi_v01"],
  },
  {
    programmeId: "bachelor-soc-politicalscience",
    variantId: "major-120",
    sourceProgramme: "Political Science 120",
    sourceVersions: ["SA26_BA_de_v01"],
  },
  {
    programmeId: "bachelor-soc-politicalscience",
    variantId: "minor-60",
    sourceProgramme: "Political Science 60",
    sourceVersions: ["SA26_BA_de_v01"],
  },
  {
    programmeId: "bachelor-soc-politicalscience",
    variantId: "minor-60",
    sourceProgramme: "Politics and Society 60",
    sourceVersions: ["SA21_BA_de_v01"],
  },
  {
    programmeId: "bachelor-soc-religiousstudies",
    variantId: "major-120",
    sourceProgramme: "Religious Studies 120",
    sourceVersions: ["SA17_BA_bi_v02"],
  },
  {
    programmeId: "bachelor-soc-religiousstudies",
    variantId: "minor-30",
    sourceProgramme: "Religious Studies 30",
    sourceVersions: ["SA17_BA_bi_v01"],
  },
  {
    programmeId: "bachelor-soc-religiousstudies",
    variantId: "minor-60",
    sourceProgramme: "Religious Studies 60",
    sourceVersions: ["SA17_BA_bi_v01"],
  },
  {
    programmeId: "bachelor-soc-socialanthropology",
    variantId: "major-120",
    sourceProgramme: "Social Anthropology 120",
    sourceVersions: ["SA17_BA_bi_v02", "SA24_BA_fr_de_bi_v01"],
  },
  {
    programmeId: "bachelor-soc-socialanthropology",
    variantId: "minor-30",
    sourceProgramme: "Social Anthropology 30",
    sourceVersions: ["SA17_BA_bi_v01", "SA24_BA_fr_de_bi_v01"],
  },
  {
    programmeId: "bachelor-soc-socialanthropology",
    variantId: "minor-60",
    sourceProgramme: "Social Anthropology 60",
    sourceVersions: ["SA17_BA-bi_v01", "SA24_BA_fr_de_bi_v01"],
  },
  {
    programmeId: "bachelor-soc-socialworkfrench",
    variantId: "major-120",
    sourceProgramme: "Social Work and Social Policy 120",
    sourceVersions: [
      "SA17_BA_bil_fr_v02",
      "SA17_BA_fr_v01",
      "SA26_BA_bil_fr_v01",
      "SA26_BA_fr_v01",
    ],
  },
  {
    programmeId: "bachelor-soc-socialworkfrench",
    variantId: "minor-30",
    sourceProgramme: "Social Work and Social Policy 30",
    sourceVersions: ["SA17_BA_fr_v01", "SA26_BA_fr_v01"],
  },
  {
    programmeId: "bachelor-soc-socialworkfrench",
    variantId: "minor-60",
    sourceProgramme: "Social Work and Social Policy 60",
    sourceVersions: ["SA17_BA_fr_v01", "SA26_BA_fr_v01"],
  },
  {
    programmeId: "bachelor-soc-socialworkgerman",
    variantId: "major-120",
    sourceProgramme: "Social Work and Social Policy 120",
    sourceVersions: ["SA21_BA_bil_de_v01", "SA21_BA_de_v01"],
  },
  {
    programmeId: "bachelor-soc-socialworkgerman",
    variantId: "minor-60",
    sourceProgramme: "Social Work and Social Policy 60",
    sourceVersions: ["SA21_BA_de_v01"],
  },
  {
    programmeId: "bachelor-soc-sociologyfrench",
    variantId: "major-120",
    sourceProgramme: "Sociology 120",
    sourceVersions: ["SA17_BA_bil_fr_v02", "SA17_BA_fr_v02"],
  },
  {
    programmeId: "bachelor-soc-sociologyfrench",
    variantId: "minor-30",
    sourceProgramme: "Sociology 30",
    sourceVersions: ["SA17_BA_fr_v01"],
  },
  {
    programmeId: "bachelor-soc-sociologyfrench",
    variantId: "minor-60",
    sourceProgramme: "Sociology 60",
    sourceVersions: ["SA17_BA_fr_v01"],
  },
  {
    programmeId: "bachelor-soc-sociologygerman",
    variantId: "major-120",
    sourceProgramme: "Sociology 120",
    sourceVersions: ["SA21_BA_bil_de_v01", "SA21_BA_de_v01"],
  },
  {
    programmeId: "bachelor-soc-sociologygerman",
    variantId: "minor-60",
    sourceProgramme: "Sociology 60",
    sourceVersions: ["SA21_BA_de_v01"],
  },
  {
    programmeId: "bachelor-teach-teacheredu1",
    variantId: "training-30",
    sourceProgramme: "Education and didactics (TDLS) 30",
    sourceVersions: [
      "SA09_BA_DAESI_bil_v01_transition",
      "SA09_BA_DEDS_fr_v01_transition",
      "SA23_BA_LDSI_bil_v01_transition",
      "SA23_BA_LDSI_de_v01_transition",
      "SA25_BA_DEDS_bil_v01",
      "SA25_BA_DEDS_fr_v01",
      "SA25_BA_LDS_bil_v01",
      "SA25_BA_LDS_de_v01",
    ],
  },
  {
    programmeId: "bachelor-theo-interreligiousstudies",
    variantId: "major-120",
    sourceProgramme: "Etudes interreligieuses 120 [BA]",
    sourceVersions: ["2019/SA_v02"],
  },
  {
    programmeId: "bachelor-theo-interreligiousstudies",
    variantId: "minor-30",
    sourceProgramme:
      "Interreligiöse Studien (Nebenprogramm BA für Nicht-TheologInnen) 30 ECTS",
    sourceVersions: ["2019/SA_v02 für Nicht-Theologinnen"],
  },
  {
    programmeId: "bachelor-theo-interreligiousstudies",
    variantId: "minor-30",
    sourceProgramme:
      "Interreligiöse Studien (Nebenprogramm BA für TheologInnen) 30 ECTS",
    sourceVersions: ["2019/SA_v02 für Theologinnen"],
  },
  {
    programmeId: "bachelor-theo-interreligiousstudies",
    variantId: "minor-60",
    sourceProgramme:
      "Etudes interreligieuses (Programme secondaire BA pour non-théologien-ne-s) 60 ECTS",
    sourceVersions: ["2019/SA_v02"],
  },
  {
    programmeId: "bachelor-theo-interreligiousstudies",
    variantId: "minor-60",
    sourceProgramme:
      "Etudes interreligieuses (Programme secondaire BA pour théologien-ne-s) 60 ECTS",
    sourceVersions: ["2019/SA_v02 für Theologinnen"],
  },
  {
    programmeId: "bachelor-theo-theologicalstudies",
    variantId: "major-120",
    sourceProgramme: "Theology 120 ECTS [BA]",
    sourceVersions: ["2016/SA_v01", "2026/SA_v01", "2026/SA_v1_Online"],
  },
  {
    programmeId: "bachelor-theo-theology",
    variantId: "major-180",
    sourceProgramme: "Theology 180 ECTS [BA]",
    sourceVersions: ["2023/SP_v01", "2026/SP_v01"],
  },
  {
    programmeId: "bachelor-theo-theology",
    variantId: "major-180",
    sourceProgramme: "Theology online 180 ECTS [BA]",
    sourceVersions: ["2026/SA_v1_Online"],
  },
  {
    programmeId: "bachelor-theo-theology",
    variantId: "minor-60",
    sourceProgramme: "Théologie (Nebenprogramm - Bachelor) 60 ECTS",
    sourceVersions: ["2016/SA_v01", "2026/SA_v01", "2026/SA_v1_Online"],
  },
  {
    programmeId: "bachelor-theo-theology",
    variantId: "minor-60",
    sourceProgramme: "Théologie (programme secondaire Bachelor ANEC) 60 ECTS",
    sourceVersions: ["2020/SP_01 ANEC"],
  },
  {
    programmeId: "master-artmus-archaeology",
    variantId: "major-90",
    sourceProgramme: "Archeology 90 [MA]",
    sourceVersions: ["SA21_MA_PA_V01"],
  },
  {
    programmeId: "master-artmus-arthistory",
    variantId: "major-90",
    sourceProgramme: "Art History 90 [MA]",
    sourceVersions: ["SA14_MA_PA_bi_v01"],
  },
  {
    programmeId: "master-artmus-arthistory",
    variantId: "minor-30",
    sourceProgramme: "Art History 30 [MA]",
    sourceVersions: ["SA14_MA_P2_bi_v01"],
  },
  {
    programmeId: "master-artmus-arthistory",
    variantId: "specialisation-30",
    sourceProgramme: "Art History 30 [MA]",
    sourceVersions: ["SA14_MA_P2_bi_v01"],
  },
  {
    programmeId: "master-artmus-musicology",
    variantId: "major-90",
    sourceProgramme: "Musicology and History of Opera 90 [MA]",
    sourceVersions: ["SA20_MA_PA_bi_v01", "SA25_MA_PA_bi_v01"],
  },
  {
    programmeId: "master-artmus-musicology",
    variantId: "minor-30",
    sourceProgramme: "Musicology and History of Opera 30 [MA]",
    sourceVersions: ["SA20_MA_P2_bi_v01", "SA25_MA_PS_bi_v01"],
  },
  {
    programmeId: "master-com-businesscommunication",
    variantId: "major-60",
    sourceProgramme:
      "Ma - Business Communication - Ethics and Economics - 90 ECTS",
    sourceVersions: ["2017-SP_V03 - Ethique"],
  },
  {
    programmeId: "master-com-businesscommunication",
    variantId: "major-60",
    sourceProgramme: "Ma - Business Communication - Management - 90 ECTS",
    sourceVersions: ["2026-SA_V01"],
  },
  {
    programmeId: "master-com-businesscommunication",
    variantId: "major-60",
    sourceProgramme:
      "Ma - Business Communication : Business Informatics - 90 ECTS",
    sourceVersions: ["2026-SA_V01"],
  },
  {
    programmeId: "master-com-businesscommunication",
    variantId: "major-60",
    sourceProgramme: "Ma - Business Communication : Economics - 90 ECTS",
    sourceVersions: ["2026-SA_V01"],
  },
  {
    programmeId: "master-com-mediacommunicationfrench",
    variantId: "major-90",
    sourceProgramme:
      "Ma - Digital Media & Communication for Social Impact - 90 ECTS",
    sourceVersions: ["2026-SA_V01"],
  },
  {
    programmeId: "master-com-mediacommunicationfrench",
    variantId: "minor-30",
    sourceProgramme:
      "MiMa - Digital Media & Communication for Social Impact - 30 ECTS",
    sourceVersions: ["2026-SA_V01"],
  },
  {
    programmeId: "master-com-mediacommunicationgerman",
    variantId: "major-90",
    sourceProgramme:
      "Ma - Digital Media & Communication for Social Impact - 90 ECTS",
    sourceVersions: ["2026-SA_V01"],
  },
  {
    programmeId: "master-com-mediacommunicationgerman",
    variantId: "minor-30",
    sourceProgramme:
      "MiMa - Digital Media & Communication for Social Impact - 30 ECTS",
    sourceVersions: ["2026-SA_V01"],
  },
  {
    programmeId: "master-digitinf-bioinformatics",
    variantId: "major-120",
    sourceProgramme: "MSc in Bioinformatics and Computational Biology [MA] 120",
    sourceVersions: ["2026_1/V_01"],
  },
  {
    programmeId: "master-digitinf-businessinformatics",
    variantId: "minor-30",
    sourceProgramme: "MiMa - Business Informatics - 30 ECTS",
    sourceVersions: ["2020-SA_V01"],
  },
  {
    programmeId: "master-digitinf-dataeco",
    variantId: "major-90",
    sourceProgramme: "Ma - Data Analytics & Economics - 90 ECTS",
    sourceVersions: ["2020-SA_V02"],
  },
  {
    programmeId: "master-digitinf-dataeco",
    variantId: "minor-30",
    sourceProgramme: "MiMa - Data Analytics - 30 ECTS",
    sourceVersions: ["2020-SA_V01"],
  },
  {
    programmeId: "master-digitinf-digitalneuroscience",
    variantId: "major-120",
    sourceProgramme: "Digital Neuroscience (Specialised Master) 120 [MA]",
    sourceVersions: ["2026_1/V_01"],
  },
  {
    programmeId: "master-digitinf-informatics",
    variantId: "minor-30",
    sourceProgramme: "Computer Science +30 [MA] 30",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "master-eco-accountingfinance",
    variantId: "major-120",
    sourceProgramme: "Ma - Accounting and Finance - 120 ECTS",
    sourceVersions: ["2024-SP_V03 - DD Caen - Dès SA-2025"],
  },
  {
    programmeId: "master-eco-accountingfinance",
    variantId: "major-90",
    sourceProgramme: "Ma - Accounting and Finance - 90 ECTS",
    sourceVersions: ["2021-SA_V03 - Dès SA-2025"],
  },
  {
    programmeId: "master-eco-economics",
    variantId: "minor-30",
    sourceProgramme: "MiMa - Economics - 30 ECTS",
    sourceVersions: ["2021-SA_V01"],
  },
  {
    programmeId: "master-eco-ethicseco30",
    variantId: "minor-30",
    sourceProgramme: "MiMa - Ethics and Economics - 30 ECTS",
    sourceVersions: ["2023-SA_V01"],
  },
  {
    programmeId: "master-eco-europeanbusiness",
    variantId: "major-90",
    sourceProgramme: "Ma - International and European Business - 90 ECTS",
    sourceVersions: ["2021-SA_V02 - dès SA-2025"],
  },
  {
    programmeId: "master-eco-management",
    variantId: "major-90",
    sourceProgramme: "Ma - Management - 90 ECTS",
    sourceVersions: ["2021-SA_V04 - Dès SA-2025"],
  },
  {
    programmeId: "master-eco-management",
    variantId: "minor-30",
    sourceProgramme: "MiMa - Management - 30 ECTS",
    sourceVersions: ["2021-SA_V01"],
  },
  {
    programmeId: "master-eco-marketing",
    variantId: "major-90",
    sourceProgramme: "Ma - Marketing - 90 ECTS",
    sourceVersions: ["2021-SA_V04 - Dès SA-2025"],
  },
  {
    programmeId: "master-hist-contemporaryhistory",
    variantId: "major-90",
    sourceProgramme: "Contemporary History 90 [MA]",
    sourceVersions: [
      "SA16_MA_PA_bi_v01",
      "SA16_MA_PA_de_v01",
      "SA16_MA_PA_fr_v01",
    ],
  },
  {
    programmeId: "master-hist-contemporaryhistory",
    variantId: "minor-30",
    sourceProgramme: "Contemporary History 30 [MA]",
    sourceVersions: [
      "SA16_MA_P2_bi_v01",
      "SA16_MA_P2_de_v01",
      "SA16_MA_P2_fr_v01",
    ],
  },
  {
    programmeId: "master-hist-contemporaryhistory",
    variantId: "specialisation-30",
    sourceProgramme: "Contemporary History 30 [MA]",
    sourceVersions: [
      "SA16_MA_P2_bi_v01",
      "SA16_MA_P2_de_v01",
      "SA16_MA_P2_fr_v01",
    ],
  },
  {
    programmeId: "master-hist-history",
    variantId: "major-90",
    sourceProgramme: "History 90 [MA]",
    sourceVersions: ["SA18_MA_PA_bi_v01"],
  },
  {
    programmeId: "master-hist-history",
    variantId: "minor-30",
    sourceProgramme: "History 30 [MA]",
    sourceVersions: ["SA18_MA_P2/PS_bi_v01"],
  },
  {
    programmeId: "master-hist-history",
    variantId: "specialisation-30",
    sourceProgramme: "History 30 [MA]",
    sourceVersions: ["SA18_MA_P2/PS_bi_v01"],
  },
  {
    programmeId: "master-hist-modernhistory",
    variantId: "major-90",
    sourceProgramme: "General and Swiss History of Modern Times 90 [MA]",
    sourceVersions: ["SA18_MA_PA_bi_v01"],
  },
  {
    programmeId: "master-int-digitalsociety",
    variantId: "major-90",
    sourceProgramme: "Digital Society 90 [MA]",
    sourceVersions: ["SA25_MA_PA_en_vo1"],
  },
  {
    programmeId: "master-int-digitalsociety",
    variantId: "minor-30",
    sourceProgramme: "Digital Society 30 [MA]",
    sourceVersions: ["SA23_MA_P2_en_V01"],
  },
  {
    programmeId: "master-int-environmentalhumanitiessustainability",
    variantId: "major-90",
    sourceProgramme:
      "MSc in Environmental Humanities and Sustainability Studies [MA] 90",
    sourceVersions: ["2025_1/V_02"],
  },
  {
    programmeId: "master-int-environmentalhumanitiessustainability",
    variantId: "minor-30",
    sourceProgramme: "Environmental Humanities and Ethics [MA] 30",
    sourceVersions: ["2025_1/V_01"],
  },
  {
    programmeId: "master-int-familystudies",
    variantId: "major-90",
    sourceProgramme: "Family, Children and Youth Studies 90 [MA]",
    sourceVersions: ["SA15_MA_PA_bil_V01"],
  },
  {
    programmeId: "master-int-islamsociety",
    variantId: "major-90",
    sourceProgramme: "Islam and Society 90 [MA]",
    sourceVersions: ["SA19_PA_de_fr_V01"],
  },
  {
    programmeId: "master-int-islamsociety",
    variantId: "minor-30",
    sourceProgramme: "Islam and Society 30 [MA]",
    sourceVersions: ["SA17_MA_P2_de_fr_V01"],
  },
  {
    programmeId: "master-int-medievalstudies30",
    variantId: "minor-30",
    sourceProgramme: "Medieval Studies 30 [MA]",
    sourceVersions: ["SA21_MA_P2_de_fr_V01"],
  },
  {
    programmeId: "master-ius-law",
    variantId: "major-90",
    sourceProgramme: "Law 90 [MA]",
    sourceVersions: ["20221107"],
  },
  {
    programmeId: "master-ius-lawparttime",
    variantId: "major-90",
    sourceProgramme: "Law 90 [MA]",
    sourceVersions: ["20221107"],
  },
  {
    programmeId: "master-ius-legalstudies",
    variantId: "major-90",
    sourceProgramme: "Legal Studies 90 [MA]",
    sourceVersions: ["20250616_NEW"],
  },
  {
    programmeId: "master-lang-classics",
    variantId: "major-90",
    sourceProgramme: "Classics 90 [MA]",
    sourceVersions: ["SA17_MA_PA_fr_de_bil_V01"],
  },
  {
    programmeId: "master-lang-comparativeliterature",
    variantId: "major-90",
    sourceProgramme: "Comparative Literature 90 [MA]",
    sourceVersions: ["SA10_MA_PA_fr_de_bil_V02"],
  },
  {
    programmeId: "master-lang-comparativeliterature",
    variantId: "minor-30",
    sourceProgramme: "Comparative Literature 30 [MA]",
    sourceVersions: ["SA10_MA_P2_fr_de_V01"],
  },
  {
    programmeId: "master-lang-english",
    variantId: "major-90",
    sourceProgramme: "English Language and Literature 90 [MA]",
    sourceVersions: ["SA17_MA_PA_ang_V01"],
  },
  {
    programmeId: "master-lang-english",
    variantId: "minor-30",
    sourceProgramme: "English Language and Literature 30 [MA]",
    sourceVersions: ["SA15_MA_P2_ang_V01"],
  },
  {
    programmeId: "master-lang-foundationalcurriculum30",
    variantId: "minor-30",
    sourceProgramme: "French : Foundational Curriculum 30 [MA]",
    sourceVersions: ["SA20_MA_P2_fr_V01"],
  },
  {
    programmeId: "master-lang-french",
    variantId: "major-90",
    sourceProgramme: "French 90 [MA]",
    sourceVersions: ["SA20_MA_PA_V01", "SA23_MA_PA_v01", "SA23_MA_PA_v02"],
  },
  {
    programmeId: "master-lang-german",
    variantId: "major-90",
    sourceProgramme: "German 90 [MA]",
    sourceVersions: ["SA16_MA_PA_dt_V02", "SA24_MA_VP_de_v01"],
  },
  {
    programmeId: "master-lang-german",
    variantId: "minor-30",
    sourceProgramme: "German 30 [MA]",
    sourceVersions: ["SA16_MA_P2_dt_V02", "SA24_MA_NP_de_v01"],
  },
  {
    programmeId: "master-lang-greekstudies",
    variantId: "minor-30",
    sourceProgramme: "Greek Studies 30 [MA]",
    sourceVersions: ["SA17_MA_P2_fr_dt_bil_V01"],
  },
  {
    programmeId: "master-lang-italian",
    variantId: "major-90",
    sourceProgramme: "Italian 90 [MA]",
    sourceVersions: ["SA22_MA_PA_ital_V01"],
  },
  {
    programmeId: "master-lang-italian",
    variantId: "minor-30",
    sourceProgramme: "Italian 30 [MA]",
    sourceVersions: ["SA22_MA_P2_PS_ital_V01"],
  },
  {
    programmeId: "master-lang-italian",
    variantId: "specialisation-30",
    sourceProgramme: "Italian 30 [MA]",
    sourceVersions: ["SA22_MA_P2_PS_ital_V01"],
  },
  {
    programmeId: "master-lang-italiandd",
    variantId: "major-120",
    sourceProgramme: "Italian 120 [MA_DD]",
    sourceVersions: ["SA21_MA_DD_PA_120_étu_UniFR_ital_V02"],
  },
  {
    programmeId: "master-lang-latinstudies",
    variantId: "minor-30",
    sourceProgramme: "Latin Studies 30 [MA]",
    sourceVersions: ["SA17_MA_P2_fr_dt_V01"],
  },
  {
    programmeId: "master-lang-rhaetoromance",
    variantId: "minor-30",
    sourceProgramme: "Rhaeto-romance 30 [MA]",
    sourceVersions: ["SA15_MA_PS_P2_rhéto_V01"],
  },
  {
    programmeId: "master-lang-rhaetoromance",
    variantId: "specialisation-30",
    sourceProgramme: "Rhaeto-romance 30 [MA]",
    sourceVersions: ["SA15_MA_PS_P2_rhéto_V01"],
  },
  {
    programmeId: "master-lang-slavicstudies",
    variantId: "major-90",
    sourceProgramme: "Slavic Studies 90 [MA]",
    sourceVersions: ["SA16_MA_PA_slav_V01", "SA25_MA_PA_slav_v01"],
  },
  {
    programmeId: "master-lang-slavicstudies",
    variantId: "minor-30",
    sourceProgramme: "Slavic Studies 30 [MA]",
    sourceVersions: ["SA16_MA_P2_slav_V01", "SA25_MA_P2_slav_v02"],
  },
  {
    programmeId: "master-lang-spanish",
    variantId: "major-90",
    sourceProgramme: "Spanish 90 [MA]",
    sourceVersions: ["SA23_MA_PA_esp_V01"],
  },
  {
    programmeId: "master-lang-spanish",
    variantId: "minor-30",
    sourceProgramme: "Spanish 30 [MA]",
    sourceVersions: ["SA23_MA_PS_P2_esp_V01"],
  },
  {
    programmeId: "master-lang-spanish",
    variantId: "specialisation-30",
    sourceProgramme: "Spanish 30 [MA]",
    sourceVersions: ["SA23_MA_PS_P2_esp_V01"],
  },
  {
    programmeId: "master-medspo-biomedicalresearch",
    variantId: "major-120",
    sourceProgramme:
      "sp-MSc-EBR, option Infection, Inflammation and Cancer [MA] 120",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "master-medspo-biomedicalresearch",
    variantId: "major-120",
    sourceProgramme: "sp-MSc-EBR, option Neuroscience [MA] 120",
    sourceVersions: ["2026_1/v_01"],
  },
  {
    programmeId: "master-medspo-biomedicalresearch",
    variantId: "major-120",
    sourceProgramme:
      "sp-MSc-EBR, option Tissue Degeneration and Regeneration [MA] 120",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "master-medspo-humanmedicine",
    variantId: "major-180",
    sourceProgramme: "MMed, Master in Human Medicine",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "master-medspo-sportsciences",
    variantId: "major-90",
    sourceProgramme:
      "MSc in Sport Sciences, option Health and Research [MA] 90",
    sourceVersions: ["2023_1/v_02"],
  },
  {
    programmeId: "master-medspo-sportsciences",
    variantId: "major-90",
    sourceProgramme: "MSc in Sport Sciences, option Teaching [MA] 90",
    sourceVersions: ["2023_1/V_02"],
  },
  {
    programmeId: "master-medspo-sportsciences",
    variantId: "minor-30",
    sourceProgramme: "Sport Sciences and Motor Control +30 [MA] 30",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "master-multi-foreignlanguagedidactics",
    variantId: "major-90",
    sourceProgramme: "Foreign Language Didactics 90 [MA]",
    sourceVersions: ["SA16_MA_PA_bil_V01", "SA23_MA_PA_bil_v01"],
  },
  {
    programmeId: "master-multi-frenchforeignlanguage",
    variantId: "major-90",
    sourceProgramme:
      "French as a Foreign Language / French as a Second Language 90 [MA]",
    sourceVersions: ["SA21_MA_PA_V01", "SA25_MA_PA_V01"],
  },
  {
    programmeId: "master-multi-frenchforeignlanguage",
    variantId: "minor-30",
    sourceProgramme:
      "French as a Foreign Language / French as a Second Language 30 [MA]",
    sourceVersions: ["SA25_MA_P2_PS_fr_V01"],
  },
  {
    programmeId: "master-multi-frenchforeignlanguage",
    variantId: "specialisation-30",
    sourceProgramme:
      "French as a Foreign Language / French as a Second Language 30 [MA]",
    sourceVersions: ["SA25_MA_P2_PS_fr_V01"],
  },
  {
    programmeId: "master-multi-germanforeignlanguage",
    variantId: "major-90",
    sourceProgramme:
      "German as a Foreign Language / German as a Second Language 90 [MA]",
    sourceVersions: ["SA14_MA_PA_de_V01", "SA24_MA_VP_de_v01"],
  },
  {
    programmeId: "master-multi-germanforeignlanguage",
    variantId: "minor-30",
    sourceProgramme:
      "German as a Foreign Language / German as a Second Language 30 [MA]",
    sourceVersions: ["SA14_MA_PS_P2_de_V01", "SA24_MA_PS_P2_de_V01"],
  },
  {
    programmeId: "master-multi-germanforeignlanguage",
    variantId: "specialisation-30",
    sourceProgramme:
      "German as a Foreign Language / German as a Second Language 30 [MA]",
    sourceVersions: ["SA14_MA_PS_P2_de_V01", "SA24_MA_PS_P2_de_V01"],
  },
  {
    programmeId: "master-multi-multilingualism",
    variantId: "major-90",
    sourceProgramme: "Multilingualism Studies 90 [MA]",
    sourceVersions: ["SA14_MA_PA_bil_V02", "SA23_MA_PA_bil_v01"],
  },
  {
    programmeId: "master-multi-multilingualism",
    variantId: "minor-30",
    sourceProgramme: "Multilingualism Studies 30 [MA]",
    sourceVersions: ["SA14_MA_PS_P2_fr_de_V01", "SA23_MA_PS_P2_bil_v01"],
  },
  {
    programmeId: "master-multi-multilingualism",
    variantId: "specialisation-30",
    sourceProgramme: "Multilingualism Studies 30 [MA]",
    sourceVersions: ["SA14_MA_PS_P2_fr_de_V01", "SA23_MA_PS_P2_bil_v01"],
  },
  {
    programmeId: "master-pedpsy-educationalsciences",
    variantId: "major-90",
    sourceProgramme: "Educational Sciences 90 [MA]",
    sourceVersions: [
      "SA14_PA_de_fr_bil_v01_transition",
      "SA15_MA_PA_fr_v01_transition",
      "SA20_MA_VP_de_v01_transition",
      "SA25_MA_PA_fr_v01_transition",
      "SA25_MA_major_bil_v01",
      "SA25_MA_major_de_v01",
      "SA25_MA_major_fr_v01",
    ],
  },
  {
    programmeId: "master-pedpsy-educationalsciences",
    variantId: "minor-30",
    sourceProgramme: "Educational Sciences 30 [MA]",
    sourceVersions: [
      "SA20_MA_NP_de_v01_transition",
      "SA20_MA_SP_de_v01_transition",
      "SA25_MA_P2_fr_v01_transition",
      "SA25_MA_minor_Ergänzung_de_v01",
      "SA25_MA_minor_de_v01",
      "SA25_MA_minor_fr_v01",
    ],
  },
  {
    programmeId: "master-pedpsy-educationalsciences",
    variantId: "specialisation-30",
    sourceProgramme: "Educational Sciences 30 [MA]",
    sourceVersions: [
      "SA20_MA_NP_de_v01_transition",
      "SA20_MA_SP_de_v01_transition",
      "SA25_MA_P2_fr_v01_transition",
      "SA25_MA_minor_Ergänzung_de_v01",
      "SA25_MA_minor_de_v01",
      "SA25_MA_minor_fr_v01",
    ],
  },
  {
    programmeId: "master-pedpsy-educationpsychology",
    variantId: "major-90",
    sourceProgramme: "Education / Psychology 90 [MA]",
    sourceVersions: [
      "SA20_MA_VP_de_v01_transition",
      "SA25_MA_PA_fr_v01_transition",
      "SA25_MA_major_de_v01",
      "SA25_MA_major_fr_v01",
    ],
  },
  {
    programmeId: "master-pedpsy-educationpsychology",
    variantId: "minor-30",
    sourceProgramme: "Education / Psychology 30 [MA]",
    sourceVersions: [
      "SA15_MA_P2_fr_v01_transition",
      "SA25_MA_minor_de_v01",
      "SA25_MA_minor_fr_v01",
    ],
  },
  {
    programmeId: "master-pedpsy-psychology",
    variantId: "major-90",
    sourceProgramme: "Psychology 90 [MA]",
    sourceVersions: [
      "SA21_MA_PA_fr_de_bil_v01",
      "SA22_MA_PA_fr_de_bil_v01",
      "SA25_MA_PA_fr_de_bil_v01",
    ],
  },
  {
    programmeId: "master-pedpsy-psychology",
    variantId: "minor-30",
    sourceProgramme: "Psychology 30 [MA]",
    sourceVersions: ["SA18_MA_P2_fr_de_bil_v01", "SA26_MA_P2_fr_de_bil_v01"],
  },
  {
    programmeId: "master-pedpsy-psychology",
    variantId: "specialisation-30",
    sourceProgramme: "Psychology 30 [MA]",
    sourceVersions: ["SA21_MA_PS_fr_de_bil_v01", "SA22_MA_PS_fr_de_bil_v01"],
  },
  {
    programmeId: "master-pedpsy-psychology",
    variantId: "specialisation-chp-30",
    sourceProgramme: "Clinical and Health Psychology 30 [MA]",
    sourceVersions: ["SA25_MA_PS_fr_bil_v01"],
  },
  {
    programmeId: "master-pedpsy-specialeducation",
    variantId: "major-90",
    sourceProgramme: "Special Education 90 [MA]",
    sourceVersions: [
      "SA20_MA_PA_fr_v01_transition",
      "SA20_MA_VP_de_v01_transition",
      "SA23_MA_PA_fr_v01_transition",
      "SA25_MA_major_de_v01",
      "SA25_MA_major_fr_v01",
    ],
  },
  {
    programmeId: "master-pedpsy-specialeduminor",
    variantId: "major-90",
    sourceProgramme: "Special Education 90 [MA]",
    sourceVersions: [
      "SA20_MA_PA_fr_v01_transition",
      "SA20_MA_VP_de_v01_transition",
      "SA23_MA_PA_fr_v01_transition",
      "SA25_MA_major_de_v01",
      "SA25_MA_major_fr_v01",
    ],
  },
  {
    programmeId: "master-pedpsy-specialneedseducationfrench",
    variantId: "supplement-30",
    sourceProgramme: "Foundations of special education 30 [PAJ]",
    sourceVersions: [
      "SA15_MA_PAJ_fr_v01_transition",
      "SA25_MA_complément_fr_v01",
    ],
  },
  {
    programmeId: "master-pedpsy-specialneedseducationfrench",
    variantId: "supplement-30",
    sourceProgramme: "Fundamentals of teaching in regular classes 30 [PAJ]",
    sourceVersions: ["SA25_MA_complément_fr_v01"],
  },
  {
    programmeId: "master-pedpsy-specialneedseducationfrench",
    variantId: "supplement-30",
    sourceProgramme: "Special Education 30 [PAJ]",
    sourceVersions: ["SA17_MA_PAJ_fr_v01_transition", "SA25_MA_COMP_fr_v01"],
  },
  {
    programmeId: "master-pedpsy-specialneedseducationgerman",
    variantId: "supplement-30",
    sourceProgramme: "Foundations of special education 30 [PAJ]",
    sourceVersions: ["SA15_MA_PAJ_de_v01", "SA15_MA_PAJ_de_v01_transition"],
  },
  {
    programmeId: "master-pedpsy-specialneedseducationgerman",
    variantId: "supplement-30",
    sourceProgramme: "Fundamentals of teaching in regular classes 30 [PAJ]",
    sourceVersions: ["SA15_MA_PAJ_de_v01_transition", "SA25_MA_COMP_de_v01"],
  },
  {
    programmeId: "master-pedpsy-specialneedseducationgerman",
    variantId: "supplement-30",
    sourceProgramme: "Special Education 30 [PAJ]",
    sourceVersions: ["SA17_MA_PAJ_de_v01", "SA17_MA_PAJ_de_v01_transition"],
  },
  {
    programmeId: "master-pedpsy-speechtherapy",
    variantId: "major-90",
    sourceProgramme: "Special Education 90 [MA]",
    sourceVersions: [
      "SA20_MA_PA_fr_v01_transition",
      "SA20_MA_VP_de_v01_transition",
      "SA23_MA_PA_fr_v01_transition",
      "SA25_MA_major_de_v01",
      "SA25_MA_major_fr_v01",
    ],
  },
  {
    programmeId: "master-phi-philosophy",
    variantId: "major-90",
    sourceProgramme: "Philosophy 90 [MA]",
    sourceVersions: ["SA11_MA_PA_bi_v01"],
  },
  {
    programmeId: "master-phi-philosophy",
    variantId: "minor-30",
    sourceProgramme: "Philosophy 30 [MA]",
    sourceVersions: ["SH06_MA_P2_bi_v01"],
  },
  {
    programmeId: "master-sci-biochemistry",
    variantId: "major-120",
    sourceProgramme:
      "MSc in Molecular Life and Health Sciences, option Biochemistry and Cell Biology 120 [MA]",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "master-sci-biochemistry",
    variantId: "major-120",
    sourceProgramme:
      "MSc in Molecular Life and Health Sciences, option Developmental Biology and Regeneration 120 [MA]",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "master-sci-biochemistry",
    variantId: "major-120",
    sourceProgramme:
      "MSc in Molecular Life and Health Sciences, option Marine Biology 120 [MA]",
    sourceVersions: ["2025_1/V_01"],
  },
  {
    programmeId: "master-sci-biochemistry",
    variantId: "major-120",
    sourceProgramme:
      "MSc in Molecular Life and Health Sciences, option Neurobiology 120 [MA]",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "master-sci-biochemistry",
    variantId: "major-90",
    sourceProgramme:
      "MSc in Molecular Life and Health Sciences, option Teaching 90 [MA]",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "master-sci-biology",
    variantId: "major-120",
    sourceProgramme:
      "MSc in Environmental Biology, option Applied Environmental Biology 120 [MA]",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "master-sci-biology",
    variantId: "major-120",
    sourceProgramme:
      "MSc in Environmental Biology, option Ecology and Evolution 120 [MA]",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "master-sci-biology",
    variantId: "major-120",
    sourceProgramme:
      "MSc in Environmental Biology, option Plant and Microbial Sciences 120 [MA]",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "master-sci-biology",
    variantId: "major-90",
    sourceProgramme: "MSc in Environmental Biology, option Teaching 90 [MA]",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "master-sci-biology",
    variantId: "minor-30",
    sourceProgramme: "Biology +30 [MA] 30",
    sourceVersions: ["2023_1/V_01"],
  },
  {
    programmeId: "master-sci-chemistry",
    variantId: "major-90",
    sourceProgramme: "MSc in Chemistry [MA] 90",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "master-sci-chemistry",
    variantId: "minor-30",
    sourceProgramme: "Chemistry +30 [MA] 30",
    sourceVersions: ["2026_1/V_01"],
  },
  {
    programmeId: "master-sci-earthsciences",
    variantId: "major-120",
    sourceProgramme: "Earth Materials [MA] 120",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "master-sci-earthsciences",
    variantId: "major-120",
    sourceProgramme: "Earth and Life Evolution [MA] 120",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "master-sci-earthsciences",
    variantId: "major-120",
    sourceProgramme: "Environmental and Resource Geochemistry [MA] 120",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "master-sci-earthsciences",
    variantId: "major-120",
    sourceProgramme: "Geology [MA] 120",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "master-sci-earthsciences",
    variantId: "major-120",
    sourceProgramme: "Pure and Applied Quaternary Sciences [MA] 120",
    sourceVersions: ["2022_1/V_01"],
  },
  {
    programmeId: "master-sci-environmentalsciences",
    variantId: "major-120",
    sourceProgramme: "MSc in Environmental Sciences and Humanities [MA] 120",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "master-sci-environmentalsciences",
    variantId: "minor-30",
    sourceProgramme: "Environmental Sciences and Humanities [MA] 30",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "master-sci-geography",
    variantId: "minor-30",
    sourceProgramme: "Geography +30 [MA] 30",
    sourceVersions: ["2026_1/V_01"],
  },
  {
    programmeId: "master-sci-glaciology",
    variantId: "major-120",
    sourceProgramme:
      "MSc-GG - Dynamics in Glaciology and Geomorphology [MA] 120",
    sourceVersions: ["2026_1/V_01"],
  },
  {
    programmeId: "master-sci-glaciology",
    variantId: "major-120",
    sourceProgramme:
      "sp-MSc-GG - Dynamics in Glaciology and Geomorphology [MA] 120",
    sourceVersions: ["2026_1/V_01"],
  },
  {
    programmeId: "master-sci-mathematics",
    variantId: "major-90",
    sourceProgramme: "MSc in Mathematics [MA] 90",
    sourceVersions: ["2026_1/V_01"],
  },
  {
    programmeId: "master-sci-mathematics",
    variantId: "minor-30",
    sourceProgramme: "Mathematics +30 [MA] 30",
    sourceVersions: ["2026_1/V_01"],
  },
  {
    programmeId: "master-sci-naturesocietypolitics",
    variantId: "major-120",
    sourceProgramme: "MSc-GG - Nature, Society and Politics [MA] 120",
    sourceVersions: ["2026_1/V_01"],
  },
  {
    programmeId: "master-sci-naturesocietypolitics",
    variantId: "major-120",
    sourceProgramme: "sp-MSc-GG - Nature, Society and Politics [MA] 120",
    sourceVersions: ["2026_1/V_01"],
  },
  {
    programmeId: "master-sci-physics",
    variantId: "major-90",
    sourceProgramme: "MSc in Physics [MA] 90",
    sourceVersions: ["2024_1/V_01"],
  },
  {
    programmeId: "master-sci-physics",
    variantId: "minor-30",
    sourceProgramme: "Physics +30 [MA] 30",
    sourceVersions: ["2026_1/V_01"],
  },
  {
    programmeId: "master-soc-easterneuropeanstudies",
    variantId: "major-90",
    sourceProgramme: "Eastern European Studies 90 [MA]",
    sourceVersions: ["SA13_MA_PA_bi_v01", "SA22_MA_PA_bi_v01"],
  },
  {
    programmeId: "master-soc-easterneuropeanstudies",
    variantId: "minor-30",
    sourceProgramme: "Eastern European Studies 30 [MA]",
    sourceVersions: ["SA22_MA_P2_bi_v01"],
  },
  {
    programmeId: "master-soc-easterneuropeanstudies",
    variantId: "specialisation-30",
    sourceProgramme: "Eastern European Studies 30 [MA]",
    sourceVersions: ["SA22_MA_P2_bi_v01"],
  },
  {
    programmeId: "master-soc-europeanstudies",
    variantId: "major-90",
    sourceProgramme: "European Studies 90 [MA]",
    sourceVersions: [
      "SA14_MA_PA_bil_v01",
      "SA24_MA_PA_bil_v01",
      "SA26_MA_PA_bil_v01",
    ],
  },
  {
    programmeId: "master-soc-europeanstudies",
    variantId: "minor-30",
    sourceProgramme: "European Studies 30 [MA]",
    sourceVersions: [
      "SA14_MA_P2_bil_v01",
      "SA24_MA_P2_bil_v01",
      "SA26_MA_P2_bil_v01",
    ],
  },
  {
    programmeId: "master-soc-europeanstudies",
    variantId: "specialisation-30",
    sourceProgramme: "European Studies 30 [MA]",
    sourceVersions: [
      "SA14_MA_PS_bil_v01",
      "SA24_MA_PS_bil_v01",
      "SA26_MA_PS_bil_v01",
    ],
  },
  {
    programmeId: "master-soc-europeanstudies",
    variantId: "specialisation-30",
    sourceProgramme:
      "European Studies with a specialisation in European Law 30 [MA]",
    sourceVersions: ["SA26_MA_P2_bil_v01"],
  },
  {
    programmeId: "master-soc-internationalcomparativesocialpolicy30",
    variantId: "minor-30",
    sourceProgramme: "International and Comparative Social Policy 30 [MA]",
    sourceVersions: ["SA26_MA_NP_de_v01"],
  },
  {
    programmeId: "master-soc-internationalcomparativesocialpolicy30",
    variantId: "specialisation-30",
    sourceProgramme: "International and Comparative Social Policy 30 [MA]",
    sourceVersions: ["SA26_MA_SP_de_v01"],
  },
  {
    programmeId: "master-soc-religiousstudies",
    variantId: "major-90",
    sourceProgramme:
      "Culture, Politics and Religion in Pluralist Societies 90 [MA]",
    sourceVersions: [
      "SA18_MA_PA_bi_v01",
      "SA18_MA_PA_bi_v02",
      "SA24_MA_PA_fr_de_bi_v01",
    ],
  },
  {
    programmeId: "master-soc-religiousstudies",
    variantId: "minor-30",
    sourceProgramme:
      "Culture, Politics and Religion in Pluralist Societies 30 [MA]",
    sourceVersions: [
      "SA18_MA_P2/PS_bi_v01",
      "SA18_MA_P2/PS_bi_v02",
      "SA24_MA_P2/PS_fr_de_bi_v01",
    ],
  },
  {
    programmeId: "master-soc-religiousstudies",
    variantId: "specialisation-30",
    sourceProgramme:
      "Culture, Politics and Religion in Pluralist Societies 30 [MA]",
    sourceVersions: [
      "SA18_MA_P2/PS_bi_v01",
      "SA18_MA_P2/PS_bi_v02",
      "SA24_MA_P2/PS_fr_de_bi_v01",
    ],
  },
  {
    programmeId: "master-soc-socialanthropology",
    variantId: "major-90",
    sourceProgramme:
      "Culture, Politics and Religion in Pluralist Societies 90 [MA]",
    sourceVersions: [
      "SA18_MA_PA_bi_v01",
      "SA18_MA_PA_bi_v02",
      "SA24_MA_PA_fr_de_bi_v01",
    ],
  },
  {
    programmeId: "master-soc-socialanthropology",
    variantId: "minor-30",
    sourceProgramme:
      "Culture, Politics and Religion in Pluralist Societies 30 [MA]",
    sourceVersions: [
      "SA18_MA_P2/PS_bi_v01",
      "SA18_MA_P2/PS_bi_v02",
      "SA24_MA_P2/PS_fr_de_bi_v01",
    ],
  },
  {
    programmeId: "master-soc-socialanthropology",
    variantId: "specialisation-30",
    sourceProgramme:
      "Culture, Politics and Religion in Pluralist Societies 30 [MA]",
    sourceVersions: [
      "SA18_MA_P2/PS_bi_v01",
      "SA18_MA_P2/PS_bi_v02",
      "SA24_MA_P2/PS_fr_de_bi_v01",
    ],
  },
  {
    programmeId: "master-soc-socialworkfrench",
    variantId: "major-90",
    sourceProgramme: "Social Problems and Social Policy 90 [MA]",
    sourceVersions: ["SA17_MA_PA_fr_v01"],
  },
  {
    programmeId: "master-soc-socialworkfrench",
    variantId: "minor-30",
    sourceProgramme: "Social Problems and Social Policy 30 [MA]",
    sourceVersions: ["SA17_MA_P2_PS_fr_v01"],
  },
  {
    programmeId: "master-soc-socialworkfrench",
    variantId: "specialisation-30",
    sourceProgramme: "Social Problems and Social Policy 30 [MA]",
    sourceVersions: ["SA17_MA_P2_PS_fr_v01"],
  },
  {
    programmeId: "master-soc-socialworkgerman",
    variantId: "major-90",
    sourceProgramme: "Sociology, Social Policy, Social Work 90 [MA]",
    sourceVersions: [
      "SA17_MA_VP_de_v01",
      "SA21_MA_VP_de_v01",
      "SA26_MA_VP_de_v01",
    ],
  },
  {
    programmeId: "master-soc-sociologyfrench",
    variantId: "major-90",
    sourceProgramme:
      "Culture, Politics and Religion in Pluralist Societies 90 [MA]",
    sourceVersions: [
      "SA18_MA_PA_bi_v01",
      "SA18_MA_PA_bi_v02",
      "SA24_MA_PA_fr_de_bi_v01",
    ],
  },
  {
    programmeId: "master-soc-sociologyfrench",
    variantId: "minor-30",
    sourceProgramme:
      "Culture, Politics and Religion in Pluralist Societies 30 [MA]",
    sourceVersions: [
      "SA18_MA_P2/PS_bi_v01",
      "SA18_MA_P2/PS_bi_v02",
      "SA24_MA_P2/PS_fr_de_bi_v01",
    ],
  },
  {
    programmeId: "master-soc-sociologyfrench",
    variantId: "specialisation-30",
    sourceProgramme:
      "Culture, Politics and Religion in Pluralist Societies 30 [MA]",
    sourceVersions: [
      "SA18_MA_P2/PS_bi_v01",
      "SA18_MA_P2/PS_bi_v02",
      "SA24_MA_P2/PS_fr_de_bi_v01",
    ],
  },
  {
    programmeId: "master-soc-sociologygerman",
    variantId: "major-90",
    sourceProgramme: "Sociology 90 [MA]",
    sourceVersions: ["SA09_MA_VP_de_v01"],
  },
  {
    programmeId: "master-soc-sociologygerman",
    variantId: "major-90",
    sourceProgramme: "Sociology, Social Policy, Social Work 90 [MA]",
    sourceVersions: [
      "SA17_MA_VP_de_v01",
      "SA21_MA_VP_de_v01",
      "SA26_MA_VP_de_v01",
    ],
  },
  {
    programmeId: "master-soc-sociologysocialproblems30",
    variantId: "minor-30",
    sourceProgramme: "Sociology of social problems 30 [MA]",
    sourceVersions: ["SA26_MA_SP_NP_de_v01"],
  },
  {
    programmeId: "master-soc-sociologysocialproblems30",
    variantId: "specialisation-30",
    sourceProgramme: "Sociology of social problems 30 [MA]",
    sourceVersions: ["SA26_MA_SP_NP_de_v01"],
  },
  {
    programmeId: "master-teach-teacheredu1",
    variantId: "major-90",
    sourceProgramme: "Teacher training for lower secondary education 90 [MA]",
    sourceVersions: [
      "SA09_MA_LDSI_de_v01_transition",
      "SA19_MA_LDSI_de_v01_transition",
      "SA23_MA_LDSI_de_v01_transition",
      "SA25_MA_LDS_de_v01",
    ],
  },
  {
    programmeId: "master-teach-teacheredu1",
    variantId: "major-90",
    sourceProgramme:
      "Teacher training for lower secondary education 90 [didactique]",
    sourceVersions: [
      "SA09_MA_DAESI_fr_v01_transition",
      "SA16_MA_DAESI_2_fr_v01_transition",
      "SA25_MA_DEDS_ajout_fr_v01",
      "SA25_MA_DEDS_fr_v01",
    ],
  },
  {
    programmeId: "master-teach-teacheredu1-2",
    variantId: "major-106",
    sourceProgramme:
      "Teacher training for lower secondary education and Baccalaureate schools 106",
    sourceVersions: ["SA19_KLD_de_v02_transition", "SA25_LDSM_de_v01"],
  },
  {
    programmeId: "master-teach-teacheredu2",
    variantId: "major-60",
    sourceProgramme:
      "Formation à l'enseignement pour les écoles de maturité (ajout DEEM) 60",
    sourceVersions: ["SA25_DEEM_ajout_fr_v01"],
  },
  {
    programmeId: "master-teach-teacheredu2",
    variantId: "major-60",
    sourceProgramme: "Teacher training for Baccalaureate schools 60",
    sourceVersions: [
      "SA21_DEEM_fr_v01_transition",
      "SA22_LDM_de_bil-v01_transition",
      "SA25_DEEM_fr_v01",
      "SA25_LDM_Zusatz_de_bi_v01",
      "SA25_LDM_de_bil_v01",
    ],
  },
  {
    programmeId: "master-theo-canonicallicence",
    variantId: "major-60",
    sourceProgramme: "Theology (Canonical License) 60 ECTS [3e cycle]",
    sourceVersions: ["2019/SA_v01"],
  },
  {
    programmeId: "master-theo-interreligiousstudies",
    variantId: "major-90",
    sourceProgramme: "Etudes interreligieuses 90 [MA]",
    sourceVersions: ["2019/SA_v02"],
  },
  {
    programmeId: "master-theo-interreligiousstudies",
    variantId: "minor-30",
    sourceProgramme:
      "Interreligiöse Studien (Nebenprogramm MA für NIcht-Theologinnen) 30 ECTS",
    sourceVersions: ["2019/SA_v02 für Nicht-Theologinnen"],
  },
  {
    programmeId: "master-theo-interreligiousstudies",
    variantId: "minor-30",
    sourceProgramme:
      "Interreligiöse Studien (Nebenprogramm MA für Theologinnen) 30 ECTS",
    sourceVersions: ["2019/SA_v02 für Theologinnen"],
  },
  {
    programmeId: "master-theo-theologicalstudies",
    variantId: "major-90",
    sourceProgramme: "Theological Studies 90 ECTS [MA]",
    sourceVersions: ["2019/SA_v01"],
  },
  {
    programmeId: "master-theo-theologicalstudies",
    variantId: "major-90",
    sourceProgramme: "Theological Studies with Specialisation 90 ECTS [MA]",
    sourceVersions: ["2016/SA_v01 N/A", "2022/SP_v01"],
  },
  {
    programmeId: "master-theo-theology",
    variantId: "major-120",
    sourceProgramme: "Theology 120 ECTS [MA]",
    sourceVersions: ["2019/SA_v01"],
  },
  {
    programmeId: "master-theo-theology",
    variantId: "major-120",
    sourceProgramme: "Theology with Specialisation 120 ECTS [MA]",
    sourceVersions: ["2022/SP_v01"],
  },
  {
    programmeId: "master-theo-theology",
    variantId: "minor-30",
    sourceProgramme: "Theologie (Nebenprogramm Master) 30 ECTS",
    sourceVersions: ["2016/SA_v01"],
  },
];

export function sourceAssignmentMatches(
  plan: Plan,
  assignments: Assignment[],
): Assignment[] {
  const selected = plan.degreeSelection?.components ?? [];
  return assignments.filter((assignment) =>
    selected.some((component) =>
      sourceAssignmentMap.some(
        (mapping) =>
          mapping.programmeId === component.programmeId &&
          mapping.variantId === component.variantId &&
          mapping.sourceProgramme === assignment.programme &&
          mapping.sourceVersions.includes(assignment.version),
      ),
    ),
  );
}

export function sourceAssignmentApplicability(
  plan: Plan,
  assignment: Assignment,
): "unconfirmed" | "no_known_mismatch" {
  const selected = plan.degreeSelection?.components ?? [];
  return selected.some((component) =>
    sourceAssignmentMap.some(
      (mapping) =>
        mapping.programmeId === component.programmeId &&
        mapping.variantId === component.variantId &&
        mapping.sourceProgramme === assignment.programme &&
        mapping.sourceVersions.includes(assignment.version) &&
        mapping.earliestStart &&
        semesterIndex(component.startSemester) <
          semesterIndex(mapping.earliestStart),
    ),
  )
    ? "unconfirmed"
    : "no_known_mismatch";
}

export function sourceStage(assignment: Assignment): string | null {
  const path = assignment.paths.join(" · ");
  const match = path.match(
    /\b[1-4](?:st|nd|rd|th)-[1-4](?:st|nd|rd|th) year\b|\b(?:1st|2nd|3rd|4th|first|second|third|fourth)[ -]?year\b|\b[1-4]\.\s*Jahr\b|\b[1-4](?:ère|e)\s+année\b/iu,
  );
  return match?.[0] ?? null;
}

/** Student preference only: absence or mismatch never excludes an offering. */
export function stagePriority(
  assignments: Assignment[],
  preferred: string,
): number {
  if (!/^[1-4]$/.test(preferred)) return 0;
  return assignments.some((assignment) => {
    const stage = sourceStage(assignment)?.toLowerCase() ?? "";
    const numbers: string[] = stage.match(/[1-4]/g) ?? [];
    const words: Record<string, string> = {
      first: "1",
      second: "2",
      third: "3",
      fourth: "4",
    };
    for (const [word, number] of Object.entries(words))
      if (stage.includes(word)) numbers.push(number);
    return numbers.includes(preferred);
  })
    ? 1
    : 0;
}
