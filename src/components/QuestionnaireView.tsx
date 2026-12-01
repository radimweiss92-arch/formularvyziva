import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Search,
  X,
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
  onApplyPreset?: (presetAnswers: QuestionnaireAnswers, targetStepIndex?: number) => void;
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
  { value: 'optimalni', score: '3/5', label: 'Optimální kondice', hint: 'Ideální linie', ribOpacity: 0, bellyOffset: 0 },
  { value: 'mirna_nadvaha', score: '4/5', label: 'Mírná nadváha', hint: 'Měkčí krk', ribOpacity: 0, bellyOffset: 2.5 },
  { value: 'vyrazna_nadvaha', score: '5/5', label: 'Výrazná nadváha', hint: 'Výrazný tuk', ribOpacity: 0, bellyOffset: 4.5 },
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
  onResetAll,
  onInspectProduct,
  onInspectCategory,
  onAddToCart,
  addedProductId,
  onSaveLead,
}) => {
  const [heroImgError, setHeroImgError] = useState(false);
  const [questionIndexInStep, setQuestionIndexInStep] = useState(0);
  const [brandFilter, setBrandFilter] = useState('');

  const activeStep = steps[currentStepIndex] ?? steps[0];
  const stepQuestions = useMemo(
    () => questions.filter((q) => q.stepId === activeStep.id),
    [questions, activeStep.id]
  );

  // Clamp questionIndexInStep safely when changing steps
  useEffect(() => {
    if (questionIndexInStep >= stepQuestions.length) {
      setQuestionIndexInStep(Math.max(0, stepQuestions.length - 1));
    }
  }, [stepQuestions.length, questionIndexInStep]);

  const activeQuestion = stepQuestions[questionIndexInStep] ?? stepQuestions[0];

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

  const scrollToForm = () => {
    document.getElementById('dotaznik-formular')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectStepTab = (idx: number) => {
    onStepChange(idx);
    setQuestionIndexInStep(0);
    setBrandFilter('');
  };

  const goNext = () => {
    setBrandFilter('');
    if (questionIndexInStep < stepQuestions.length - 1) {
      setQuestionIndexInStep((prev) => prev + 1);
      return;
    }
    if (currentStepIndex < steps.length - 1) {
      onStepChange(currentStepIndex + 1);
      setQuestionIndexInStep(0);
      return;
    }
    onEvaluate();
  };

  const goPrev = () => {
    setBrandFilter('');
    if (questionIndexInStep > 0) {
      setQuestionIndexInStep((prev) => prev - 1);
      return;
    }
    if (currentStepIndex > 0) {
      const prevStep = steps[currentStepIndex - 1];
      const prevStepQs = questions.filter((q) => q.stepId === prevStep.id);
      onStepChange(currentStepIndex - 1);
      setQuestionIndexInStep(Math.max(0, prevStepQs.length - 1));
    }
  };

  const handleSingleClick = (qId: string, value: string) => {
    onSelectSingle(qId, value);
    // Smooth auto-advance after short visual confirmation
    const isVeryLastQuestion =
      currentStepIndex === steps.length - 1 &&
      questionIndexInStep === stepQuestions.length - 1;

    if (!isVeryLastQuestion && qId !== 'q18') {
      setTimeout(() => {
        goNext();
      }, 180);
    }
  };

  const handleEditAnswers = () => {
    onStepChange(0);
    setQuestionIndexInStep(0);
    scrollToForm();
  };

  const horseDisplayName = answers.horseName?.trim();
  const isFirstOverall = currentStepIndex === 0 && questionIndexInStep === 0;
  const isLastOverall =
    currentStepIndex === steps.length - 1 &&
    questionIndexInStep === stepQuestions.length - 1;

  const currentVal = activeQuestion ? answers[activeQuestion.id] : undefined;
  const selectedArr = Array.isArray(currentVal)
    ? currentVal
    : currentVal
    ? [currentVal]
    : [];

  const isBcsQuestion = activeQuestion?.id === 'q5';
  const isBrandQuestion = activeQuestion?.id === 'q14';
  const isGoalQuestion = activeQuestion?.id === 'q19';

  const visibleOptions = useMemo(() => {
    if (!activeQuestion) return [];
    if (!isBrandQuestion || !brandFilter.trim()) return activeQuestion.options;
    const term = brandFilter.trim().toLowerCase();
    return activeQuestion.options.filter((o) => o.label.toLowerCase().includes(term));
  }, [activeQuestion, isBrandQuestion, brandFilter]);

  const bcsOtherOpt = isBcsQuestion
    ? activeQuestion.options.find((o) => o.value === 'nedokazu_posoudit')
    : undefined;

  return (
    <div className={embedMode ? 'py-5 bg-white' : 'pb-20'}>
      {/* Calm, High-End Editorial Hero */}
      {!embedMode ? (
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Copy: Focused 1 CTA + 1 quiet link */}
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-3.5">
                <div className="text-xs font-medium tracking-wide text-[#E65D0E]">
                  Výživová poradna · Saint Jan s.r.o.
                </div>
                <h1 className="font-display text-4xl sm:text-[46px] font-bold text-[#000100] tracking-[-0.025em] leading-[1.08] [text-wrap:balance]">
                  Výživa koně sestavená{' '}
                  <span className="text-[#E65D0E]">přesně na míru</span>
                </h1>
                <p className="text-[15px] sm:text-base text-[#4A4644] leading-relaxed max-w-lg">
                  Zodpovězte postupně několik krátkých otázek o kondici, zátěži a zdraví svého koně. Na závěr ihned uvidíte doporučená nizozemská krmiva VOERMEESTERS, MASTERS a VENTE.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <button
                  type="button"
                  onClick={scrollToForm}
                  className="group inline-flex items-center gap-2 px-6 py-3 rounded-[8px] text-sm font-semibold text-white bg-[#E65D0E] hover:bg-[#EE8906] shadow-[0_8px_20px_-6px_rgba(230,93,14,0.45)] transition-all cursor-pointer"
                >
                  <span>Sestavit krmný plán</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </button>
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="text-sm font-medium text-[#626262] hover:text-[#000100] underline underline-offset-4 decoration-[#D8CECA] hover:decoration-[#000100] transition-colors cursor-pointer"
                >
                  Ukázkový výsledek
                </button>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#626262]">
                <span>Bez registrace</span>
                <span className="text-[#D8CECA]" aria-hidden="true">·</span>
                <span>Výsledek ihned</span>
                <span className="text-[#D8CECA]" aria-hidden="true">·</span>
                <span>Receptury bez GMO</span>
              </div>
            </div>

            {/* Right Column: Gallery-Framed Editorial Equine Photograph */}
            <div className="lg:col-span-6">
              <div className="relative aspect-[4/3] rounded-[20px] overflow-hidden ring-1 ring-black/8 shadow-[0_24px_60px_-18px_rgba(36,28,24,0.22)] bg-[#242424]">
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/hero_krmeniprokone_stable_1796051804050.jpg"
                    alt="Kůň u dřevěné stáje při zlaté hodince — výživová poradna krmeniprokone.cz"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#383838] to-[#1A1D1B] flex items-center justify-center p-8 text-center text-sm text-[#F5EBEA]">
                    Výživová poradna krmeniprokone.cz
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-5 right-5 text-xs text-white/90 font-medium tracking-wide">
                  VOERMEESTERS · MASTERS · VENTE
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="max-w-[1160px] mx-auto px-4 sm:px-6 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E7DED9] pb-4">
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#000100]">
                Výživa koně přesně na míru
              </h1>
              <p className="text-sm text-[#626262]">
                Postupujte krok za krokem — po dokončení doporučená krmiva přidáte rovnou do košíku.
              </p>
            </div>
            <button
              type="button"
              onClick={onLoadSample}
              className="text-xs font-medium text-[#626262] hover:text-[#000100] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ukázkový výsledek
            </button>
          </div>
        </section>
      )}

      {/* Main Guided Configurator */}
      <section
        id="dotaznik-formular"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-2"
      >
        {/* Clean 5-Stage Horizontal Text Stepper (Minimal, Easy Orientation) */}
        <div className="mb-8 border-b border-[#E7DED9]">
          <div className="flex items-center justify-between gap-2 text-xs text-[#626262] pb-3">
            <span>
              Krok <span className="font-mono font-semibold text-[#000100] tabular-nums">{currentStepIndex + 1} / {steps.length}</span>
              <span className="mx-2 text-[#D8CECA]" aria-hidden="true">·</span>
              <span>{activeStep.title}</span>
            </span>
            <span className="font-mono tabular-nums">
              Celkem {totalAnswered} / {questions.length}
            </span>
          </div>

          <nav className="grid grid-cols-5 gap-2" aria-label="Kroky dotazníku">
            {steps.map((step, idx) => {
              const isActive = idx === currentStepIndex;
              const { done, total } = stepAnsweredCount(step.id);
              const isComplete = done === total && total > 0;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => handleSelectStepTab(idx)}
                  className={`relative pb-3.5 pt-1 text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#000100]'
                      : isComplete
                      ? 'text-[#000100]'
                      : 'text-[#626262] hover:text-[#000100]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span className={isActive ? 'text-[#E65D0E] font-semibold' : ''}>{step.indexLabel}</span>
                    <span className="hidden sm:inline-flex items-center gap-1">
                      {isComplete && !isActive && <Check className="w-3 h-3 text-[#038439]" />}
                      {done}/{total}
                    </span>
                  </div>
                  <div className="hidden md:block text-xs font-medium truncate mt-0.5">
                    {step.title}
                  </div>
                  {isActive ? (
                    <motion.span
                      layoutId="stepUnderline"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#E65D0E] rounded-full"
                    />
                  ) : isComplete ? (
                    <span className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#038439]/40 rounded-full" />
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        {/* 12-Col Split: 1 Focused Question Left + Live Profile Summary Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left 7 Cols: Focused Single Question Card */}
          <div className="lg:col-span-7 space-y-5">
            {liveConflicts.length > 0 && (
              <div className="rounded-2xl bg-[#FFF6EB] border border-[#FFC28A] p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#000100]">
                  <AlertTriangle className="w-4 h-4 text-[#E65D0E] shrink-0" />
                  <span>Upozornění ke kombinaci odpovědí</span>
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

            {activeQuestion && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeQuestion.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-[20px] border border-[#E7DED9] bg-white p-6 sm:p-8 shadow-[0_12px_36px_-16px_rgba(36,28,24,0.08)] space-y-6"
                >
                  {/* Step Sub-Navigation Dots & Counter */}
                  <div className="flex items-center justify-between gap-4">
                    <div className="text-xs text-[#626262]">
                      {horseDisplayName ? `${horseDisplayName} · ` : ''}
                      Otázka <span className="font-mono font-semibold text-[#000100] tabular-nums">{activeQuestion.number}</span> z {questions.length}
                    </div>

                    {/* Simple clickable step progress dots */}
                    <div className="flex items-center gap-1.5" role="group" aria-label="Otázky v aktuálním kroku">
                      {stepQuestions.map((sq, idx) => {
                        const sqDone = isQuestionAnswered(sq);
                        const sqCurrent = idx === questionIndexInStep;
                        return (
                          <button
                            key={sq.id}
                            type="button"
                            onClick={() => {
                              setQuestionIndexInStep(idx);
                              setBrandFilter('');
                            }}
                            title={`Otázka ${sq.number}: ${sq.title}`}
                            aria-label={`Přejít na otázku ${sq.number}`}
                            className={`h-2 rounded-full transition-all cursor-pointer ${
                              sqCurrent
                                ? 'w-6 bg-[#E65D0E]'
                                : sqDone
                                ? 'w-2.5 bg-[#038439]'
                                : 'w-2.5 bg-[#E7DED9] hover:bg-[#8F6C59]'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Active Question Title */}
                  <div className="space-y-1.5">
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#000100] leading-snug">
                      {activeQuestion.title}
                    </h2>
                    <p className="text-xs text-[#626262]">
                      {activeQuestion.type === 'single'
                        ? 'Vyberte jednu možnost'
                        : activeQuestion.maxRecommended
                        ? `Můžete vybrat až ${activeQuestion.maxRecommended} možnosti (vybráno ${selectedArr.length})`
                        : 'Můžete vybrat více možností'}
                    </p>
                  </div>

                  {/* Q5 Visual Equine Condition Spectrum */}
                  {isBcsQuestion ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {BCS_OPTIONS.map((bcs) => {
                          const isSelected = selectedArr.includes(bcs.value);
                          return (
                            <button
                              key={bcs.value}
                              type="button"
                              onClick={() => handleSingleClick(activeQuestion.id, bcs.value)}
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
                            </button>
                          );
                        })}
                      </div>

                      {bcsOtherOpt && (
                        <button
                          type="button"
                          onClick={() => handleSingleClick(activeQuestion.id, bcsOtherOpt.value)}
                          aria-pressed={selectedArr.includes(bcsOtherOpt.value)}
                          className={`w-full px-4 py-2.5 rounded-xl border text-xs font-medium text-left flex items-center justify-between transition-colors cursor-pointer ${
                            selectedArr.includes(bcsOtherOpt.value)
                              ? 'bg-[#FFF6EB] border-[#E65D0E] text-[#000100] font-semibold'
                              : 'bg-white border-[#E7DED9] text-[#626262] hover:border-[#8F6C59]'
                          }`}
                        >
                          <span>{bcsOtherOpt.label} — použijeme bezpečný univerzální postup</span>
                          {selectedArr.includes(bcsOtherOpt.value) && (
                            <Check className="w-4 h-4 text-[#E65D0E]" />
                          )}
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* Q19 Selected Goals Summary Chips */}
                      {isGoalQuestion && selectedArr.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="text-[#626262]">Vybrané cíle:</span>
                          {selectedArr.map((val) => {
                            const lbl = activeQuestion.options.find((o) => o.value === val)?.label;
                            return (
                              <span
                                key={val}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFF6EB] border border-[#E65D0E]/40 text-[#000100] font-medium"
                              >
                                <span>{lbl}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onToggleMulti(activeQuestion.id, val, activeQuestion.exclusiveValues)
                                  }
                                  aria-label={`Odebrat ${lbl}`}
                                  className="text-[#626262] hover:text-[#E65D0E] cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            );
                          })}
                        </div>
                      )}

                      {/* Q14 Quick Brand Search */}
                      {isBrandQuestion && (
                        <div className="relative">
                          <Search className="w-4 h-4 text-[#929292] absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={brandFilter}
                            onChange={(e) => setBrandFilter(e.target.value)}
                            placeholder="Vyhledat značku krmiva…"
                            className="w-full pl-9 pr-3.5 py-2 rounded-[8px] border border-[#E7DED9] bg-[#FBF7F8] text-sm text-[#000100] placeholder:text-[#929292] focus:outline-none focus:border-[#E65D0E] focus:bg-white"
                          />
                        </div>
                      )}

                      {/* Clean, Spacious Option List */}
                      <div className={`grid gap-2.5 ${isBrandQuestion ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
                        {visibleOptions.map((opt) => {
                          const isSelected = selectedArr.includes(opt.value);
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() =>
                                activeQuestion.type === 'single'
                                  ? handleSingleClick(activeQuestion.id, opt.value)
                                  : onToggleMulti(
                                      activeQuestion.id,
                                      opt.value,
                                      activeQuestion.exclusiveValues
                                    )
                              }
                              aria-pressed={isSelected}
                              className={`min-h-[48px] px-4 py-3 rounded-xl border text-left text-sm transition-all duration-150 flex items-center gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E65D0E] ${
                                isSelected
                                  ? 'bg-[#FFF8F2] border-[#E65D0E] text-[#000100] font-semibold shadow-[0_0_0_1px_#E65D0E,0_6px_18px_-8px_rgba(230,93,14,0.22)]'
                                  : 'bg-[#FDFBFA] border-[#E7DED9] text-[#383838] hover:bg-white hover:border-[#C5B4AC] hover:shadow-[0_4px_14px_-6px_rgba(36,28,24,0.08)]'
                              }`}
                            >
                              <span
                                className={`w-4 h-4 shrink-0 flex items-center justify-center border transition-colors ${
                                  activeQuestion.type === 'single' ? 'rounded-full' : 'rounded-[4px]'
                                } ${
                                  isSelected
                                    ? 'border-[#E65D0E] bg-[#E65D0E] text-white'
                                    : 'border-[#BDB4AF] bg-white text-transparent'
                                }`}
                              >
                                <Check className="w-3 h-3 stroke-[2.75]" />
                              </span>
                              <span className="leading-snug">{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {activeQuestion.helperNote && (
                    <p className="text-xs text-[#626262]">
                      {activeQuestion.helperNote}
                    </p>
                  )}

                  {activeQuestion.hasConditionalTextOnValue &&
                    selectedArr.includes(activeQuestion.hasConditionalTextOnValue) && (
                      <div className="pt-1 space-y-2">
                        <label
                          htmlFor={`${activeQuestion.id}-note`}
                          className="block text-xs font-medium text-[#000100]"
                        >
                          Pokud ANO, uveďte konkrétní názvy přípravků:
                        </label>
                        <textarea
                          id={`${activeQuestion.id}-note`}
                          rows={3}
                          value={answers.q18_note ?? ''}
                          onChange={(e) => onUpdateQ18Note(e.target.value)}
                          placeholder={activeQuestion.conditionalTextPlaceholder}
                          className="w-full px-4 py-3 rounded-[8px] border border-[#D8CECA] bg-white text-sm text-[#000100] placeholder:text-[#929292] focus:outline-none focus:border-[#E65D0E]"
                        />
                        {activeQuestion.conditionalTextNote && (
                          <p className="text-xs text-[#E65D0E] font-medium">
                            {activeQuestion.conditionalTextNote}
                          </p>
                        )}
                      </div>
                    )}

                  {/* Minimal Bottom Navigation: 1 quiet back link + 1 clear next CTA */}
                  <div className="pt-5 border-t border-[#E7DED9] flex items-center justify-between gap-4">
                    <button
                      type="button"
                      disabled={isFirstOverall}
                      onClick={goPrev}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#626262] hover:text-[#000100] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Zpět</span>
                    </button>

                    <button
                      type="button"
                      onClick={goNext}
                      className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-[6px] text-sm font-semibold text-white transition-colors cursor-pointer ${
                        isLastOverall
                          ? 'bg-[#E65D0E] hover:bg-[#EE8906]'
                          : 'bg-[#000100] hover:bg-[#242424]'
                      }`}
                    >
                      <span>
                        {isLastOverall
                          ? 'Zobrazit doporučení'
                          : questionIndexInStep === stepQuestions.length - 1
                          ? 'Další krok'
                          : 'Další otázka'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            )}

            {/* Quiet direct jump to results once enough questions are answered */}
            {totalAnswered >= 6 && !isLastOverall && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onEvaluate}
                  className="text-xs font-medium text-[#626262] hover:text-[#E65D0E] underline underline-offset-4 cursor-pointer"
                >
                  Zobrazit předběžné doporučení již nyní
                </button>
              </div>
            )}
          </div>

          {/* Right 5 Cols: Calm Sticky Horse Profile */}
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <HorsePassportCard
              answers={answers}
              questions={questions}
              products={products}
              rules={rules}
              onUpdateHorseName={onUpdateHorseName}
            />
          </div>
        </div>

        {/* Immediate Result Section */}
        {outcome && (
          <ResultSection
            horseName={horseDisplayName}
            outcome={outcome}
            questions={questions}
            answers={answers}
            onEditAnswers={handleEditAnswers}
            onResetAll={() => {
              onResetAll();
              setQuestionIndexInStep(0);
            }}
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
