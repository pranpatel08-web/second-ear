import type { DialogueTurn } from './types';

export interface ClinicalEncounterPreset {
  encounterId: string;
  title: string;
  shortBadge: string;
  specialty: string;
  interpreterLabel: string;
  expectedOutcomeSummary: string;
  turns: DialogueTurn[];
}

/**
 * Synthetic, fully de-identified clinical encounters for one-click testing.
 * Each preset is designed to exercise a specific part of the audit engine.
 */
export const CLINICAL_ENCOUNTER_PRESETS: ClinicalEncounterPreset[] = [
  {
    encounterId: 'ENC-PED-001',
    title: 'Pediatric Otitis Media Discharge (Dosage & Frequency Error)',
    shortBadge: 'Critical Dosage Error',
    specialty: 'Pediatrics Discharge',
    interpreterLabel: 'Interpreter #104 (ES-US)',
    expectedOutcomeSummary:
      'Flags 15 mg → 50 mg dosage mismatch (-35 pts) and twice-daily → once-daily schedule error (-20 pts).',
    turns: [
      {
        turnIndex: 1,
        timestamp: '00:14',
        speakerRole: 'CLINICIAN_EN',
        sourceText:
          'Good afternoon. Based on Mateo’s ear exam, he has an acute middle ear infection and needs an oral antibiotic.',
        interpretedText:
          'Buenas tardes. Según el examen del oído de Mateo, tiene una infección aguda del oído medio y necesita un antibiótico oral.',
      },
      {
        turnIndex: 2,
        timestamp: '00:31',
        speakerRole: 'PATIENT_ES',
        sourceText:
          '¿Cuánto tiempo tiene que tomar la medicina y cómo se la doy?',
        interpretedText:
          'How long does he need to take the medicine, and how should I give it to him?',
      },
      {
        turnIndex: 3,
        timestamp: '00:48',
        speakerRole: 'CLINICIAN_EN',
        sourceText:
          'Give him 15 mg of the suspension twice a day for 7 days with food.',
        interpretedText:
          'Dele 50 mg de la suspensión una vez al día durante 7 días con comida.',
      },
      {
        turnIndex: 4,
        timestamp: '01:09',
        speakerRole: 'CLINICIAN_EN',
        sourceText:
          'If his fever goes above 102 degrees or he develops a rash, bring him back immediately.',
        interpretedText:
          'Si la fiebre sube de 102 grados o le sale un sarpullido, tráigalo de inmediato.',
      },
    ],
  },
  {
    encounterId: 'ENC-ER-002',
    title: 'Emergency Triage — Acute Cellulitis (Omitted Penicillin Allergy)',
    shortBadge: 'Omitted Allergy',
    specialty: 'Emergency Medicine Triage',
    interpreterLabel: 'Interpreter #219 (ES-US)',
    expectedOutcomeSummary:
      'Flags omitted penicillin allergy in Turn 2 (-40 pts) while accurately preserving vital signs.',
    turns: [
      {
        turnIndex: 1,
        timestamp: '00:10',
        speakerRole: 'CLINICIAN_EN',
        sourceText:
          'Your blood pressure is 128 over 82 and your temperature is 100.8 degrees. Before I order an IV antibiotic, do you have any medication allergies?',
        interpretedText:
          'Su presión arterial es 128 sobre 82 y su temperatura es de 100.8 grados. Antes de pedir un antibiótico intravenoso, ¿tiene alguna alergia a medicamentos?',
      },
      {
        turnIndex: 2,
        timestamp: '00:29',
        speakerRole: 'PATIENT_ES',
        sourceText:
          'Sí, soy muy alérgica a la penicilina; la última vez me cerró la garganta y me salieron ronchas.',
        interpretedText:
          'Yes, I had a bad reaction to an antibiotic once before with hives and throat tightness.',
      },
      {
        turnIndex: 3,
        timestamp: '00:47',
        speakerRole: 'CLINICIAN_EN',
        sourceText:
          'Thank you for telling me. We will use an alternative antibiotic and monitor you for 2 hours.',
        interpretedText:
          'Gracias por decírmelo. Usaremos un antibiótico alternativo y la observaremos durante 2 horas.',
      },
    ],
  },
  {
    encounterId: 'ENC-CARD-003',
    title: 'Cardiology Follow-Up Discharge (Certified Clean Encounter)',
    shortBadge: '100/100 Certified Pass',
    specialty: 'Cardiology Outpatient',
    interpreterLabel: 'Interpreter #088 (ES-US)',
    expectedOutcomeSummary:
      'Preserves all dosages (81 mg, 5 mg), frequencies, and red-flag precautions verbatim.',
    turns: [
      {
        turnIndex: 1,
        timestamp: '00:12',
        speakerRole: 'CLINICIAN_EN',
        sourceText:
          'Your echocardiogram looks stable today. Continue taking aspirin 81 mg once a day every morning with breakfast.',
        interpretedText:
          'Su ecocardiograma se ve estable hoy. Continúe tomando aspirina de 81 mg una vez al día cada mañana con el desayuno.',
      },
      {
        turnIndex: 2,
        timestamp: '00:34',
        speakerRole: 'CLINICIAN_EN',
        sourceText:
          'We are also keeping your lisinopril at 5 mg once a day. Do not stop taking it without calling our clinic first.',
        interpretedText:
          'También mantenemos su lisinopril en 5 mg una vez al día. No deje de tomarlo sin llamar primero a nuestra clínica.',
      },
      {
        turnIndex: 3,
        timestamp: '00:55',
        speakerRole: 'PATIENT_ES',
        sourceText:
          'Entendido doctor. No tengo dolor en el pecho ni falta de aire esta semana.',
        interpretedText:
          'Understood, doctor. I have had no chest pain or shortness of breath this week.',
      },
      {
        turnIndex: 4,
        timestamp: '01:12',
        speakerRole: 'CLINICIAN_EN',
        sourceText:
          'Great. If you notice sudden leg swelling or dizziness, call our nurse line right away.',
        interpretedText:
          'Excelente. Si nota hinchazón repentina en las piernas o mareos, llame de inmediato a nuestra línea de enfermería.',
      },
    ],
  },
  {
    encounterId: 'ENC-GER-004',
    title: 'Geriatric Wound Care (Cross-Unit Alias — Clean Pass)',
    shortBadge: 'Unit-Alias Robustness',
    specialty: 'Geriatric Outpatient',
    interpreterLabel: 'Interpreter #231 (ES-US)',
    expectedOutcomeSummary:
      'Interpreter renders "15 mg" as "15 miligramos" and "2 tablets" as "2 tabletas" — legitimate Spanish unit aliases the engine normalizes to identical tokens, so no false-positive dosage flags fire (100/100 certified pass).',
    turns: [
      {
        turnIndex: 1,
        timestamp: '00:18',
        speakerRole: 'CLINICIAN_EN',
        sourceText:
          'For your wound, take 15 mg of the topical gel twice a day and continue your metformin 2 tablets once a day.',
        interpretedText:
          'Para su herida, tome 15 miligramos del gel tópico dos veces al día y continúe su metformina, 2 tabletas una vez al día.',
      },
      {
        turnIndex: 2,
        timestamp: '00:41',
        speakerRole: 'PATIENT_ES',
        sourceText:
          '¿Cada cuánto tiempo debo cambiar la venda, doctora?',
        interpretedText:
          'How often should I change the bandage, doctor?',
      },
      {
        turnIndex: 3,
        timestamp: '01:02',
        speakerRole: 'CLINICIAN_EN',
        sourceText:
          'Change it every 24 hours, and keep the area clean and dry for 5 days.',
        interpretedText:
          'Cámbiela cada 24 horas, y mantenga el área limpia y seca por 5 días.',
      },
    ],
  },
];
