import React from 'react';
import { motion } from 'motion/react';
import { Check, ShieldCheck } from 'lucide-react';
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
  onUpdateHorseName: (name: string) => void;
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
  onUpdateHorseName,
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
    : 'Profil vašeho koně';

  const isPony = breed === 'pony' || breed === 'miniaturni';
  const isDraft = breed === 'chladnokrevnik';
  const silhouetteScale = isPony ? 0.9 : isDraft ? 1.07 : 1;

  const isLean = condition === 'vyrazne_hubeny' || condition === 'mirne_hubeny';
  const isHeavy = condition === 'mirna_nadvaha' || condition === 'vyrazna_nadvaha';
  const hasHighWorkload =
    workload === 'stredni' || workload === 'vysoka' || workload === 'velmi_vysoka';

  const bellyY = isLean ? 45 : isHeavy ? 52 : 48;

  return (
    <aside className="rounded-[20px] border border-[#E7DED9] bg-white p-6 sm:p-7 space-y-6 shadow-[0_12px_36px_-16px_rgba(36,28,24,0.08)]">
      {/* Header + Progress */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium tracking-wide text-[#E65D0E]">
            Průběžný profil koně
          </span>
          <span className="font-mono font-semibold text-[#000100] tabular-nums">
            {progressPct} %
          </span>
        </div>

        <div className="h-1.5 w-full rounded-full bg-[#F5EBEA] overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-[#E65D0E]"
            initial={false}
            animate={{ width: `${Math.max(4, progressPct)}%` }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>

      {/* Reactive Equine Silhouette Card */}
      <div className="rounded-2xl bg-gradient-to-br from-[#FDFBFA] to-[#F5EBEA]/75 border border-[#EFE7E3] p-4 sm:p-5 flex items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="font-display text-lg font-semibold text-[#000100] truncate">
            {horseTitle}
          </div>
          <div className="text-xs text-[#626262] truncate">
            {age ? getOptionLabel(questions, 'q2', age) : 'Věk zatím neuveden'}
            {weight && weight !== 'nevim' ? ` · ${getOptionLabel(questions, 'q3', weight)}` : ''}
          </div>
          <div className="pt-1.5 text-xs font-medium text-[#038439] tabular-nums">
            Vyhovuje krmiv: <span className="font-mono font-semibold">{matchingCount}</span> / {inStockTotal}
          </div>
        </div>

        <motion.div
          animate={{ scale: silhouetteScale }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="shrink-0 w-24 h-16 flex items-center justify-center text-[#8F6C59]"
          aria-hidden="true"
        >
          <svg viewBox="0 0 104 72" fill="none" className="w-full h-full">
            {hasHighWorkload && (
              <g stroke="#E65D0E" strokeWidth="1.5" strokeLinecap="round" opacity="0.65">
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
              fillOpacity={answeredCount > 0 ? 0.15 : 0.08}
              stroke="currentColor"
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            {isLean && (
              <g stroke="currentColor" strokeWidth="1.15" opacity="0.55" strokeLinecap="round">
                <path d="M36 35 Q37 40 35 43" />
                <path d="M42 35 Q43 40 41 43" />
                <path d="M48 35 Q49 40 47 43" />
              </g>
            )}
            {hasHealthFilters && (
              <circle cx="75" cy="14" r="3" fill="#E65D0E" />
            )}
          </svg>
        </motion.div>
      </div>

      {/* Optional Horse Name */}
      <div>
        <label htmlFor="horse-name-input" className="block text-xs text-[#626262] mb-1.5">
          Jméno koně (nepovinné)
        </label>
        <input
          id="horse-name-input"
          type="text"
          value={answers.horseName ?? ''}
          onChange={(e) => onUpdateHorseName(e.target.value)}
          placeholder="Např. Baron…"
          className="w-full px-3.5 py-2.5 rounded-lg border border-[#E7DED9] bg-[#FDFBFA] text-sm text-[#000100] placeholder:text-[#929292] focus:outline-none focus:border-[#E65D0E] focus:bg-white transition-colors"
        />
      </div>

      {/* Quiet Key-Value Summary */}
      <div className="space-y-0.5 text-xs">
        <div className="flex items-center justify-between py-2.5 border-b border-[#F5EBEA]">
          <span className="text-[#626262]">Kondice</span>
          <span className="font-medium text-[#000100]">
            {condition ? getOptionLabel(questions, 'q5', condition) : '—'}
          </span>
        </div>
        <div className="flex items-center justify-between py-1.5 border-b border-[#F5EBEA]">
          <span className="text-[#626262]">Zátěž</span>
          <span className="font-medium text-[#000100] truncate max-w-[175px]">
            {workload ? getOptionLabel(questions, 'q7', workload) : '—'}
          </span>
        </div>
        <div className="flex items-center justify-between py-1.5 border-b border-[#F5EBEA]">
          <span className="text-[#626262]">Zdraví a dieta</span>
          <span className={`inline-flex items-center gap-1 font-medium ${hasHealthFilters ? 'text-[#E65D0E]' : 'text-[#038439]'}`}>
            {hasHealthFilters ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Zadáno omezení</span>
              </>
            ) : health.includes('bez_obtizi') ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Bez omezení</span>
              </>
            ) : (
              <span className="text-[#626262] font-normal">—</span>
            )}
          </span>
        </div>
        {goals.length > 0 && (
          <div className="pt-1 space-y-1">
            <span className="text-[#626262] block">Hlavní cíle ({goals.length}/3):</span>
            <p className="font-medium text-[#000100] leading-snug">
              {goals.map((g) => getOptionLabel(questions, 'q19', g)).join(' · ')}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};
