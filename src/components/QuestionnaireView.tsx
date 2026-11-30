import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, ArrowLeft, ArrowRight, Check } from 'lucide-react';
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
  onResetAll: () => void;
  onInspectProduct: (product: FeedProduct) => void;
  onInspectCategory: (category: FeedCategory) => void;
  onAddToCart: (product: FeedProduct, amount: number) => void;
  addedProductId: string | null;
  onSaveLead: (lead: Omit<LeadRecord, 'id' | 'createdAt'>) => void;
}

const BCS_HINTS: Record<string, { score: string; hint: string }> = {
  vyrazne_hubeny: { score: '1/5', hint: 'Výrazná žebra a hřbetní linie' },
  mirne_hubeny: { score: '2/5', hint: 'Žebra lehce znatelná na pohled' },
  optimalni: { score: '3/5', hint: 'Žebra nejsou vidět, snadno hmatná' },
  mirna_nadvaha: { score: '4/5', hint: 'Měkčí hřeben krku, tuk nad žebry' },
  vyrazna_nadvaha: { score: '5/5', hint: 'Výrazný tuk na krku i u kořene ocasu' },
  nedokazu_posoudit: { score: '?', hint: 'Doporučíme bezpečný univerzální postup' },
};

const WORKLOAD_LEVELS: Record<string, number> = {
  bez_prace: 1,
  mlady_bez_prace: 1,
  lehka: 2,
  stredni: 3,
  vysoka: 4,
  velmi_vysoka: 5,
};

const FORM_HINTS: Record<string, string> = {
  granule: 'Klasické lisované granule se snadným dávkováním',
  musli: 'Chutná strukturovaná směs pro delší žvýkání',
  mash: 'Teplá či vlhká kaše šetrná k žaludku a zubům',
  bez_preference: 'Vybereme nejvhodnější formu podle potřeby',
};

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
  const [autoScrollNext, setAutoScrollNext] = useState(true);
  const [heroImgError, setHeroImgError] = useState(false);
  const questionRefs = useRef<Record<string, HTMLElement | null>>({});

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

  return (
    <div className={embedMode ? 'py-5 bg-white' : 'pb-20'}>
      {/* Standalone Hero Split using real krmeniprokone.cz banner */}
      {!embedMode ? (
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <div className="text-xs font-mono uppercase tracking-wider text-[#E65D0E] font-semibold">
                Výživová poradna · Saint Jan s.r.o.
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#000100] tracking-tight leading-[1.12] [text-wrap:balance]">
                Najděte vhodné krmivo pro svého koně
              </h1>
              <p className="text-base text-[#383838] leading-relaxed max-w-xl">
                Během 2 minut sestavte výživový profil svého koně a získejte doporučení nizozemských krmiv VOERMEESTERS, MASTERS a VENTE přímo do košíku.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={scrollToForm}
                  className="px-6 py-3 rounded-[6px] text-sm font-semibold text-white bg-[#E65D0E] hover:bg-[#EE8906] transition-colors cursor-pointer"
                >
                  Sestavit profil koně
                </button>
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="px-5 py-3 rounded-[6px] text-sm font-semibold text-[#000100] bg-white border border-[#E7DED9] hover:border-[#000100] transition-colors cursor-pointer"
                >
                  Načíst ukázkový profil
                </button>
              </div>
              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#626262]">
                <span>Živý filtr krmiv v reálném čase</span>
                <span aria-hidden="true">·</span>
                <span>Garantováno bez GMO</span>
                <span aria-hidden="true">·</span>
                <span>Doprava zdarma od 5 000 Kč</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-60 sm:h-72 lg:h-full min-h-[260px] rounded-xl overflow-hidden border border-[#E7DED9] bg-[#F5EBEA]">
                {!heroImgError ? (
                  <img
                    src="https://cdn.myshoptet.com/usr/www.krmeniprokone.cz/user/banners/carousel-lg.jpg?69d31737"
                    alt="Krmení pro koně VOERMEESTERS, MASTERS a VENTE — krmeniprokone.cz"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6 text-center text-sm font-medium text-[#8F6C59]">
                    Mistři ve výrobě kvalitního krmiva · krmeniprokone.cz
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="max-w-[1160px] mx-auto px-4 sm:px-6 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E7DED9] pb-4">
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#000100]">
                Najděte vhodné krmivo pro svého koně
              </h1>
              <p className="text-sm text-[#626262]">
                Sledujte živou kartu koně vpravo — po dokončení doporučené krmivo jedním kliknutím vložíte do košíku.
              </p>
            </div>
            <button
              type="button"
              onClick={onLoadSample}
              className="text-xs font-semibold text-[#E65D0E] hover:text-[#EE8906] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Vyzkoušet ukázkový profil
            </button>
          </div>
        </section>
      )}

      {/* Main Interactive Workspace */}
      <section
        id="dotaznik-formular"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-2"
      >
        {/* 5-Stage Paddock Milestone Stepper */}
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
              <span>Plynulý posun na další otázku</span>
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
                  className={`text-left px-3.5 py-2.5 rounded-[8px] border transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-[#000100] text-white border-[#000100] shadow-xs'
                      : isComplete
                      ? 'bg-[#E0F2E3]/60 text-[#000100] border-[#038439]/35 hover:border-[#038439]'
                      : 'bg-white text-[#626262] border-[#E7DED9] hover:border-[#8F6C59]'
                  }`}
                >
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
                </button>
              );
            })}
          </div>
        </div>

        {/* 12-Col Grid */}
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
                className="space-y-8"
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

                {/* Questions */}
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

                    const isBcsQuestion = q.id === 'q5';
                    const isWorkloadQuestion = q.id === 'q7';
                    const isGoalQuestion = q.id === 'q19';
                    const isFormQuestion = q.id === 'q20';

                    return (
                      <fieldset
                        key={q.id}
                        ref={(el) => {
                          questionRefs.current[q.id] = el;
                        }}
                        className="rounded-xl border border-[#E7DED9] bg-white p-5 sm:p-6 space-y-4 transition-colors"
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
                              <span>{q.type === 'single' ? 'Jedna možnost' : 'Více možností'}</span>
                              {q.maxRecommended && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className={overRecommended ? 'text-[#E65D0E] font-semibold' : ''}>
                                    Vybráno {selectedArr.length} z doporučených max. {q.maxRecommended}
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

                        {/* Interactive 3-Slot Goal Priority Tray for Q19 */}
                        {isGoalQuestion && (
                          <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-[#FBF7F8] border border-[#E7DED9]">
                            {[0, 1, 2].map((slotIdx) => {
                              const pickedVal = selectedArr[slotIdx];
                              const pickedLabel = q.options.find((o) => o.value === pickedVal)?.label;
                              return (
                                <div
                                  key={slotIdx}
                                  className={`px-2.5 py-2 rounded-[6px] border text-xs truncate ${
                                    pickedLabel
                                      ? 'bg-white border-[#E65D0E]/50 text-[#000100] font-medium'
                                      : 'border-dashed border-[#D8CECA] text-[#929292]'
                                  }`}
                                >
                                  <span className="font-mono text-[10px] text-[#E65D0E] mr-1">
                                    {slotIdx + 1}.
                                  </span>
                                  {pickedLabel ?? 'Volný cíl'}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {q.options.map((opt) => {
                            const isSelected = selectedArr.includes(opt.value);
                            const bcsInfo = isBcsQuestion ? BCS_HINTS[opt.value] : undefined;
                            const workLvl = isWorkloadQuestion ? WORKLOAD_LEVELS[opt.value] : undefined;
                            const formHint = isFormQuestion ? FORM_HINTS[opt.value] : undefined;

                            return (
                              <motion.button
                                key={opt.value}
                                type="button"
                                whileTap={{ scale: 0.99 }}
                                transition={{ duration: 0.1 }}
                                onClick={() =>
                                  q.type === 'single'
                                    ? handleSingleClick(q.id, opt.value, qIdx)
                                    : onToggleMulti(q.id, opt.value, q.exclusiveValues)
                                }
                                aria-pressed={isSelected}
                                className={`min-h-[48px] px-4 py-2.5 rounded-[8px] border text-left text-sm transition-colors duration-150 flex items-start gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E65D0E] ${
                                  isSelected
                                    ? 'bg-[#FBF7F8] border-[#E65D0E] text-[#000100] font-medium shadow-[0_0_0_1px_#E65D0E]'
                                    : 'bg-white border-[#E7DED9] text-[#383838] hover:bg-[#FBF7F8] hover:border-[#8F6C59]'
                                }`}
                              >
                                {q.type === 'single' ? (
                                  <span
                                    className={`w-4 h-4 mt-0.5 rounded-full border shrink-0 flex items-center justify-center ${
                                      isSelected ? 'border-[#E65D0E] bg-[#E65D0E]' : 'border-[#BDB4AF] bg-white'
                                    }`}
                                  >
                                    {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                  </span>
                                ) : (
                                  <span
                                    className={`w-4 h-4 mt-0.5 rounded-[4px] border shrink-0 flex items-center justify-center ${
                                      isSelected ? 'border-[#E65D0E] bg-[#E65D0E] text-white' : 'border-[#BDB4AF] bg-white'
                                    }`}
                                  >
                                    {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                                  </span>
                                )}

                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="leading-snug">{opt.label}</span>
                                    {bcsInfo && (
                                      <span className="font-mono text-[11px] text-[#626262] shrink-0 tabular-nums">
                                        {bcsInfo.score}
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
                                  {bcsInfo && (
                                    <div className="text-[11px] font-normal text-[#626262] mt-0.5">
                                      {bcsInfo.hint}
                                    </div>
                                  )}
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
                  Po kliknutí se výsledek zobrazí bezprostředně pod dotazníkem na stejné stránce. Bez povinné registrace či zadání e-mailu.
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
