import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Dumbbell,
  Heart,
  Leaf,
  Scale,
  ShieldCheck,
  Smile,
  Stethoscope,
  WheatOff,
  X,
  Zap,
} from 'lucide-react';
import {
  ConflictWarning,
  EvaluationOutcome,
  EvaluationRule,
  FeedCategory,
  FeedProduct,
  LeadRecord,
  QuestionConfig,
  QuestionnaireAnswers,
  StepConfig,
} from '../types/questionnaire';
import { HorsePassportCard } from './HorsePassportCard';
import { ResultSection } from './ResultSection';

interface QuestionnaireViewProps {
  embedMode: boolean;
  steps: StepConfig[];
  questions: QuestionConfig[];
  products: FeedProduct[];
  rules: EvaluationRule[];
  answers: QuestionnaireAnswers;
  currentStepIndex: number;
  outcome: EvaluationOutcome | null;
  liveConflicts: ConflictWarning[];
  onStepChange: (idx: number) => void;
  onSelectSingle: (questionId: string, value: string) => void;
  onToggleMulti: (questionId: string, value: string, exclusiveValues?: string[]) => void;
  onUpdateQ18Note: (text: string) => void;
  onUpdateHorseName: (name: string) => void;
  onEvaluate: () => void;
  onLoadSample: () => void;
  onApplyPreset: (presetAnswers: QuestionnaireAnswers, targetStepIndex?: number) => void;
  onResetAll: () => void;
  onInspectProduct: (product: FeedProduct) => void;
  onInspectCategory: (category: FeedCategory) => void;
  onAddToCart: (product: FeedProduct, amount: number) => void;
  addedProductId: string | null;
  onSaveLead: (lead: Omit<LeadRecord, 'id' | 'createdAt'>) => void;
}

const BCS_OPTIONS: {
  value: string;
  score: string;
  label: string;
  hint: string;
  ribOpacity: number;
  bellyOffset: number;
}[] = [
  { value: 'vyrazne_hubeny', score: '1/5', label: 'Výrazně hubený', hint: 'Výrazná žebra a hřbet', ribOpacity: 0.75, bellyOffset: -3 },
  { value: 'mirne_hubeny', score: '2/5', label: 'Mírně hubený', hint: 'Žebra lehce znatelná', ribOpacity: 0.4, bellyOffset: -1.5 },
  { value: 'optimalni', score: '3/5', label: 'Optimální kondice', hint: 'Ideální osvalení a linie', ribOpacity: 0, bellyOffset: 0 },
  { value: 'mirna_nadvaha', score: '4/5', label: 'Mírná nadváha', hint: 'Měkčí hřeben krku', ribOpacity: 0, bellyOffset: 2.5 },
  { value: 'vyrazna_nadvaha', score: '5/5', label: 'Výrazná nadváha', hint: 'Výrazný tuk i u ocasu', ribOpacity: 0, bellyOffset: 4.5 },
];

const WORKLOAD_LEVELS: Record<string, number> = {
  bez_prace: 1,
  mlady_bez_prace: 1,
  lehka: 2,
  stredni: 3,
  vysoka: 4,
  velmi_vysoka: 5,
};

const WEIGHT_LEVELS: Record<string, number> = {
  do_200: 1,
  '201_350': 2,
  '351_450': 3,
  '451_550': 3,
  '551_650': 4,
  '651_750': 5,
  nad_750: 5,
};

const FORM_HINTS: Record<string, string> = {
  granule: 'Klasické lisované granule se snadným dávkováním',
  musli: 'Chutná strukturovaná směs pro delší žvýkání',
  mash: 'Teplá či vlhká kaše šetrná k žaludku a zubům',
  bez_preference: 'Vybereme nejvhodnější formu podle potřeby',
};

const HEALTH_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  bez_obtizi: Check,
  zaludecni_vredy: ShieldCheck,
  citlive_traveni: Droplets,
  koliky: AlertTriangle,
  ems: Scale,
  ppid: Activity,
  schvaceni: WheatOff,
  zuby: Smile,
  koze_alergie: Leaf,
  jatra_ledviny: Stethoscope,
};

const GOAL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  udrzeni_kondice: Check,
  zvyseni_hmotnosti: Scale,
  redukce_hmotnosti: Leaf,
  budovani_svalu: Dumbbell,
  vykon_vytrvalost: Zap,
  klidnejsi_energie: Smile,
  traveni_zaludek: ShieldCheck,
  srst_kopyta: Award,
  vyziva_seniora: Heart,
  rust_mladeho: Activity,
  brezost_laktace: Heart,
  vitaminy_mineraly: Droplets,
};

const QUICK_ARCHETYPES: {
  id: string;
  title: string;
  subtitle: string;
  targetStepIndex: number;
  icon: React.ComponentType<{ className?: string }>;
  answers: QuestionnaireAnswers;
}[] = [
  {
    id: 'rekreace',
    title: 'Rekreace & pastva',
    subtitle: 'Lehká zátěž, udržení kondice',
    targetStepIndex: 2,
    icon: Leaf,
    answers: {
      q1: 'teplokrevnik',
      q2: '8_15',
      q3: '451_550',
      q5: 'optimalni',
      q6: 'snadno_pribira',
      q7: 'lehka',
      q8: ['rekreace'],
      q19: ['udrzeni_kondice', 'vitaminy_mineraly'],
    },
  },
  {
    id: 'sport',
    title: 'Sport & svaly',
    subtitle: 'Pravidelný až vysoký trénink',
    targetStepIndex: 2,
    icon: Zap,
    answers: {
      q1: 'teplokrevnik',
      q2: '8_15',
      q3: '551_650',
      q5: 'optimalni',
      q7: 'vysoka',
      q8: ['parkur'],
      q19: ['vykon_vytrvalost', 'budovani_svalu'],
    },
  },
  {
    id: 'gastro',
    title: 'Citlivý žaludek / EMS',
    subtitle: 'Nízký cukr a škrob, bez obilovin',
    targetStepIndex: 3,
    icon: ShieldCheck,
    answers: {
      q1: 'pony',
      q2: '8_15',
      q3: '201_350',
      q5: 'mirna_nadvaha',
      q7: 'lehka',
      q16: ['zaludecni_vredy'],
      q17: ['nizky_skrob_cukr', 'bez_obilovin'],
      q19: ['traveni_zaludek'],
    },
  },
  {
    id: 'senior',
    title: 'Senior & přibrání',
    subtitle: 'Snadné žvýkání, šetrný mash',
    targetStepIndex: 3,
    icon: Heart,
    answers: {
      q1: 'teplokrevnik',
      q2: '21_plus',
      q3: '451_550',
      q5: 'mirne_hubeny',
      q6: 'obtizne_pribira',
      q7: 'bez_prace',
      q16: ['zuby'],
      q17: ['k_namaceni'],
      q19: ['vyziva_seniora', 'zvyseni_hmotnosti'],
      q20: 'mash',
    },
  },
];

export const QuestionnaireView: React.FC<QuestionnaireViewProps> = ({
  embedMode,
  steps,
  questions,
  products,
  rules,
  answers,
  currentStepIndex,
  outcome,
  liveConflicts,
  onStepChange,
  onSelectSingle,
  onToggleMulti,
  onUpdateQ18Note,
  onUpdateHorseName,
  onEvaluate,
  onLoadSample,
  onApplyPreset,
  onResetAll,
  onInspectProduct,
  onInspectCategory,
  onAddToCart,
  addedProductId,
  onSaveLead,
}) => {
  const [autoScrollNext, setAutoScrollNext] = useState(true);
  const [heroImgError, setHeroImgError] = useState(false);
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [spotlightPaused, setSpotlightPaused] = useState(false);
  const questionRefs = useRef<Record<string, HTMLElement | null>>({});

  const showcaseProducts = useMemo(() => {
    const preferredIds = [
      'voermeesters-daily-balance',
      'vente-red-fibre',
      'masters-spier-plus',
    ];
    const picked = preferredIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is FeedProduct => Boolean(p));
    return picked.length === 3 ? picked : products.slice(0, 3);
  }, [products]);

  useEffect(() => {
    if (embedMode || spotlightPaused || showcaseProducts.length <= 1) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setSpotlightIdx((prev) => (prev + 1) % showcaseProducts.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [embedMode, spotlightPaused, showcaseProducts.length]);

  const activeStep = steps[currentStepIndex] ?? steps[0];
  const stepQuestions = questions.filter((q) => q.stepId === activeStep.id);

  const isQuestionAnswered = (q: QuestionConfig): boolean => {
    const val = answers[q.id];
    if (Array.isArray(val)) return val.length > 0;
    return Boolean(val);
  };

  const totalAnswered = questions.filter(isQuestionAnswered).length;
  const stepAnsweredCount = (stepId: string) => {
    const qs = questions.filter((q) => q.stepId === stepId);
    const done = qs.filter(isQuestionAnswered).length;
    return { done, total: qs.length };
  };

  const activeStepStatus = stepAnsweredCount(activeStep.id);
  const isCurrentStepDone = activeStepStatus.done === activeStepStatus.total && activeStepStatus.total > 0;

  const scrollToForm = () => {
    document.getElementById('dotaznik-formular')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleEditAnswers = () => {
    onStepChange(0);
    scrollToForm();
  };

  const handleSingleClick = (qId: string, value: string, indexInStep: number) => {
    onSelectSingle(qId, value);
    if (autoScrollNext) {
      const nextQ = stepQuestions[indexInStep + 1];
      if (nextQ) {
        setTimeout(() => {
          questionRefs.current[nextQ.id]?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
        }, 140);
      }
    }
  };

  const horseDisplayName = answers.horseName?.trim();
  const spotlightLabels = ['Denní rovnováha bez GMO', 'Šetrné k žaludku a bez obilovin', 'Podpora svalové hmoty a výkonu'];
  const activeSpotlight = showcaseProducts[spotlightIdx] ?? showcaseProducts[0];

  return (
    <div className={embedMode ? 'py-5 bg-white' : 'pb-20'}>
      {/* Sophisticated Editorial Hero Split */}
      {!embedMode ? (
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Copy & Architectural Quick-Start Presets */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="space-y-3">
                <div className="text-xs font-mono tracking-wider uppercase text-[#E65D0E] font-semibold">
                  Výživová poradna · Saint Jan s.r.o.
                </div>
                <h1 className="font-display text-4xl sm:text-[46px] font-bold text-[#000100] tracking-tight leading-[1.08] [text-wrap:balance]">
                  Výživa koně sestavená{' '}
                  <span className="text-[#E65D0E]">přesně na míru</span>
                </h1>
                <p className="text-[15px] sm:text-base text-[#383838] leading-relaxed max-w-lg">
                  Během dvou minut zohledníme kondici, zátěž i zdravotní omezení vašeho koně a vybereme vhodné krmivo ze sortimentu VOERMEESTERS, MASTERS a VENTE.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={scrollToForm}
                  className="group inline-flex items-center gap-2 px-6 py-3 rounded-[6px] text-sm font-semibold text-white bg-[#E65D0E] hover:bg-[#EE8906] transition-colors cursor-pointer"
                >
                  <span>Sestavit krmný plán</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </button>
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="px-5 py-3 rounded-[6px] text-sm font-semibold text-[#000100] bg-white border border-[#E7DED9] hover:border-[#000100] transition-colors cursor-pointer"
                >
                  Ukázkový výsledek
                </button>
              </div>

              {/* Refined Quick-Start Archetype Rows */}
              <div className="pt-2 space-y-2.5 border-t border-[#E7DED9]">
                <div className="text-xs font-medium text-[#626262]">
                  Rychlý start podle zaměření koně
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {QUICK_ARCHETYPES.map((arch) => (
                    <button
                      key={arch.id}
                      type="button"
                      onClick={() => onApplyPreset(arch.answers, arch.targetStepIndex)}
                      className="group flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white border border-[#E7DED9] hover:border-[#000100] text-left transition-colors cursor-pointer"
                    >
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#000100] truncate">
                          {arch.title}
                        </span>
                        <span className="block text-[11px] text-[#626262] truncate mt-0.5">
                          {arch.subtitle}
                        </span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#8F6C59] group-hover:text-[#E65D0E] group-hover:translate-x-0.5 transition-all shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Full-Bleed Editorial Equine Photograph + Minimal Formula Bar */}
            <div className="lg:col-span-6">
              <div
                onMouseEnter={() => setSpotlightPaused(true)}
                onMouseLeave={() => setSpotlightPaused(false)}
                className="group relative h-full min-h-[380px] sm:min-h-[450px] rounded-2xl overflow-hidden border border-[#E7DED9] bg-[#242424] shadow-sm"
              >
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/hero_equestrian_editorial_1796043988321.jpg"
                    alt="Kůň v optimální kondici na ranní pastvě — výživová poradna krmeniprokone.cz"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-[#383838] to-[#1A1D1B] flex items-center justify-center p-8 text-center text-sm text-[#F5EBEA]">
                    Výživová poradna krmeniprokone.cz · VOERMEESTERS, MASTERS a VENTE
                  </div>
                )}

                {/* Measured scrim for crisp contrast on bottom bar */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none" />

                {/* Single Refined Interactive Formula Spotlight Bar */}
                {activeSpotlight && (
                  <div className="absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5 z-10">
                    <div className="rounded-xl bg-white/95 backdrop-blur-md border border-white/80 p-3 sm:p-3.5 shadow-lg flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onInspectProduct(activeSpotlight)}
                        className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer group/prod"
                      >
                        <div className="w-14 h-14 rounded-lg bg-white border border-[#E7DED9] p-1 shrink-0 overflow-hidden flex items-center justify-center">
                          <AnimatePresence mode="wait">
                            <motion.img
                              key={activeSpotlight.id}
                              src={activeSpotlight.imageUrl}
                              alt={activeSpotlight.name}
                              referrerPolicy="no-referrer"
                              initial={{ opacity: 0, scale: 0.94 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.94 }}
                              transition={{ duration: 0.18 }}
                              className="w-full h-full object-contain"
                            />
                          </AnimatePresence>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-medium text-[#E65D0E] truncate">
                            {spotlightLabels[spotlightIdx] ?? activeSpotlight.brand}
                          </div>
                          <div className="text-sm font-bold text-[#000100] group-hover/prod:text-[#E65D0E] transition-colors truncate">
                            {activeSpotlight.name}
                          </div>
                          <div className="text-xs font-mono text-[#626262] tabular-nums">
                            {activeSpotlight.priceCzk.toLocaleString('cs-CZ')} Kč · {activeSpotlight.packageWeightKg} kg
                          </div>
                        </div>
                      </button>

                      {/* Minimal Pager Controls */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="hidden sm:inline font-mono text-[11px] text-[#626262] tabular-nums mr-1">
                          {spotlightIdx + 1}/{showcaseProducts.length}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSpotlightIdx(
                              (prev) => (prev - 1 + showcaseProducts.length) % showcaseProducts.length
                            )
                          }
                          aria-label="Předchozí krmivo"
                          className="w-8 h-8 rounded-lg border border-[#E7DED9] bg-white hover:border-[#000100] text-[#000100] inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSpotlightIdx((prev) => (prev + 1) % showcaseProducts.length)
                          }
                          aria-label="Další krmivo"
                          className="w-8 h-8 rounded-lg border border-[#E7DED9] bg-white hover:border-[#000100] text-[#000100] inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="max-w-[1160px] mx-auto px-4 sm:px-6 pb-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E7DED9] pb-4">
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#000100]">
                Namíchejte koni krmivo na míru
              </h1>
              <p className="text-sm text-[#626262]">
                Sledujte živý profil koně vpravo — doporučené pytle pak jedním kliknutím přidáte do košíku.
              </p>
            </div>
            <button
              type="button"
              onClick={onLoadSample}
              className="text-xs font-semibold text-[#E65D0E] hover:text-[#EE8906] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ukázkový profil
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {QUICK_ARCHETYPES.map((arch) => {
              const Icon = arch.icon;
              return (
                <button
                  key={arch.id}
                  type="button"
                  onClick={() => onApplyPreset(arch.answers, arch.targetStepIndex)}
                  className="flex items-center gap-2 p-2.5 rounded-lg border border-[#E7DED9] hover:border-[#E65D0E] bg-[#FBF7F8] text-left transition-colors cursor-pointer"
                >
                  <Icon className="w-4 h-4 text-[#E65D0E] shrink-0" />
                  <span className="text-xs font-semibold text-[#000100] truncate">
                    {arch.title}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Interactive Workspace */}
      <section
        id="dotaznik-formular"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-2"
      >
        {/* 5-Stage Milestone Track */}
        <div className="mb-8 border-b border-[#E7DED9] pb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#626262] mb-3">
            <div className="flex items-center gap-3">
              <span>
                Fáze <span className="font-mono font-semibold text-[#000100] tabular-nums">{currentStepIndex + 1} / {steps.length}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Zodpovězeno {totalAnswered} z {questions.length}
              </span>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#626262] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoScrollNext}
                onChange={(e) => setAutoScrollNext(e.target.checked)}
                className="accent-[#E65D0E] rounded"
              />
              <span>Automatický posun na další otázku</span>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {steps.map((step, idx) => {
              const isActive = idx === currentStepIndex;
              const { done, total } = stepAnsweredCount(step.id);
              const isComplete = done === total && total > 0;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => onStepChange(idx)}
                  className={`relative text-left px-3.5 py-2.5 rounded-[10px] border transition-colors duration-150 cursor-pointer overflow-hidden ${
                    isActive
                      ? 'text-white border-[#000100]'
                      : isComplete
                      ? 'bg-[#E0F2E3]/60 text-[#000100] border-[#038439]/35 hover:border-[#038439]'
                      : 'bg-white text-[#626262] border-[#E7DED9] hover:border-[#8F6C59]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeStepBg"
                      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                      className="absolute inset-0 bg-[#000100] z-0"
                    />
                  )}
                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
                      <span className={isActive ? 'text-[#FFC28A]' : ''}>{step.indexLabel}</span>
                      <span className="inline-flex items-center gap-1">
                        {isComplete && !isActive && <Check className="w-3 h-3 text-[#038439]" />}
                        {done}/{total}
                      </span>
                    </div>
                    <div className="text-xs font-semibold truncate mt-0.5">
                      {step.title}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 12-Col Interactive Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 Cols */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-7"
              >
                {/* Step Heading */}
                <div className="space-y-1.5">
                  <div className="text-xs font-mono uppercase tracking-wider text-[#E65D0E] font-semibold">
                    {activeStep.indexLabel} · {activeStep.title}
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#000100]">
                    {horseDisplayName
                      ? `${activeStep.title} — ${horseDisplayName}`
                      : activeStep.title}
                  </h2>
                  <p className="text-sm text-[#626262]">
                    {activeStep.subtitle}
                  </p>
                </div>

                {/* Live Conflict Banner */}
                {liveConflicts.length > 0 && (
                  <div className="rounded-xl bg-[#FFF6EB] border border-[#FFC28A] p-4 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#000100]">
                      <AlertTriangle className="w-4 h-4 text-[#E65D0E] shrink-0" />
                      <span>Upozornění na zadané kombinace odpovědí</span>
                    </div>
                    <ul className="text-xs text-[#383838] space-y-1 pl-6 list-disc">
                      {liveConflicts.map((c) => (
                        <li key={c.id}>
                          <span className="font-semibold text-[#000100]">{c.title}:</span> {c.description}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Tactile Question Deck */}
                <div className="space-y-6">
                  {stepQuestions.map((q, qIdx) => {
                    const currentVal = answers[q.id];
                    const selectedArr = Array.isArray(currentVal)
                      ? currentVal
                      : currentVal
                      ? [currentVal]
                      : [];
                    const isAnswered = selectedArr.length > 0;
                    const overRecommended =
                      q.maxRecommended !== undefined && selectedArr.length > q.maxRecommended;

                    const isWeightQuestion = q.id === 'q3';
                    const isBcsQuestion = q.id === 'q5';
                    const isWorkloadQuestion = q.id === 'q7';
                    const isHealthQuestion = q.id === 'q16';
                    const isGoalQuestion = q.id === 'q19';
                    const isFormQuestion = q.id === 'q20';

                    const bcsOtherOpt = isBcsQuestion
                      ? q.options.find((o) => o.value === 'nedokazu_posoudit')
                      : undefined;

                    return (
                      <fieldset
                        key={q.id}
                        ref={(el) => {
                          questionRefs.current[q.id] = el;
                        }}
                        className={`rounded-2xl border p-5 sm:p-6 space-y-4 transition-colors ${
                          isAnswered
                            ? 'border-[#038439]/35 bg-white'
                            : 'border-[#E7DED9] bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <legend className="text-base sm:text-lg font-semibold text-[#000100]">
                              <span className="font-mono text-[#E65D0E] mr-1.5 tabular-nums">
                                {q.number}.
                              </span>
                              {q.title}
                            </legend>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#626262]">
                              <span>
                                {isBcsQuestion
                                  ? 'Vyberte na vizuální škále kondice'
                                  : q.type === 'single'
                                  ? 'Vyberte 1 možnost'
                                  : 'Můžete vybrat více možností'}
                              </span>
                              {q.maxRecommended && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className={overRecommended ? 'text-[#E65D0E] font-semibold' : ''}>
                                    Vybráno {selectedArr.length} z max. {q.maxRecommended}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          <span
                            className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${
                              isAnswered
                                ? 'bg-[#038439] border-[#038439] text-white'
                                : 'bg-[#FBF7F8] border-[#E7DED9] text-transparent'
                            }`}
                            aria-hidden="true"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          </span>
                        </div>

                        {/* Special Interactive 5-Score Visual Equine Silhouette Spectrum for Q5 */}
                        {isBcsQuestion ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                              {BCS_OPTIONS.map((bcs) => {
                                const isSelected = selectedArr.includes(bcs.value);
                                return (
                                  <motion.button
                                    key={bcs.value}
                                    type="button"
                                    whileHover={{ y: -2 }}
                                    whileTap={{ scale: 0.97 }}
                                    transition={{ duration: 0.12 }}
                                    onClick={() => handleSingleClick(q.id, bcs.value, qIdx)}
                                    aria-pressed={isSelected}
                                    className={`p-3 rounded-xl border text-center flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
                                      isSelected
                                        ? 'bg-[#FFF6EB] border-[#E65D0E] shadow-[0_0_0_1px_#E65D0E]'
                                        : 'bg-[#FBF7F8] border-[#E7DED9] hover:border-[#8F6C59]'
                                    }`}
                                  >
                                    <span className="font-mono text-[11px] font-bold text-[#E65D0E] tabular-nums">
                                      {bcs.score}
                                    </span>
                                    <svg
                                      viewBox="0 0 88 58"
                                      fill="none"
                                      className={`w-16 h-11 ${
                                        isSelected ? 'text-[#000100]' : 'text-[#8F6C59]'
                                      }`}
                                      aria-hidden="true"
                                    >
                                      <path
                                        d={`M20 ${40 + bcs.bellyOffset}L18 54H21L24 ${41 + bcs.bellyOffset}H41L44 54H47L46 ${40 + bcs.bellyOffset}C51 39 55 35 57 30L64 17L72 19L74 15L66 9L62 4L58 9C54 14 50 20 48 23C40 ${
                                          22 - bcs.bellyOffset * 0.25
                                        } 30 23 22 26C17 28 15 33 14 39L11 45H14L17 38L20 ${40 + bcs.bellyOffset}Z`}
                                        fill="currentColor"
                                        fillOpacity={isSelected ? 0.22 : 0.12}
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                        strokeLinejoin="round"
                                      />
                                      {bcs.ribOpacity > 0 && (
                                        <g stroke="currentColor" strokeOpacity={bcs.ribOpacity} strokeWidth="1.1">
                                          <line x1="30" y1="28" x2="29" y2="36" />
                                          <line x1="35" y1="28" x2="34" y2="36" />
                                          <line x1="40" y1="28" x2="39" y2="36" />
                                        </g>
                                      )}
                                    </svg>
                                    <span className="text-xs font-semibold text-[#000100] leading-tight">
                                      {bcs.label}
                                    </span>
                                    <span className="text-[10px] text-[#626262] leading-tight">
                                      {bcs.hint}
                                    </span>
                                  </motion.button>
                                );
                              })}
                            </div>

                            {bcsOtherOpt && (
                              <button
                                type="button"
                                onClick={() => handleSingleClick(q.id, bcsOtherOpt.value, qIdx)}
                                aria-pressed={selectedArr.includes(bcsOtherOpt.value)}
                                className={`w-full px-4 py-2.5 rounded-xl border text-xs font-medium text-left flex items-center justify-between transition-colors cursor-pointer ${
                                  selectedArr.includes(bcsOtherOpt.value)
                                    ? 'bg-[#FFF6EB] border-[#E65D0E] text-[#000100] font-semibold'
                                    : 'bg-white border-[#E7DED9] text-[#626262] hover:border-[#8F6C59]'
                                }`}
                              >
                                <span>{bcsOtherOpt.label} — doporučíme bezpečný univerzální postup</span>
                                {selectedArr.includes(bcsOtherOpt.value) && (
                                  <Check className="w-4 h-4 text-[#E65D0E]" />
                                )}
                              </button>
                            )}
                          </div>
                        ) : (
                          <>
                            {/* Interactive 3-Slot Goal Priority Board for Q19 */}
                            {isGoalQuestion && (
                              <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-[#FBF7F8] border border-[#E7DED9]">
                                {[0, 1, 2].map((slotIdx) => {
                                  const pickedVal = selectedArr[slotIdx];
                                  const pickedLabel = q.options.find((o) => o.value === pickedVal)?.label;
                                  return (
                                    <div
                                      key={slotIdx}
                                      className={`px-2.5 py-2 rounded-lg border text-xs flex items-center justify-between gap-1 ${
                                        pickedLabel
                                          ? 'bg-white border-[#E65D0E]/50 text-[#000100] font-semibold'
                                          : 'border-dashed border-[#D8CECA] text-[#929292]'
                                      }`}
                                    >
                                      <span className="truncate">
                                        <span className="font-mono text-[10px] text-[#E65D0E] mr-1">
                                          {slotIdx + 1}.
                                        </span>
                                        {pickedLabel ?? 'Volný cíl'}
                                      </span>
                                      {pickedVal && (
                                        <button
                                          type="button"
                                          onClick={() => onToggleMulti(q.id, pickedVal, q.exclusiveValues)}
                                          aria-label={`Odebrat cíl ${pickedLabel}`}
                                          className="text-[#626262] hover:text-[#E65D0E] shrink-0 cursor-pointer"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Tactile Option Tiles Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {q.options.map((opt) => {
                                const isSelected = selectedArr.includes(opt.value);
                                const weightLvl = isWeightQuestion ? WEIGHT_LEVELS[opt.value] : undefined;
                                const workLvl = isWorkloadQuestion ? WORKLOAD_LEVELS[opt.value] : undefined;
                                const formHint = isFormQuestion ? FORM_HINTS[opt.value] : undefined;
                                const HealthIcon = isHealthQuestion ? HEALTH_ICONS[opt.value] : undefined;
                                const GoalIcon = isGoalQuestion ? GOAL_ICONS[opt.value] : undefined;
                                const TileIcon = HealthIcon || GoalIcon;

                                return (
                                  <motion.button
                                    key={opt.value}
                                    type="button"
                                    whileHover={{ y: -1 }}
                                    whileTap={{ scale: 0.985 }}
                                    transition={{ duration: 0.12 }}
                                    onClick={() =>
                                      q.type === 'single'
                                        ? handleSingleClick(q.id, opt.value, qIdx)
                                        : onToggleMulti(q.id, opt.value, q.exclusiveValues)
                                    }
                                    aria-pressed={isSelected}
                                    className={`min-h-[50px] px-4 py-2.5 rounded-xl border text-left text-sm transition-colors duration-150 flex items-center gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E65D0E] ${
                                      isSelected
                                        ? 'bg-[#FFF6EB] border-[#E65D0E] text-[#000100] font-semibold shadow-[0_0_0_1px_#E65D0E]'
                                        : 'bg-white border-[#E7DED9] text-[#383838] hover:bg-[#FBF7F8] hover:border-[#8F6C59]'
                                    }`}
                                  >
                                    {TileIcon ? (
                                      <span
                                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                          isSelected
                                            ? 'bg-[#E65D0E] text-white'
                                            : 'bg-[#F5EBEA] text-[#8F6C59]'
                                        }`}
                                      >
                                        <TileIcon className="w-3.5 h-3.5" />
                                      </span>
                                    ) : (
                                      <span
                                        className={`w-5 h-5 shrink-0 flex items-center justify-center border transition-colors ${
                                          q.type === 'single' ? 'rounded-full' : 'rounded-[5px]'
                                        } ${
                                          isSelected
                                            ? 'border-[#E65D0E] bg-[#E65D0E] text-white'
                                            : 'border-[#D8CECA] bg-[#FBF7F8] text-transparent'
                                        }`}
                                      >
                                        <Check className="w-3 h-3 stroke-[2.75]" />
                                      </span>
                                    )}

                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="leading-snug">{opt.label}</span>
                                        {weightLvl !== undefined && (
                                          <span className="inline-flex items-end gap-0.5 h-3.5 shrink-0" aria-hidden="true">
                                            {[1, 2, 3, 4, 5].map((bar) => (
                                              <span
                                                key={bar}
                                                className={`w-1 rounded-xs ${
                                                  bar <= weightLvl
                                                    ? isSelected
                                                      ? 'bg-[#E65D0E]'
                                                      : 'bg-[#8F6C59]/60'
                                                    : 'bg-[#E7DED9]'
                                                }`}
                                                style={{ height: `${bar * 20}%` }}
                                              />
                                            ))}
                                          </span>
                                        )}
                                        {workLvl !== undefined && (
                                          <span className="inline-flex items-end gap-0.5 h-3.5 shrink-0" aria-hidden="true">
                                            {[1, 2, 3, 4, 5].map((bar) => (
                                              <span
                                                key={bar}
                                                className={`w-1 rounded-xs ${
                                                  bar <= workLvl ? 'bg-[#E65D0E]' : 'bg-[#E7DED9]'
                                                }`}
                                                style={{ height: `${bar * 20}%` }}
                                              />
                                            ))}
                                          </span>
                                        )}
                                      </div>
                                      {formHint && (
                                        <div className="text-[11px] font-normal text-[#626262] mt-0.5">
                                          {formHint}
                                        </div>
                                      )}
                                    </div>
                                  </motion.button>
                                );
                              })}
                            </div>
                          </>
                        )}

                        {q.helperNote && (
                          <p className="text-xs text-[#626262]">
                            {q.helperNote}
                          </p>
                        )}

                        {q.hasConditionalTextOnValue &&
                          selectedArr.includes(q.hasConditionalTextOnValue) && (
                            <div className="pt-1 space-y-2">
                              <label
                                htmlFor={`${q.id}-note`}
                                className="block text-xs font-medium text-[#000100]"
                              >
                                Pokud ANO, uveďte konkrétní názvy přípravků:
                              </label>
                              <textarea
                                id={`${q.id}-note`}
                                rows={3}
                                value={answers.q18_note ?? ''}
                                onChange={(e) => onUpdateQ18Note(e.target.value)}
                                placeholder={q.conditionalTextPlaceholder}
                                className="w-full px-4 py-3 rounded-[8px] border border-[#D8CECA] bg-white text-sm text-[#000100] placeholder:text-[#929292] focus:outline-none focus:border-[#E65D0E]"
                              />
                              {q.conditionalTextNote && (
                                <p className="text-xs text-[#E65D0E] font-medium">
                                  {q.conditionalTextNote}
                                </p>
                              )}
                            </div>
                          )}
                      </fieldset>
                    );
                  })}
                </div>

                {/* Step Completion Banner & Navigation */}
                <div className="pt-4 border-t border-[#E7DED9] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={currentStepIndex === 0}
                      onClick={() => {
                        onStepChange(Math.max(0, currentStepIndex - 1));
                        scrollToForm();
                      }}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[6px] border border-[#E7DED9] bg-white text-sm font-medium text-[#000100] hover:bg-[#FBF7F8] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Zpět</span>
                    </button>

                    {currentStepIndex < steps.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          onStepChange(Math.min(steps.length - 1, currentStepIndex + 1));
                          scrollToForm();
                        }}
                        className={`inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-[6px] text-sm font-semibold transition-colors cursor-pointer ${
                          isCurrentStepDone
                            ? 'bg-[#E65D0E] hover:bg-[#EE8906] text-white'
                            : 'bg-[#000100] hover:bg-[#242424] text-white'
                        }`}
                      >
                        <span>
                          {isCurrentStepDone ? 'Krok hotový · Pokračovat' : 'Další krok'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {currentStepIndex === steps.length - 1 && (
                    <button
                      type="button"
                      onClick={onEvaluate}
                      className="px-7 py-3 rounded-[6px] text-sm font-semibold uppercase tracking-wide bg-[#E65D0E] hover:bg-[#EE8906] text-white transition-colors cursor-pointer"
                    >
                      Zobrazit doporučení
                    </button>
                  )}
                </div>

                <p className="text-xs text-[#626262]">
                  Výsledek se zobrazí ihned pod konfigurátorem. Bez povinné registrace či zadání e-mailu.
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right 5 Cols: Sticky Live Horse Nutrition Passport */}
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <HorsePassportCard
              answers={answers}
              questions={questions}
              products={products}
              rules={rules}
              currentStepIndex={currentStepIndex}
              totalSteps={steps.length}
              onUpdateHorseName={onUpdateHorseName}
              onInspectProduct={onInspectProduct}
              onEvaluate={onEvaluate}
            />
          </div>
        </div>

        {/* Immediate Result Section */}
        {outcome && (
          <ResultSection
            horseName={horseDisplayName}
            outcome={outcome}
            onEditAnswers={handleEditAnswers}
            onResetAll={onResetAll}
            onInspectProduct={onInspectProduct}
            onInspectCategory={onInspectCategory}
            onAddToCart={onAddToCart}
            addedProductId={addedProductId}
            onSaveLead={onSaveLead}
          />
        )}
      </section>
    </div>
  );
};
