import {
  ConflictWarning,
  EvaluationOutcome,
  EvaluationRule,
  ExcludedProductRecord,
  FeedCategory,
  FeedProduct,
  ProductRecommendation,
  QuestionConfig,
  QuestionnaireAnswers,
} from '../types/questionnaire';

function asArray(val: string | string[] | undefined): string[] {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
}

function asSingle(val: string | string[] | undefined): string | undefined {
  if (!val) return undefined;
  return Array.isArray(val) ? val[0] : val;
}

function estimateWeightKg(q3Value?: string): number | null {
  switch (q3Value) {
    case 'do_200':
      return 175;
    case '201_350':
      return 275;
    case '351_450':
      return 400;
    case '451_550':
      return 525;
    case '551_650':
      return 600;
    case '651_750':
      return 700;
    case 'nad_750':
      return 800;
    default:
      return null;
  }
}

export function detectConflicts(answers: QuestionnaireAnswers): ConflictWarning[] {
  const conflicts: ConflictWarning[] = [];
  const q2 = asSingle(answers.q2);
  const q4 = asSingle(answers.q4);
  const q5 = asSingle(answers.q5);
  const q6 = asSingle(answers.q6);
  const q7 = asSingle(answers.q7);
  const q16 = asArray(answers.q16);
  const q17 = asArray(answers.q17);
  const q18 = asSingle(answers.q18);
  const q19 = asArray(answers.q19);

  if (q19.includes('zvyseni_hmotnosti') && q19.includes('redukce_hmotnosti')) {
    conflicts.push({
      id: 'conflict-weight-goals',
      title: 'Rozporné cíle výživy (zvýšení i redukce hmotnosti)',
      description: 'Zvolili jste současně zvýšení i redukci hmotnosti. Upravte prosím hlavní cíl výživy v kroku 05.',
      severity: 'conflict',
    });
  }

  if ((q5 === 'vyrazne_hubeny' || q5 === 'mirne_hubeny') && q19.includes('redukce_hmotnosti')) {
    conflicts.push({
      id: 'conflict-thin-reduce',
      title: 'Rozpor mezi tělesnou kondicí a cílem redukce hmotnosti',
      description: 'Kůň je označen jako hubený, ale cílem je redukce hmotnosti. Ověřte správnost zadání v krocích 02 a 05.',
      severity: 'conflict',
    });
  }

  if (q5 === 'vyrazna_nadvaha' && q19.includes('zvyseni_hmotnosti')) {
    conflicts.push({
      id: 'conflict-overweight-gain',
      title: 'Rozpor mezi výraznou nadváhou a cílem přibírání',
      description: 'U koně s výraznou nadváhou není vhodné cílit na zvýšení tělesné hmotnosti.',
      severity: 'conflict',
    });
  }

  if ((q2 === '16_20' || q2 === '21_plus') && q7 === 'mlady_bez_prace') {
    conflicts.push({
      id: 'conflict-age-work',
      title: 'Nesoulad věku koně a pracovní zátěže',
      description: 'U koně staršího 16 let je zvolena pracovní zátěž „Mladý kůň ve vývoji bez práce“.',
      severity: 'conflict',
    });
  }

  if (q2 === 'do_1' && (q7 === 'stredni' || q7 === 'vysoka' || q7 === 'velmi_vysoka')) {
    conflicts.push({
      id: 'conflict-foal-heavy-work',
      title: 'Neslučitelný věk a intenzivní zátěž',
      description: 'Hříbě do 1 roku nemůže mít střední až vrcholovou pracovní zátěž.',
      severity: 'conflict',
    });
  }

  if ((q4 === 'valach' || q4 === 'hrebec') && q19.includes('brezost_laktace')) {
    conflicts.push({
      id: 'conflict-sex-breeding',
      title: 'Nesoulad pohlaví a cíle výživy',
      description: 'U valacha či hřebce nelze zvolit cíl „Výživu v březosti / laktaci“.',
      severity: 'conflict',
    });
  }

  if ((q2 === 'do_1' || q2 === '1_3') && q19.includes('vyziva_seniora')) {
    conflicts.push({
      id: 'conflict-young-senior',
      title: 'Nesoulad věku koně a cíle výživa seniora',
      description: 'U mladého koně do 3 let je zvolena podpora pro seniora.',
      severity: 'conflict',
    });
  }

  if (q6 === 'snadno_pribira' && q5 === 'vyrazne_hubeny') {
    conflicts.push({
      id: 'conflict-easy-keeper-very-thin',
      title: 'Neobvyklá kombinace kondice a udržování hmotnosti',
      description: 'Kůň je výrazně hubený, ale zároveň snadno přibírá. Pokud hubne i přes dostatek krmiva, je vhodné veterinární vyšetření.',
      severity: 'safety',
    });
  }

  if (q16.includes('koliky')) {
    conflicts.push({
      id: 'safety-colic-history',
      title: 'Koliky v anamnéze vyžadují zvýšenou opatrnost',
      description: 'Při jakýchkoli akutních příznacích koliky ihned kontaktujte veterinárního lékaře. Změnu krmiva zavádějte postupně po konzultaci.',
      severity: 'safety',
    });
  }

  if (q17.includes('jina_vet_dieta')) {
    conflicts.push({
      id: 'safety-vet-diet',
      title: 'Předepsaná nespecifikovaná veterinární dieta',
      description: 'U předepsané veterinární diety nelze bezpečně vybrat univerzální produkt bez ověření diagnózy odborníkem.',
      severity: 'safety',
    });
  }

  if (q18 === 'ano') {
    conflicts.push({
      id: 'safety-unknown-supplements',
      title: 'Souběh s doplňky stravy nebo léčivy',
      description: 'Neznámé přípravky či léky nelze automaticky považovat za bezpečné v kombinaci s doporučeným krmivem.',
      severity: 'safety',
    });
  }

  return conflicts;
}

export function getOptionLabel(questions: QuestionConfig[], qId: string, value?: string): string {
  if (!value) return '';
  const q = questions.find((item) => item.id === qId);
  return q?.options.find((o) => o.value === value)?.label ?? value;
}

export function evaluateQuestionnaire(
  answers: QuestionnaireAnswers,
  products: FeedProduct[],
  categories: FeedCategory[],
  rules: EvaluationRule[],
  questions: QuestionConfig[]
): EvaluationOutcome {
  const q1 = asSingle(answers.q1);
  const q2 = asSingle(answers.q2);
  const q3 = asSingle(answers.q3);
  const q4 = asSingle(answers.q4);
  const q5 = asSingle(answers.q5);
  const q6 = asSingle(answers.q6);
  const q7 = asSingle(answers.q7);
  const q10 = asSingle(answers.q10);
  const q11 = asSingle(answers.q11);
  const q16 = asArray(answers.q16);
  const q17 = asArray(answers.q17);
  const q18 = asSingle(answers.q18);
  const q19 = asArray(answers.q19);
  const q20 = asSingle(answers.q20);
  const q21 = asSingle(answers.q21);

  const profileHighlights: string[] = [];
  if (q1 && q1 !== 'nevim') profileHighlights.push(getOptionLabel(questions, 'q1', q1));
  if (q2) profileHighlights.push(getOptionLabel(questions, 'q2', q2));
  if (q3 && q3 !== 'nevim') profileHighlights.push(getOptionLabel(questions, 'q3', q3));
  if (q5 && q5 !== 'nedokazu_posoudit') profileHighlights.push(getOptionLabel(questions, 'q5', q5).toLowerCase());
  if (q7) profileHighlights.push(getOptionLabel(questions, 'q7', q7).toLowerCase());

  const warnings = detectConflicts(answers);
  const safetyNotes: string[] = [];
  const excludedLog: ExcludedProductRecord[] = [];

  const hasSeriousConflict = warnings.some((w) => w.severity === 'conflict');

  // Check rules that force specialist consultation
  let requireConsult = false;
  for (const rule of rules.filter((r) => r.enabled && r.action === 'require_consult')) {
    const triggerAns = asArray(answers[rule.triggerQuestionId]);
    if (rule.triggerValues.some((v) => triggerAns.includes(v))) {
      requireConsult = true;
      safetyNotes.push(rule.rationaleText);
    }
  }

  if (q17.includes('jina_vet_dieta')) {
    requireConsult = true;
    safetyNotes.push('Kůň má předepsanou jinou veterinární dietu — výběr konkrétního krmiva doporučujeme konzultovat.');
  }

  if (q18 === 'ano') {
    const noteText = answers.q18_note?.trim();
    if (!noteText) {
      requireConsult = true;
      safetyNotes.push('Uvedli jste podávání doplňků nebo léčiv bez specifikace názvu — doporučujeme individuální kontrolu složení.');
    } else {
      safetyNotes.push(`Zadané přípravky/léčiva (${noteText}) je nutné před nasazením nového krmiva ověřit z hlediska duplicity živin nebo interakcí.`);
      // If text mentions clear veterinary medication keywords, require consult
      if (/lék|léčiv|prascend|omeprazol|gastrogard|bute|fenylbutazon|kortikoid|antibiot/i.test(noteText)) {
        requireConsult = true;
      }
    }
  }

  if (q16.includes('nevim')) {
    safetyNotes.push('Zdravotní stav nebyl upřesněn („Nevím“) — doporučení proto vychází ze šetrnějších variant, při nejistotě využijte konzultaci.');
  }

  if (hasSeriousConflict) {
    requireConsult = true;
    safetyNotes.push('V dotazníku se vyskytují vzájemně rozporné odpovědi. Opravte je prosím nebo využijte individuální konzultaci.');
  }

  // Mandatory filtering & exclusion rules (Health always precedes goals & preferences!)
  const eligibleProducts: FeedProduct[] = [];

  for (const product of products) {
    if (!product.inStock) {
      excludedLog.push({
        productName: product.name,
        reason: 'Produkt je aktuálně vyprodán v katalogu Shoptetu.',
      });
      continue;
    }

    let excludedReason: string | null = null;

    // Evaluate dynamic exclusion rules
    for (const rule of rules.filter((r) => r.enabled && r.action === 'exclude').sort((a, b) => b.priority - a.priority)) {
      const triggerAns = asArray(answers[rule.triggerQuestionId]);
      const matched = rule.triggerValues.some((v) => triggerAns.includes(v));
      if (!matched) continue;

      const totalNSC = product.starchPct + product.sugarPct;

      switch (rule.targetCondition) {
        case 'high_starch_sugar_over_10':
          if (totalNSC > 10) excludedReason = rule.rationaleText;
          break;
        case 'contains_grain':
          if (!product.grainFree) excludedReason = rule.rationaleText;
          break;
        case 'not_soakable':
          if (!product.soakable) excludedReason = rule.rationaleText;
          break;
        case 'high_energy_feed':
          if (product.energyLevel === 'high' || product.energyLevel === 'medium') excludedReason = rule.rationaleText;
          break;
        case 'not_ulcer_safe':
          if (!product.suitableForUlcers) excludedReason = rule.rationaleText;
          break;
      }

      if (excludedReason) break;
    }

    // Additional hard safety constraints from Q17 / Q6 / Q19
    if (!excludedReason && q17.includes('nizka_energie') && product.energyLevel !== 'low') {
      excludedReason = 'Požadován nízký energetický příjem — středně a vysoce energetická krmiva byla vyřazena.';
    }
    if (!excludedReason && q17.includes('k_namaceni') && !product.soakable) {
      excludedReason = 'Požadováno krmivo vhodné k namáčení.';
    }
    if (!excludedReason && q6 === 'snadno_pribira' && product.energyLevel === 'high') {
      excludedReason = 'Kůň snadno přibírá — vysokoenergetická krmiva nejsou vhodná.';
    }
    if (!excludedReason && q19.includes('redukce_hmotnosti') && product.energyLevel !== 'low') {
      excludedReason = 'Cílem je redukce hmotnosti — energeticky hutnější krmiva byla vyloučena.';
    }

    // Young horse safety: do not recommend non-young high-starch or adult balancer when under 1 year
    if (!excludedReason && q2 === 'do_1' && !product.suitableForYoung) {
      excludedReason = 'Pro hříbě do 1 roku jsou vhodná pouze krmiva speciálně vyvážená pro růst a vývoj.';
    }

    if (excludedReason) {
      excludedLog.push({ productName: product.name, reason: excludedReason });
    } else {
      eligibleProducts.push(product);
    }
  }

  // Score eligible products
  const scored: ProductRecommendation[] = eligibleProducts.map((product) => {
    let score = 10;
    const reasons: string[] = [];

    const wantsLowEnergy =
      q5 === 'mirna_nadvaha' ||
      q5 === 'vyrazna_nadvaha' ||
      q6 === 'snadno_pribira' ||
      q17.includes('nizka_energie') ||
      q19.includes('redukce_hmotnosti');

    const wantsGain =
      q5 === 'vyrazne_hubeny' ||
      q5 === 'mirne_hubeny' ||
      q6 === 'obtizne_pribira' ||
      q19.includes('zvyseni_hmotnosti');

    // Energy matching
    if (wantsLowEnergy) {
      if (product.energyLevel === 'low') {
        score += 32;
        if (product.form === 'balancer') {
          score += 18;
          reasons.push('Koncentrovaný balancer doplní vitaminy a minerály bez zbytečných kalorií.');
        } else {
          reasons.push('Nízký obsah energie a sacharidů podporuje udržení zdravé hmotnosti.');
        }
      }
    } else if (wantsGain) {
      if (product.energyLevel === 'high') score += 26;
      if (product.energyLevel === 'medium') score += 20;
      if (product.energyLevel !== 'low') {
        reasons.push('Vyšší stravitelná energie napomáhá bezpečnému nabírání kondice.');
      }
    } else {
      // Maintenance
      if (q7 === 'lehka' || q7 === 'bez_prace') {
        if (product.energyLevel === 'low') {
          score += 22;
          reasons.push('Vhodný profil pro koně v lehké či rekreační zátěži bez rizika překrmení.');
        }
      } else if (q7 === 'stredni') {
        if (product.energyLevel === 'medium') {
          score += 24;
          reasons.push('Odpovídá energetickým nárokům pravidelného středního tréninku.');
        }
      } else if (q7 === 'vysoka' || q7 === 'velmi_vysoka') {
        if (product.energyLevel === 'high') {
          score += 28;
          reasons.push('Dodává potřebnou energii a bílkoviny pro intenzivní sportovní zátěž.');
        }
      }
    }

    // Apply boost rules
    for (const rule of rules.filter((r) => r.enabled && r.action === 'boost')) {
      const triggerAns = asArray(answers[rule.triggerQuestionId]);
      if (!rule.triggerValues.some((v) => triggerAns.includes(v))) continue;

      if (rule.targetCondition === 'prefer_balancer_low_energy' && product.form === 'balancer') {
        score += 14;
      }
      if (rule.targetCondition === 'prefer_mash_digestive' && (product.form === 'mash' || product.suitableForUlcers)) {
        score += 18;
        reasons.push('Šetrné vlákninové složení podporuje citlivé trávení a žaludek.');
      }
      if (rule.targetCondition === 'prefer_senior' && product.suitableForSenior) {
        score += 16;
        reasons.push('Receptura zohledňuje vyšší věk a dobrou stravitelnost živin.');
      }
    }

    // Goal matches (Q19)
    for (const goal of q19) {
      if (product.targetGoals.includes(goal)) {
        score += 12;
      }
    }

    if (q19.includes('budovani_svalu') && product.suitableForMuscle) {
      score += 15;
      reasons.push('Vyšší obsah kvalitních bílkovin a aminokyselin podporuje budování svalové hmoty.');
    }

    if (q19.includes('klidnejsi_energie') && product.suitableForCalmEnergy) {
      score += 12;
      reasons.push('Zdroj energie převážně z vlákniny a olejů nezvyšuje nervozitu.');
    }

    if ((q2 === '16_20' || q2 === '21_plus' || q19.includes('vyziva_seniora')) && product.suitableForSenior) {
      score += 12;
    }

    if ((q2 === 'do_1' || q2 === '1_3' || q19.includes('rust_mladeho')) && product.suitableForYoung) {
      score += 22;
      reasons.push('Vyvážený poměr vápníku, fosforu a stopových prvků pro zdravý růst.');
    }

    if ((q4 === 'brezi_klisna' || q4 === 'kojici_klisna' || q19.includes('brezost_laktace')) && product.suitableForBreeding) {
      score += 22;
      reasons.push('Kryje zvýšenou potřebu bílkovin a minerálů v období březosti či laktace.');
    }

    // Form preference (Q20) — subordinate to health
    if (q20 && q20 !== 'bez_preference') {
      if (product.form === q20) {
        score += 10;
      } else if (q20 === 'granule' && product.form === 'balancer') {
        score += 5; // balancers are pelleted
      }
    }

    // Recommendation type preference (Q21)
    if (q21 === 'balancer_mineralni' && product.form === 'balancer') {
      score += 16;
    } else if (q21 === 'hlavni_doplnkove' && product.form !== 'balancer') {
      score += 8;
    }

    // Only roughage currently -> balancer is ideal if not needing high weight gain
    if (asArray(answers.q13).includes('pouze_objemne') && wantsLowEnergy && product.id === 'voermeesters-daily-balance') {
      score += 12;
    }

    // Ensure at least one clean reason
    if (reasons.length === 0) {
      reasons.push(product.shortDescription);
    }

    // Dosage calculation ONLY when verified & sufficient data (Q3 weight known & Q11 intake known)
    const weightKg = estimateWeightKg(q3);
    const hasRoughageData = Boolean(q11 && q11 !== 'neomezene_nevim') || q10 === 'neomezeny';
    const canComputeProductDosage = !requireConsult && weightKg !== null && hasRoughageData && q18 !== 'ano';

    let dosageNote: string | null = null;
    if (canComputeProductDosage && weightKg) {
      const totalGrams = Math.round((weightKg / 100) * product.dosagePer100KgGrams);
      const minGrams = Math.round(totalGrams * 0.85);
      const maxGrams = Math.round(totalGrams * 1.1);
      if (maxGrams >= 1000) {
        dosageNote = `Orientační dávka pro ${weightKg} kg: ${(minGrams / 1000).toFixed(1)}–${(maxGrams / 1000).toFixed(1)} kg denně k objemnému krmivu.`;
      } else {
        dosageNote = `Orientační dávka pro ${weightKg} kg: ${minGrams}–${maxGrams} g denně.`;
      }
    }

    return {
      product,
      score,
      reasons: Array.from(new Set(reasons)).slice(0, 2),
      dosageNote,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const topRecommendations = scored.slice(0, 3);

  // Determine alternative category
  const wantsBalancerCategory =
    q5 === 'mirna_nadvaha' ||
    q5 === 'vyrazna_nadvaha' ||
    q6 === 'snadno_pribira' ||
    q21 === 'balancer_mineralni' ||
    q17.includes('nizka_energie');

  let alternativeCategory = categories[0] ?? null;
  let categoryReason: string | null = null;

  if (q16.includes('ems') || q16.includes('ppid') || q16.includes('schvaceni') || q17.includes('nizky_skrob_cukr')) {
    alternativeCategory = categories.find((c) => c.id === 'nizky_skrob') ?? categories[0];
    categoryReason = 'Kategorie s kontrolovaným obsahem cukrů a škrobu pro metabolicky citlivé koně.';
  } else if (q16.includes('zaludecni_vredy') || q16.includes('zuby') || q19.includes('traveni_zaludek')) {
    alternativeCategory = categories.find((c) => c.id === 'vlaknina_mash') ?? categories[0];
    categoryReason = 'Šetrná vlákninová krmiva a mashe pro podporu trávení nebo snadné rozmočení.';
  } else if (wantsBalancerCategory) {
    alternativeCategory = categories.find((c) => c.id === 'balancery') ?? categories[0];
    categoryReason = 'Kategorie pro případy, kdy je potřeba doplnit živiny bez zbytečného navýšení energetického příjmu.';
  } else if (q2 === '16_20' || q2 === '21_plus' || q2 === 'do_1' || q2 === '1_3') {
    alternativeCategory = categories.find((c) => c.id === 'seniori_chov') ?? categories[0];
    categoryReason = 'Krmiva přizpůsobená specifickým nárokům věkové kategorie vašeho koně.';
  } else {
    alternativeCategory = categories.find((c) => c.id === 'sport_kondice') ?? categories[0];
    categoryReason = 'Vyvážená krmiva pro udržení pracovní kondice a regeneraci.';
  }

  // Determine dosage eligibility globally
  const weightKnown = Boolean(q3 && q3 !== 'nevim');
  const roughageKnown = Boolean((q11 && q11 !== 'neomezene_nevim') || q10 === 'neomezeny');
  let dosageBlockedReason: string | null = null;
  if (requireConsult) {
    dosageBlockedReason = 'Konkrétní dávkování není zobrazeno z důvodu bezpečnostních omezení nebo nutnosti individuální konzultace.';
  } else if (!weightKnown || !roughageKnown) {
    dosageBlockedReason = 'Pro výpočet přesné denní dávky v gramech chybí údaj o hmotnosti koně nebo denním příjmu sena.';
  } else if (q18 === 'ano') {
    dosageBlockedReason = 'Při současném podávání doplňků nebo léčiv ověřte výslednou denní dávku s výživovým poradcem.';
  }

  const finalStatus = requireConsult || topRecommendations.length === 0 ? 'consult_required' : 'recommended';

  if (topRecommendations.length === 0 && !requireConsult) {
    safetyNotes.push('Pro zadanou kombinaci omezení a aktuální skladové dostupnosti nebyl nalezen žádný vyhovující produkt.');
  }

  return {
    status: finalStatus,
    recommendations: finalStatus === 'recommended' ? topRecommendations : topRecommendations.slice(0, 1),
    alternativeCategory,
    categoryReason,
    warnings,
    safetyNotes,
    excludedLog,
    canShowDosage: finalStatus === 'recommended' && dosageBlockedReason === null,
    dosageBlockedReason,
    profileHighlights,
    evaluatedAt: new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }),
  };
}
