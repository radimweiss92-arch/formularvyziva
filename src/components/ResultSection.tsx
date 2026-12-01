import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileDown,
  Mail,
  Minus,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShoppingBag,
} from 'lucide-react';
import {
  EvaluationOutcome,
  FeedCategory,
  FeedProduct,
  LeadRecord,
  QuestionConfig,
  QuestionnaireAnswers,
} from '../types/questionnaire';
import { exportHorseNutritionPdf } from '../utils/pdfExport';

interface ResultSectionProps {
  horseName?: string;
  outcome: EvaluationOutcome;
  questions: QuestionConfig[];
  answers: QuestionnaireAnswers;
  onEditAnswers: () => void;
  onResetAll: () => void;
  onInspectProduct: (product: FeedProduct) => void;
  onInspectCategory: (category: FeedCategory) => void;
  onAddToCart: (product: FeedProduct, amount: number) => void;
  addedProductId: string | null;
  onSaveLead: (lead: Omit<LeadRecord, 'id' | 'createdAt'>) => void;
}

const FORM_LABEL: Record<FeedProduct['form'], string> = {
  balancer: 'Balancer / granule',
  granule: 'Granule',
  musli: 'Müsli / řezanka',
  mash: 'Mash / slobber',
};

export const ResultSection: React.FC<ResultSectionProps> = ({
  horseName,
  outcome,
  questions,
  answers,
  onEditAnswers,
  onResetAll,
  onInspectProduct,
  onInspectCategory,
  onAddToCart,
  addedProductId,
  onSaveLead,
}) => {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [showExcluded, setShowExcluded] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [emailSent, setEmailSent] = useState(false);
  const [pdfExporting, setPdfExporting] = useState(false);
  const [pdfDone, setPdfDone] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const [consultOpen, setConsultOpen] = useState(outcome.status === 'consult_required');
  const [consultName, setConsultName] = useState('');
  const [consultEmail, setConsultEmail] = useState('');
  const [consultPhone, setConsultPhone] = useState('');
  const [consultNote, setConsultNote] = useState('');
  const [consultSubmitted, setConsultSubmitted] = useState(false);

  const getQty = (id: string) => quantities[id] ?? 1;
  const updateQty = (id: string, next: number) => {
    setQuantities((prev) => ({ ...prev, [id]: Math.max(1, Math.min(20, next)) }));
  };

  const handleSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    onSaveLead({
      type: 'email_summary',
      email: emailInput.trim(),
      profileHighlights: outcome.profileHighlights,
      recommendedProducts: outcome.recommendations.map((r) => r.product.name),
    });
    setEmailSent(true);
  };

  const handleConsultSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultEmail.trim()) return;
    onSaveLead({
      type: 'consultation_request',
      email: consultEmail.trim(),
      name: consultName.trim() || undefined,
      phone: consultPhone.trim() || undefined,
      note: consultNote.trim() || undefined,
      profileHighlights: outcome.profileHighlights,
      recommendedProducts: outcome.recommendations.map((r) => r.product.name),
    });
    setConsultSubmitted(true);
  };

  const handleExportPdf = async () => {
    setPdfExporting(true);
    setPdfError(null);
    try {
      await exportHorseNutritionPdf({
        horseName,
        outcome,
        questions,
        answers,
      });
      setPdfDone(true);
      setTimeout(() => setPdfDone(false), 3000);
    } catch {
      setPdfError('PDF se nepodařilo vygenerovat. Zkuste to prosím znovu.');
    } finally {
      setPdfExporting(false);
    }
  };

  return (
    <motion.section
      id="vysledek-doporuceni"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="mt-12 pt-10 border-t border-[#E7DED9]"
      aria-live="polite"
    >
      <div className="max-w-4xl mx-auto space-y-7">
        {/* Header block with PDF export */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2.5">
            <div className="text-xs font-mono uppercase tracking-wider text-[#E65D0E] font-semibold">
              Vyhodnocení dotazníku · {outcome.evaluatedAt}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#000100] tracking-tight [text-wrap:balance]">
              {horseName ? `Doporučení pro koně ${horseName}` : 'Doporučení pro vašeho koně'}
            </h2>
            {outcome.profileHighlights.length > 0 && (
              <p className="text-sm text-[#626262] leading-relaxed">
                Zadaný profil:{' '}
                <span className="text-[#000100] font-medium">
                  {outcome.profileHighlights.join(' · ')}
                </span>
              </p>
            )}
          </div>

          <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={pdfExporting}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] border border-[#D8CECA] bg-white hover:border-[#E65D0E] hover:text-[#E65D0E] text-sm font-semibold text-[#000100] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {pdfDone ? (
                <>
                  <Check className="w-4 h-4 text-[#038439]" />
                  <span className="text-[#038439]">PDF staženo</span>
                </>
              ) : (
                <>
                  <FileDown className="w-4 h-4 text-[#E65D0E]" />
                  <span>{pdfExporting ? 'Generuji PDF…' : 'Exportovat jako PDF'}</span>
                </>
              )}
            </button>
            {pdfError && (
              <span className="text-xs text-[#BF0000]">{pdfError}</span>
            )}
          </div>
        </div>

        {/* Conflict & Safety Warnings */}
        {(outcome.warnings.length > 0 || outcome.safetyNotes.length > 0) && (
          <div className="rounded-xl bg-[#FFF6EB] border border-[#FFC28A] p-5 sm:p-6 space-y-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#E65D0E] shrink-0 mt-0.5" />
              <div className="space-y-2">
                <h3 className="text-base font-semibold text-[#000100]">
                  {outcome.status === 'consult_required'
                    ? 'Nelze bezpečně doporučit konkrétní krmivo bez individuálního ověření'
                    : 'Bezpečnostní upozornění ke krmné dávce'}
                </h3>
                <ul className="space-y-2 text-sm text-[#383838]">
                  {outcome.warnings.map((w) => (
                    <li key={w.id}>
                      <span className="font-semibold text-[#000100]">{w.title}:</span>{' '}
                      {w.description}
                    </li>
                  ))}
                  {outcome.safetyNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Primary Product Recommendations (1-3 items) */}
        {outcome.status === 'recommended' && outcome.recommendations.length > 0 && (
          <div className="space-y-5">
            {outcome.recommendations.map((rec, index) => {
              const isPrimary = index === 0;
              const qty = getQty(rec.product.id);
              const isAdded = addedProductId === rec.product.id;

              const nutrientBars = [
                { label: 'Škrob', val: rec.product.starchPct, max: 25, color: 'bg-[#E65D0E]' },
                { label: 'Cukr', val: rec.product.sugarPct, max: 10, color: 'bg-[#EE8906]' },
                { label: 'Bílkoviny', val: rec.product.proteinPct, max: 22, color: 'bg-[#8F6C59]' },
                { label: 'Vláknina', val: rec.product.fiberPct, max: 32, color: 'bg-[#038439]' },
              ];

              return (
                <motion.div
                  key={rec.product.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className={`group rounded-[20px] border transition-shadow ${
                    isPrimary
                      ? 'bg-white border-[#E65D0E]/45 shadow-[0_12px_36px_-16px_rgba(36,28,24,0.1)]'
                      : 'bg-white border-[#E7DED9] shadow-[0_8px_24px_-14px_rgba(36,28,24,0.06)]'
                  }`}
                >
                  <div className="p-6 sm:p-7 grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
                    {/* Official packshot on crisp warm surface with object-contain */}
                    <button
                      type="button"
                      onClick={() => onInspectProduct(rec.product)}
                      className="sm:col-span-4 aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#FDFBFA] border border-[#EFE7E3] p-4 flex items-center justify-center cursor-pointer"
                    >
                      <img
                        src={rec.product.imageUrl}
                        alt={rec.product.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                      />
                    </button>

                    <div className="sm:col-span-8 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-[#626262]">
                          <span className={`font-semibold ${isPrimary ? 'text-[#E65D0E]' : 'text-[#000100]'}`}>
                            {isPrimary ? 'Hlavní doporučení' : `Vhodná alternativa č. ${index + 1}`}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{rec.product.brand}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{FORM_LABEL[rec.product.form]}</span>
                          {rec.product.nonGmo && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="text-[#038439] font-medium">Bez GMO</span>
                            </>
                          )}
                        </div>
                        <span className="font-mono text-base font-semibold text-[#000100] tabular-nums">
                          {rec.product.priceCzk.toLocaleString('cs-CZ')} Kč
                          <span className="text-xs font-normal text-[#626262]">
                            {' '}/ {rec.product.packageWeightKg} kg
                          </span>
                        </span>
                      </div>

                      <h3 className="font-display text-2xl font-bold text-[#000100]">
                        {rec.product.name}
                      </h3>

                      <div className="space-y-1.5 text-sm text-[#383838] leading-relaxed">
                        {rec.reasons.map((reason, idx) => (
                          <p key={idx}>{reason}</p>
                        ))}
                      </div>

                      {/* Visual Nutritional Profile Bars */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                        {nutrientBars.map((nb) => {
                          const pct = Math.min(100, Math.max(8, Math.round((nb.val / nb.max) * 100)));
                          return (
                            <div key={nb.label} className="space-y-1">
                              <div className="flex items-center justify-between text-[11px] text-[#626262]">
                                <span>{nb.label}</span>
                                <span className="font-mono font-semibold text-[#000100] tabular-nums">
                                  {nb.val.toFixed(1)} %
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-[#F5EBEA] overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${nb.color}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono text-[#626262] tabular-nums">
                        <span>{rec.product.grainFree ? 'Bez obilovin' : 'S obilovinami'}</span>
                        <span className={rec.product.inStock ? 'text-[#038439] font-medium' : 'text-[#BF0000]'}>
                          {rec.product.inStock ? 'Skladem' : 'Nedostupné'}
                        </span>
                      </div>

                      {rec.dosageNote && (
                        <div className="text-xs font-medium text-[#038439] bg-[#E0F2E3]/60 border border-[#038439]/20 rounded-lg px-3.5 py-2.5">
                          {rec.dosageNote}
                        </div>
                      )}

                      {/* Direct Shoptet Cart Action Row */}
                      <div className="pt-2 flex flex-wrap items-center gap-3">
                        {rec.product.inStock && (
                          <div className="inline-flex items-center border border-[#D8CECA] rounded-[6px] bg-[#FBF7F8]">
                            <button
                              type="button"
                              onClick={() => updateQty(rec.product.id, qty - 1)}
                              className="w-9 h-9 inline-flex items-center justify-center text-[#383838] hover:text-[#000100] cursor-pointer"
                              aria-label="Snížit počet kusů"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center font-mono text-sm font-medium tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(rec.product.id, qty + 1)}
                              className="w-9 h-9 inline-flex items-center justify-center text-[#383838] hover:text-[#000100] cursor-pointer"
                              aria-label="Zvýšit počet kusů"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}

                        {rec.product.inStock && (
                          <button
                            type="button"
                            onClick={() => onAddToCart(rec.product, qty)}
                            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[6px] text-sm font-semibold text-white bg-[#E65D0E] hover:bg-[#EE8906] transition-colors cursor-pointer"
                          >
                            {isAdded ? (
                              <>
                                <Check className="w-4 h-4" />
                                <span>Přidáno do košíku</span>
                              </>
                            ) : (
                              <>
                                <ShoppingBag className="w-4 h-4" />
                                <span>Přidat do košíku</span>
                              </>
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onInspectProduct(rec.product)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#000100] hover:text-[#E65D0E] cursor-pointer"
                        >
                          <span>Parametry produktu</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>

                        <a
                          href={rec.product.urlSlug}
                          target="_top"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#626262] hover:text-[#000100]"
                        >
                          <span>Karta na e-shopu</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}

            {!outcome.canShowDosage && outcome.dosageBlockedReason && (
              <p className="text-xs text-[#626262] px-1">
                Poznámka k dávkování: {outcome.dosageBlockedReason}
              </p>
            )}
          </div>
        )}

        {/* Alternative Category Card */}
        {outcome.alternativeCategory && (
          <div className="rounded-xl bg-[#FBF7F8] border border-[#E7DED9] p-5 sm:p-6 space-y-2.5">
            <div className="text-xs font-semibold text-[#626262]">
              Alternativní doporučení kategorie
            </div>
            <h3 className="font-display text-xl font-bold text-[#000100]">
              {outcome.alternativeCategory.name}
            </h3>
            <p className="text-sm text-[#383838] leading-relaxed">
              {outcome.categoryReason || outcome.alternativeCategory.description}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onInspectCategory(outcome.alternativeCategory!)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E65D0E] hover:text-[#EE8906] cursor-pointer"
              >
                <span>Zobrazit produkty v kategorii</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href={outcome.alternativeCategory.urlSlug}
                target="_top"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#626262] hover:text-[#000100]"
              >
                <span>Otevřít kategorii na krmeniprokone.cz</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        {/* Mandatory Veterinary & Consultation Block */}
        <div className="rounded-xl bg-white border border-[#E7DED9] p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#8F6C59] shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold text-[#000100]">
                Pokud si nejste jisti nebo má kůň zdravotní omezení
              </h3>
              <p className="text-sm text-[#383838] leading-relaxed">
                Dotazník nenahrazuje veterinární vyšetření. Při akutních příznacích (např. kolika, schvácení nebo náhlá nechutenství) ihned kontaktujte veterináře.
              </p>
            </div>
          </div>

          {!consultOpen && !consultSubmitted && (
            <div>
              <button
                type="button"
                onClick={() => setConsultOpen(true)}
                className="px-4 py-2.5 rounded-[6px] text-sm font-semibold text-white bg-[#000100] hover:bg-[#242424] cursor-pointer"
              >
                Požádat o individuální konzultaci
              </button>
            </div>
          )}

          {consultOpen && !consultSubmitted && (
            <form onSubmit={handleConsultSubmit} className="pt-2 border-t border-[#E7DED9] space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#626262] mb-1">
                    Jméno
                  </label>
                  <input
                    type="text"
                    value={consultName}
                    onChange={(e) => setConsultName(e.target.value)}
                    placeholder="Jan Novák"
                    className="w-full px-3 py-2 rounded-[6px] border border-[#D8CECA] bg-[#FBF7F8] text-sm focus:outline-none focus:border-[#E65D0E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#626262] mb-1">
                    E-mail *
                  </label>
                  <input
                    type="email"
                    required
                    value={consultEmail}
                    onChange={(e) => setConsultEmail(e.target.value)}
                    placeholder="vas@email.cz"
                    className="w-full px-3 py-2 rounded-[6px] border border-[#D8CECA] bg-[#FBF7F8] text-sm focus:outline-none focus:border-[#E65D0E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#626262] mb-1">
                    Telefon (nepovinné)
                  </label>
                  <input
                    type="tel"
                    value={consultPhone}
                    onChange={(e) => setConsultPhone(e.target.value)}
                    placeholder="+420 ..."
                    className="w-full px-3 py-2 rounded-[6px] border border-[#D8CECA] bg-[#FBF7F8] text-sm focus:outline-none focus:border-[#E65D0E]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#626262] mb-1">
                  Doplňující poznámka pro výživového poradce Saint Jan s.r.o.
                </label>
                <textarea
                  rows={2}
                  value={consultNote}
                  onChange={(e) => setConsultNote(e.target.value)}
                  placeholder="Upřesněte prosím diagnózu, aktuální krmivo nebo dotaz..."
                  className="w-full px-3 py-2 rounded-[6px] border border-[#D8CECA] bg-[#FBF7F8] text-sm focus:outline-none focus:border-[#E65D0E]"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-[6px] text-sm font-semibold text-white bg-[#E65D0E] hover:bg-[#EE8906] cursor-pointer"
              >
                Odeslat dotazník ke konzultaci
              </button>
            </form>
          )}

          {consultSubmitted && (
            <div className="flex items-center gap-2.5 text-sm font-medium text-[#038439] bg-[#E0F2E3]/60 border border-[#038439]/20 rounded-lg px-4 py-3">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Žádost o individuální konzultaci byla uložena včetně všech odpovědí z dotazníku. Ozveme se vám na {consultEmail}.
              </span>
            </div>
          )}
        </div>

        {/* Optional Email Summary Card */}
        <div className="rounded-xl bg-[#FBF7F8] border border-[#E7DED9] p-5 sm:p-6">
          {!emailSent ? (
            <form onSubmit={handleSendEmail} className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1 flex-1">
                <label htmlFor="summary-email" className="block text-sm font-semibold text-[#000100]">
                  Chcete si výsledky uložit? Zašleme vám přehled na e-mail
                </label>
                <p className="text-xs text-[#626262]">
                  Nepovinné. Obdržíte vyplněný dotazník včetně doporučených krmiv a odkazů na produkty.
                </p>
              </div>
              <div className="flex items-center gap-2 sm:w-96">
                <input
                  id="summary-email"
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="vas@email.cz"
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-[6px] border border-[#D8CECA] bg-white text-sm focus:outline-none focus:border-[#E65D0E]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[6px] text-sm font-semibold text-white bg-[#000100] hover:bg-[#242424] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Mail className="w-4 h-4" />
                  <span>Odeslat</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-center gap-2.5 text-sm font-medium text-[#038439]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Souhrn dotazníku a doporučené produkty byly uloženy k odeslání na adresu {emailInput}.
              </span>
            </div>
          )}
        </div>

        {/* Excluded Products Audit Log */}
        {outcome.excludedLog.length > 0 && (
          <div className="border border-[#E7DED9] rounded-xl bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setShowExcluded((prev) => !prev)}
              className="w-full px-5 py-3.5 flex items-center justify-between text-left text-xs font-medium text-[#626262] hover:text-[#000100] cursor-pointer"
            >
              <span>
                Průběh vyhodnocení: vyřazené produkty dle pravidel a dostupnosti ({outcome.excludedLog.length})
              </span>
              {showExcluded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showExcluded && (
              <div className="px-5 pb-4 pt-1 border-t border-[#E7DED9] divide-y divide-[#F5EBEA]">
                {outcome.excludedLog.map((item, idx) => (
                  <div key={idx} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                    <span className="font-medium text-[#000100]">{item.productName}</span>
                    <span className="text-[#626262]">{item.reason}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Footer actions */}
        <div className="flex flex-wrap items-center gap-4 pt-2 text-sm">
          <button
            type="button"
            onClick={onEditAnswers}
            className="font-semibold text-[#E65D0E] hover:text-[#EE8906] cursor-pointer"
          >
            Upravit odpovědi
          </button>
          <span className="text-[#D8CECA]" aria-hidden="true">•</span>
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1.5 font-semibold text-[#626262] hover:text-[#000100] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Vyplnit dotazník znovu</span>
          </button>
        </div>
      </div>
    </motion.section>
  );
};
