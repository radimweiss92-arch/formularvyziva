import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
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
  const silhouetteScale = isPony ? 0.88 : isDraft ? 1.06 : 1;

  return (
    <aside className="rounded-xl border border-[#E7DED9] bg-white p-5 sm:p-6 space-y-5 shadow-xs">
      {/* Header + Progress */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-mono uppercase tracking-wider text-[#E65D0E] font-semibold">
            Karta výživy koně
          </span>
          <span className="font-mono text-xs font-semibold text-[#000100] tabular-nums">
            {progressPct} % vyplněno
          </span>
        </div>

        {/* Animated Progress Bar */}
        <div className="h-2 w-full rounded-full bg-[#F5EBEA] overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-[#E65D0E]"
            initial={false}
            animate={{ width: `${Math.max(4, progressPct)}%` }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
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
            placeholder="Jméno vašeho koně (nepovinné, např. Baron)…"
            className="w-full px-3.5 py-2.5 rounded-[6px] border border-[#E7DED9] bg-[#FBF7F8] text-sm font-medium text-[#000100] placeholder:text-[#929292] focus:outline-none focus:border-[#E65D0E] focus:bg-white transition-colors"
          />
        </div>
      </div>

      {/* Interactive Horse Silhouette Visual & Live Match Counter */}
      <div className="rounded-xl bg-[#FBF7F8] border border-[#E7DED9] p-4 flex items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="font-display text-lg font-semibold text-[#000100] truncate">
            {horseTitle}
          </div>
          <div className="text-xs text-[#626262] truncate">
            {age ? getOptionLabel(questions, 'q2', age) : 'Věk nezadán'}
            {weight && weight !== 'nevim' ? ` · ${getOptionLabel(questions, 'q3', weight)}` : ''}
          </div>
          <div className="pt-1 text-xs font-medium text-[#038439] tabular-nums">
            Vyhovuje krmiv: <span className="font-mono font-semibold">{matchingCount}</span> z {inStockTotal}
          </div>
        </div>

        {/* Minimalist Equine SVG Silhouette */}
        <motion.div
          animate={{ scale: silhouetteScale }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="shrink-0 w-20 h-16 flex items-center justify-center text-[#8F6C59]"
          aria-hidden="true"
        >
          <svg viewBox="0 0 96 72" fill="none" className="w-full h-full">
            <path
              d="M22 48L19 64H23L27 49H44L47 64H51L50 48C56 46 61 42 63 36L71 21L80 23L83 18L73 11L69 5L64 11C59 17 55 24 52 28C43 27 32 28 24 31C18 33 15 39 14 47L11 54H15L19 46L22 48Z"
              fill="currentColor"
              fillOpacity={answeredCount > 0 ? 0.16 : 0.08}
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {hasHealthFilters && (
              <circle cx="71" cy="14" r="3" fill="#E65D0E" />
            )}
          </svg>
        </motion.div>
      </div>

      {/* Live Unlocked Parameters */}
      <div className="space-y-2 text-xs">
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
            Odpovězte alespoň na 3 otázky pro aktivaci náhledu.
          </p>
        )}
      </div>
    </aside>
  );
};
