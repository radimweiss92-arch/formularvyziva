import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, ExternalLink, ShieldCheck } from 'lucide-react';
import {
  EvaluationRule,
  FeedProduct,
  QuestionConfig,
  QuestionnaireAnswers,
} from '../types/questionnaire';
import { evaluateQuestionnaire, getOptionLabel } from '../engine/evaluator';
import { DEFAULT_CATEGORIES } from '../data/catalog';

interface HorsePassportCardProps {
  answers: QuestionnaireAnswers;
  questions: QuestionConfig[];
  products: FeedProduct[];
  rules: EvaluationRule[];
  currentStepIndex: number;
  totalSteps: number;
  onUpdateHorseName: (name: string) => void;
  onInspectProduct: (product: FeedProduct) => void;
  onEvaluate: () => void;
}

function asSingle(val: string | string[] | undefined): string | undefined {
  if (!val) return undefined;
  return Array.isArray(val) ? val[0] : val;
}

function asArray(val: string | string[] | undefined): string[] {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
}

export const HorsePassportCard: React.FC<HorsePassportCardProps> = ({
  answers,
  questions,
  products,
  rules,
  currentStepIndex,
  totalSteps,
  onUpdateHorseName,
  onInspectProduct,
  onEvaluate,
}) => {
  const answeredCount = questions.filter((q) => {
    const val = answers[q.id];
    return Array.isArray(val) ? val.length > 0 : Boolean(val);
  }).length;

  const progressPct = Math.round((answeredCount / questions.length) * 100);

  const livePreview = evaluateQuestionnaire(
    answers,
    products,
    DEFAULT_CATEGORIES,
    rules,
    questions
  );
  const inStockTotal = products.filter((p) => p.inStock).length;
  const matchingCount = Math.max(
    0,
    inStockTotal -
      livePreview.excludedLog.filter((l) => !l.reason.includes('vyprodán')).length
  );

  const liveTopMatches = livePreview.recommendations.slice(0, 3);

  const breed = asSingle(answers.q1);
  const age = asSingle(answers.q2);
  const weight = asSingle(answers.q3);
  const condition = asSingle(answers.q5);
  const workload = asSingle(answers.q7);
  const health = asArray(answers.q16);
  const diet = asArray(answers.q17);
  const goals = asArray(answers.q19);

  const hasHealthFilters =
    health.some((h) => h !== 'bez_obtizi' && h !== 'nevim') ||
    diet.some((d) => d !== 'bez_omezeni');

  const horseTitle = answers.horseName?.trim()
    ? answers.horseName.trim()
    : breed && breed !== 'nevim'
    ? getOptionLabel(questions, 'q1', breed)
    : 'Váš kůň';

  const isPony = breed === 'pony' || breed === 'miniaturni';
  const isDraft = breed === 'chladnokrevnik';
  const silhouetteScale = isPony ? 0.9 : isDraft ? 1.07 : 1;

  const isLean = condition === 'vyrazne_hubeny' || condition === 'mirne_hubeny';
  const isHeavy = condition === 'mirna_nadvaha' || condition === 'vyrazna_nadvaha';
  const hasHighWorkload =
    workload === 'stredni' || workload === 'vysoka' || workload === 'velmi_vysoka';

  // Belly curve adjusts visibly with Q5 body condition
  const bellyY = isLean ? 45 : isHeavy ? 52 : 48;

  return (
    <aside className="rounded-2xl border border-[#E7DED9] bg-white p-5 sm:p-6 space-y-5 shadow-xs">
      {/* Header + Animated Progress */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-mono uppercase tracking-wider text-[#E65D0E] font-semibold">
            Živý profil koně
          </span>
          <span className="font-mono text-xs font-semibold text-[#000100] tabular-nums">
            {progressPct} % hotovo
          </span>
        </div>

        <div className="h-2.5 w-full rounded-full bg-[#F5EBEA] overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#E65D0E] to-[#EE8906]"
            initial={false}
            animate={{ width: `${Math.max(5, progressPct)}%` }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>

        {/* Optional Horse Name Input */}
        <div>
          <label htmlFor="horse-name-input" className="sr-only">
            Jméno koně (nepovinné)
          </label>
          <input
            id="horse-name-input"
            type="text"
            value={answers.horseName ?? ''}
            onChange={(e) => onUpdateHorseName(e.target.value)}
            placeholder="Pojmenujte svého koně (např. Baron)…"
            className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#E7DED9] bg-[#FBF7F8] text-sm font-medium text-[#000100] placeholder:text-[#929292] focus:outline-none focus:border-[#E65D0E] focus:bg-white transition-colors"
          />
        </div>
      </div>

      {/* Reactive Equine Silhouette Visual */}
      <div className="rounded-xl bg-gradient-to-br from-[#FBF7F8] to-[#F5EBEA]/80 border border-[#E7DED9] p-4 flex items-center justify-between gap-4 overflow-hidden relative">
        <div className="space-y-1 min-w-0 z-10">
          <div className="font-display text-lg font-bold text-[#000100] truncate">
            {horseTitle}
          </div>
          <div className="text-xs text-[#626262] truncate">
            {age ? getOptionLabel(questions, 'q2', age) : 'Věk nezadán'}
            {weight && weight !== 'nevim' ? ` · ${getOptionLabel(questions, 'q3', weight)}` : ''}
          </div>
          <div className="pt-1 text-xs font-semibold text-[#038439] tabular-nums">
            Shoda v sortimentu: <span className="font-mono">{matchingCount}</span> / {inStockTotal}
          </div>
        </div>

        <motion.div
          animate={{ scale: silhouetteScale }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="shrink-0 w-24 h-16 flex items-center justify-center text-[#8F6C59]"
          aria-hidden="true"
        >
          <svg viewBox="0 0 104 72" fill="none" className="w-full h-full">
            {/* Kinetic speed arcs when horse has active training workload */}
            {hasHighWorkload && (
              <g stroke="#E65D0E" strokeWidth="1.6" strokeLinecap="round" opacity="0.7">
                <line x1="2" y1="30" x2="14" y2="30" />
                <line x1="5" y1="37" x2="15" y2="37" />
                <line x1="1" y1="44" x2="11" y2="44" />
              </g>
            )}
            <path
              d={`M26 ${bellyY}L23 64H27L31 ${bellyY + 1}H48L51 64H55L54 ${bellyY}C60 46 65 42 67 36L75 21L84 23L87 18L77 11L73 5L68 11C63 17 59 24 56 28C47 ${
                isHeavy ? 25 : 27
              } 36 ${isLean ? 29 : 28} 28 31C22 33 19 39 18 47L15 54H19L23 46L26 ${bellyY}Z`}
              fill="currentColor"
              fillOpacity={answeredCount > 0 ? 0.18 : 0.08}
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {isLean && (
              <g stroke="currentColor" strokeWidth="1.2" opacity="0.55" strokeLinecap="round">
                <path d="M36 35 Q37 40 35 43" />
                <path d="M42 35 Q43 40 41 43" />
                <path d="M48 35 Q49 40 47 43" />
              </g>
            )}
            {hasHealthFilters && (
              <circle cx="75" cy="14" r="3.2" fill="#E65D0E" />
            )}
          </svg>
        </motion.div>
      </div>

      {/* Live Matching Product Preview Strip */}
      {liveTopMatches.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#626262]">
            <span>Předběžně nejvhodnější krmiva</span>
            <span className="font-mono text-[#E65D0E]">Živý výběr</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <AnimatePresence mode="popLayout">
              {liveTopMatches.map((rec, idx) => (
                <motion.button
                  key={rec.product.id}
                  layout
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.18 }}
                  type="button"
                  onClick={() => onInspectProduct(rec.product)}
                  title={`${rec.product.name} — zobrazit detail`}
                  className={`group text-left rounded-lg border p-2 bg-white hover:border-[#E65D0E] transition-colors cursor-pointer ${
                    idx === 0 ? 'border-[#E65D0E]/50 shadow-2xs' : 'border-[#E7DED9]'
                  }`}
                >
                  <div className="aspect-square rounded bg-white flex items-center justify-center p-1 overflow-hidden">
                    <img
                      src={rec.product.imageUrl}
                      alt={rec.product.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-150"
                    />
                  </div>
                  <div className="mt-1.5 text-[11px] font-semibold text-[#000100] truncate leading-tight">
                    {rec.product.name.replace('VOERMEESTERS ', '').replace('VENTE ', '').replace('MASTERS ', '')}
                  </div>
                  <div className="text-[10px] font-mono text-[#626262] tabular-nums flex items-center justify-between">
                    <span>{rec.product.priceCzk} Kč</span>
                    <ExternalLink className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-[#E65D0E]" />
                  </div>
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Live Unlocked Parameters */}
      <div className="space-y-1.5 text-xs">
        <div className="flex items-center justify-between py-1.5 border-b border-[#F5EBEA]">
          <span className="text-[#626262]">Kondice</span>
          <span className="font-medium text-[#000100]">
            {condition ? getOptionLabel(questions, 'q5', condition) : 'Čeká na zadání'}
          </span>
        </div>
        <div className="flex items-center justify-between py-1.5 border-b border-[#F5EBEA]">
          <span className="text-[#626262]">Pracovní zátěž</span>
          <span className="font-medium text-[#000100] truncate max-w-[175px]">
            {workload ? getOptionLabel(questions, 'q7', workload) : 'Čeká na zadání'}
          </span>
        </div>
        <div className="flex items-center justify-between py-1.5 border-b border-[#F5EBEA]">
          <span className="text-[#626262]">Zdravotní filtry</span>
          <span className={`inline-flex items-center gap-1 font-medium ${hasHealthFilters ? 'text-[#E65D0E]' : 'text-[#038439]'}`}>
            {hasHealthFilters ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Aktivní omezení</span>
              </>
            ) : health.includes('bez_obtizi') ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Bez omezení</span>
              </>
            ) : (
              'Zatím neuvedeno'
            )}
          </span>
        </div>
        {goals.length > 0 && (
          <div className="pt-1 space-y-1">
            <span className="text-[#626262] block">Vybrané cíle ({goals.length}/3):</span>
            <p className="font-medium text-[#000100] leading-snug">
              {goals.map((g) => getOptionLabel(questions, 'q19', g)).join(' · ')}
            </p>
          </div>
        )}
      </div>

      {/* Quick Evaluate CTA */}
      <div className="pt-1 space-y-2">
        <button
          type="button"
          onClick={onEvaluate}
          disabled={answeredCount < 3}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[6px] text-xs font-semibold text-white bg-[#E65D0E] hover:bg-[#EE8906] disabled:bg-[#E7DED9] disabled:text-[#626262] transition-colors cursor-pointer"
        >
          <span>
            {currentStepIndex === totalSteps - 1 || answeredCount >= 12
              ? 'Zobrazit doporučení'
              : `Průběžně vyhodnotit (${answeredCount}/${questions.length})`}
          </span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
        {answeredCount < 3 && (
          <p className="text-[11px] text-[#626262] text-center">
            Vyberte alespoň 3 odpovědi nebo zvolte rychlý start nahoře.
          </p>
        )}
      </div>
    </aside>
  );
};
