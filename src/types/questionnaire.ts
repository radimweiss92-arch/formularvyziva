export type QuestionInputType = 'single' | 'multi';

export interface QuestionOption {
  value: string;
  label: string;
}

export interface QuestionConfig {
  id: string;
  number: number;
  stepId: string;
  title: string;
  type: QuestionInputType;
  options: QuestionOption[];
  helperNote?: string;
  exclusiveValues?: string[];
  maxRecommended?: number;
  hasConditionalTextOnValue?: string;
  conditionalTextPlaceholder?: string;
  conditionalTextNote?: string;
}

export interface StepConfig {
  id: string;
  indexLabel: string;
  title: string;
  subtitle: string;
}

export type AnswerValue = string | string[];

export interface QuestionnaireAnswers {
  [questionId: string]: AnswerValue | undefined;
  q18_note?: string;
  horseName?: string;
}

export type FeedForm = 'granule' | 'musli' | 'mash' | 'balancer';
export type EnergyLevel = 'low' | 'medium' | 'high';

export interface FeedProduct {
  id: string;
  shoptetCode: string;
  shoptetPriceId?: string;
  brand: string;
  name: string;
  nonGmo?: boolean;
  categoryId: string;
  form: FeedForm;
  energyLevel: EnergyLevel;
  starchPct: number;
  sugarPct: number;
  proteinPct: number;
  fiberPct: number;
  digestibleEnergyMj: number;
  grainFree: boolean;
  soakable: boolean;
  suitableForUlcers: boolean;
  suitableForMetabolic: boolean;
  suitableForSenior: boolean;
  suitableForYoung: boolean;
  suitableForBreeding: boolean;
  suitableForMuscle: boolean;
  suitableForCalmEnergy: boolean;
  inStock: boolean;
  priceCzk: number;
  packageWeightKg: number;
  imageUrl: string;
  shortDescription: string;
  dosagePer100KgGrams: number;
  urlSlug: string;
  targetGoals: string[];
}

export interface FeedCategory {
  id: string;
  name: string;
  description: string;
  urlSlug: string;
}

export type RuleActionType = 'exclude' | 'boost' | 'require_consult';

export interface EvaluationRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  priority: number;
  action: RuleActionType;
  triggerQuestionId: string;
  triggerValues: string[];
  targetCondition:
    | 'high_starch_sugar_over_10'
    | 'contains_grain'
    | 'not_soakable'
    | 'high_energy_feed'
    | 'not_ulcer_safe'
    | 'prefer_balancer_low_energy'
    | 'prefer_mash_digestive'
    | 'prefer_senior'
    | 'prefer_young'
    | 'prefer_breeding'
    | 'prefer_muscle'
    | 'prefer_sport_energy'
    | 'require_specialist_consult';
  rationaleText: string;
}

export interface ConflictWarning {
  id: string;
  title: string;
  description: string;
  severity: 'conflict' | 'safety';
}

export interface ProductRecommendation {
  product: FeedProduct;
  score: number;
  reasons: string[];
  dosageNote: string | null;
}

export interface ExcludedProductRecord {
  productName: string;
  reason: string;
}

export interface EvaluationOutcome {
  status: 'recommended' | 'consult_required';
  recommendations: ProductRecommendation[];
  alternativeCategory: FeedCategory | null;
  categoryReason: string | null;
  warnings: ConflictWarning[];
  safetyNotes: string[];
  excludedLog: ExcludedProductRecord[];
  canShowDosage: boolean;
  dosageBlockedReason: string | null;
  profileHighlights: string[];
  evaluatedAt: string;
}

export interface LeadRecord {
  id: string;
  type: 'email_summary' | 'consultation_request';
  email: string;
  name?: string;
  phone?: string;
  note?: string;
  createdAt: string;
  profileHighlights: string[];
  recommendedProducts: string[];
}
