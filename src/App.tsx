import { useEffect, useMemo, useState } from 'react';
import { Check, ExternalLink, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { AdminView } from './components/AdminView';
import { CatalogView } from './components/CatalogView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { QuestionnaireView } from './components/QuestionnaireView';
import { ActiveTab, TopBar } from './components/TopBar';
import { DEFAULT_CATEGORIES, DEFAULT_PRODUCTS } from './data/catalog';
import {
  DEFAULT_QUESTIONS,
  DEFAULT_STEPS,
  SAMPLE_PROFILE_WARMBLOOD_550KG,
} from './data/questions';
import { DEFAULT_RULES } from './data/rules';
import { detectConflicts, evaluateQuestionnaire } from './engine/evaluator';
import {
  EvaluationOutcome,
  EvaluationRule,
  FeedCategory,
  FeedProduct,
  LeadRecord,
  QuestionConfig,
  QuestionnaireAnswers,
} from './types/questionnaire';
import {
  hasEmbedQueryParam,
  isRunningInIframe,
  postResizeToShoptet,
  sendAddToCartToShoptet,
} from './utils/shoptetBridge';

const STORAGE_KEYS = {
  answers: 'kpk_answers_v1',
  step: 'kpk_step_v1',
  products: 'kpk_products_v3',
  rules: 'kpk_rules_v1',
  questions: 'kpk_questions_v1',
  leads: 'kpk_leads_v1',
  cart: 'kpk_cart_v2',
};

interface CartItem {
  product: FeedProduct;
  amount: number;
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('admin') === '1') {
      return 'admin';
    }
    return 'questionnaire';
  });
  const [manualEmbedPreview, setManualEmbedPreview] = useState(false);

  const isActualEmbed = useMemo(
    () => hasEmbedQueryParam() || isRunningInIframe(),
    []
  );
  const embedMode = isActualEmbed || manualEmbedPreview;

  const [answers, setAnswers] = useState<QuestionnaireAnswers>(() =>
    readStorage(STORAGE_KEYS.answers, {})
  );
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(() =>
    readStorage(STORAGE_KEYS.step, 0)
  );
  const [products, setProducts] = useState<FeedProduct[]>(() =>
    readStorage(STORAGE_KEYS.products, DEFAULT_PRODUCTS)
  );
  const [rules, setRules] = useState<EvaluationRule[]>(() =>
    readStorage(STORAGE_KEYS.rules, DEFAULT_RULES)
  );
  const [questions, setQuestions] = useState<QuestionConfig[]>(() =>
    readStorage(STORAGE_KEYS.questions, DEFAULT_QUESTIONS)
  );
  const [leads, setLeads] = useState<LeadRecord[]>(() =>
    readStorage(STORAGE_KEYS.leads, [])
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    readStorage(STORAGE_KEYS.cart, [])
  );

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [addedProductId, setAddedProductId] = useState<string | null>(null);
  const [cartNotice, setCartNotice] = useState<string | null>(null);

  const [hasEvaluated, setHasEvaluated] = useState(false);
  const [inspectProduct, setInspectProduct] = useState<FeedProduct | null>(null);
  const [inspectCategory, setInspectCategory] = useState<FeedCategory | null>(null);

  // Persist state in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.answers, JSON.stringify(answers));
    } catch {
      // ignore
    }
  }, [answers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.step, JSON.stringify(currentStepIndex));
    } catch {
      // ignore
    }
  }, [currentStepIndex]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    } catch {
      // ignore
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.rules, JSON.stringify(rules));
    } catch {
      // ignore
    }
  }, [rules]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.questions, JSON.stringify(questions));
    } catch {
      // ignore
    }
  }, [questions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.leads, JSON.stringify(leads));
    } catch {
      // ignore
    }
  }, [leads]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  // Auto-resize Shoptet iframe height & listen for Shoptet parent cart confirmation
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const sendHeight = () => {
      postResizeToShoptet(document.documentElement.scrollHeight);
    };

    sendHeight();
    const observer = new ResizeObserver(sendHeight);
    observer.observe(document.body);

    const onMessage = (event: MessageEvent) => {
      if (event.data && event.data.action === 'shoptetCartAdded') {
        setCartNotice('Produkt byl vložen do vašeho košíku na krmeniprokone.cz.');
        setTimeout(() => setCartNotice(null), 4000);
      }
    };

    window.addEventListener('message', onMessage);
    return () => {
      observer.disconnect();
      window.removeEventListener('message', onMessage);
    };
  }, [activeTab, currentStepIndex, hasEvaluated, embedMode]);

  const liveConflicts = useMemo(() => detectConflicts(answers), [answers]);

  const outcome: EvaluationOutcome | null = useMemo(() => {
    if (!hasEvaluated) return null;
    return evaluateQuestionnaire(answers, products, DEFAULT_CATEGORIES, rules, questions);
  }, [hasEvaluated, answers, products, rules, questions]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.amount, 0),
    [cart]
  );

  const cartTotalCzk = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.priceCzk * item.amount, 0),
    [cart]
  );

  const handleSelectSingle = (questionId: string, value: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
  };

  const handleToggleMulti = (
    questionId: string,
    value: string,
    exclusiveValues: string[] = []
  ) => {
    setAnswers((prev) => {
      const existing = Array.isArray(prev[questionId]) ? (prev[questionId] as string[]) : [];
      const isAlreadySelected = existing.includes(value);

      if (isAlreadySelected) {
        return {
          ...prev,
          [questionId]: existing.filter((v) => v !== value),
        };
      }

      if (exclusiveValues.includes(value)) {
        return {
          ...prev,
          [questionId]: [value],
        };
      }

      const cleaned = existing.filter((v) => !exclusiveValues.includes(v));
      return {
        ...prev,
        [questionId]: [...cleaned, value],
      };
    });
  };

  const handleUpdateQ18Note = (text: string) => {
    setAnswers((prev) => ({
      ...prev,
      q18_note: text,
    }));
  };

  const handleUpdateHorseName = (name: string) => {
    setAnswers((prev) => ({
      ...prev,
      horseName: name,
    }));
  };

  const scrollToResult = () => {
    setTimeout(() => {
      document
        .getElementById('vysledek-doporuceni')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleEvaluate = () => {
    setHasEvaluated(true);
    scrollToResult();
  };

  const handleLoadSample = () => {
    setAnswers(SAMPLE_PROFILE_WARMBLOOD_550KG);
    setCurrentStepIndex(DEFAULT_STEPS.length - 1);
    setActiveTab('questionnaire');
    setHasEvaluated(true);
    scrollToResult();
  };

  const handleApplyPreset = (presetAnswers: QuestionnaireAnswers, targetStepIndex = 1) => {
    setAnswers((prev) => ({
      ...(prev.horseName ? { horseName: prev.horseName } : {}),
      ...presetAnswers,
    }));
    setCurrentStepIndex(targetStepIndex);
    setHasEvaluated(false);
    setActiveTab('questionnaire');
    setTimeout(() => {
      document
        .getElementById('dotaznik-formular')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleResetAll = () => {
    setAnswers({});
    setCurrentStepIndex(0);
    setHasEvaluated(false);
    document
      .getElementById('dotaznik-formular')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAddToCart = (product: FeedProduct, amount: number) => {
    // 1. Send postMessage to parent Shoptet page when embedded
    const postedToShoptet = sendAddToCartToShoptet({
      productCode: product.shoptetCode,
      priceId: product.shoptetPriceId,
      amount,
      productName: product.name,
      productUrl: product.urlSlug,
    });

    // 2. Also track in local cart drawer for standalone testing / immediate visual feedback
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, amount: i.amount + amount } : i
        );
      }
      return [...prev, { product, amount }];
    });

    setAddedProductId(product.id);
    setTimeout(() => setAddedProductId(null), 2000);

    if (postedToShoptet) {
      setCartNotice(`Požadavek na přidání „${product.name}“ (${amount} ks) byl odeslán do košíku Shoptetu.`);
      setTimeout(() => setCartNotice(null), 4000);
    } else if (!embedMode) {
      setCartDrawerOpen(true);
    }
  };

  const handleUpdateCartQty = (productId: string, nextAmount: number) => {
    if (nextAmount <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, amount: nextAmount } : i))
    );
  };

  const handleOpenCart = () => {
    setCartDrawerOpen(true);
  };

  const handleSaveLead = (lead: Omit<LeadRecord, 'id' | 'createdAt'>) => {
    const newRecord: LeadRecord = {
      ...lead,
      id: `lead-${Date.now()}`,
      createdAt: new Date().toLocaleString('cs-CZ', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setLeads((prev) => [newRecord, ...prev]);
  };

  const handleResetDefaults = () => {
    setProducts(DEFAULT_PRODUCTS);
    setRules(DEFAULT_RULES);
    setQuestions(DEFAULT_QUESTIONS);
  };

  return (
    <div className={`min-h-screen flex flex-col ${embedMode ? 'bg-white' : 'bg-[#FBF7F8]'} text-[#242424]`}>
      {/* Discrete exit bar only when manually testing iframe embed mode */}
      {manualEmbedPreview && !isActualEmbed && (
        <div className="bg-[#000100] text-white text-xs px-4 py-2 flex items-center justify-between gap-4">
          <span>Náhled v režimu iframe pro Shoptet (?embed=1) — hlavička a patička e-shopu obklopují tento obsah.</span>
          <button
            type="button"
            onClick={() => setManualEmbedPreview(false)}
            className="px-3 py-1 rounded bg-[#E65D0E] text-white font-semibold cursor-pointer shrink-0"
          >
            Ukončit náhled iframe
          </button>
        </div>
      )}

      {!embedMode && (
        <TopBar
          activeTab={activeTab}
          cartCount={cartCount}
          onNavigate={(tab) => setActiveTab(tab)}
          onOpenCart={handleOpenCart}
        />
      )}

      {cartNotice && (
        <div className="max-w-4xl mx-auto px-4 pt-4 w-full">
          <div className="flex items-center gap-2 text-xs font-medium text-[#038439] bg-[#E0F2E3] border border-[#038439]/25 rounded-lg px-4 py-2.5">
            <Check className="w-4 h-4 shrink-0" />
            <span>{cartNotice}</span>
          </div>
        </div>
      )}

      <main className="flex-1">
        {(embedMode || activeTab === 'questionnaire') && (
          <QuestionnaireView
            embedMode={embedMode}
            steps={DEFAULT_STEPS}
            questions={questions}
            products={products}
            rules={rules}
            answers={answers}
            currentStepIndex={currentStepIndex}
            outcome={outcome}
            liveConflicts={liveConflicts}
            onStepChange={setCurrentStepIndex}
            onSelectSingle={handleSelectSingle}
            onToggleMulti={handleToggleMulti}
            onUpdateQ18Note={handleUpdateQ18Note}
            onUpdateHorseName={handleUpdateHorseName}
            onEvaluate={handleEvaluate}
            onLoadSample={handleLoadSample}
            onApplyPreset={handleApplyPreset}
            onResetAll={handleResetAll}
            onInspectProduct={(p) => {
              setInspectCategory(null);
              setInspectProduct(p);
            }}
            onInspectCategory={(c) => {
              setInspectProduct(null);
              setInspectCategory(c);
            }}
            onAddToCart={handleAddToCart}
            addedProductId={addedProductId}
            onSaveLead={handleSaveLead}
          />
        )}

        {!embedMode && activeTab === 'catalog' && (
          <CatalogView
            products={products}
            categories={DEFAULT_CATEGORIES}
            onInspectProduct={(p) => {
              setInspectCategory(null);
              setInspectProduct(p);
            }}
            onAddToCart={handleAddToCart}
            addedProductId={addedProductId}
          />
        )}

        {!embedMode && activeTab === 'admin' && (
          <AdminView
            products={products}
            categories={DEFAULT_CATEGORIES}
            rules={rules}
            questions={questions}
            leads={leads}
            onUpdateProducts={setProducts}
            onUpdateRules={setRules}
            onUpdateQuestions={setQuestions}
            onResetDefaults={handleResetDefaults}
            onEnterEmbedPreview={() => {
              setActiveTab('questionnaire');
              setManualEmbedPreview(true);
            }}
          />
        )}
      </main>

      {!embedMode && (
        <footer className="border-t border-[#E7DED9] bg-white py-6">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#626262]">
            <span>krmeniprokone.cz · Saint Jan s.r.o. · Výhradní distributor VOERMEESTERS, MASTERS a VENTE</span>
            <span>Dotazník nenahrazuje veterinární vyšetření.</span>
          </div>
        </footer>
      )}

      {/* Standalone Cart Drawer */}
      {cartDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
          onClick={() => setCartDrawerOpen(false)}
        >
          <aside
            className="w-full max-w-md bg-white h-full shadow-2xl border-l border-[#E7DED9] flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-[#E7DED9] flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-[#000100]">
                <ShoppingBag className="w-4 h-4 text-[#E65D0E]" />
                <span>Vybraná krmiva do košíku ({cartCount})</span>
              </div>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#626262] hover:bg-[#FBF7F8] cursor-pointer"
                aria-label="Zavřít košík"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cart.length === 0 ? (
                <div className="text-center py-12 space-y-4">
                  <p className="text-sm text-[#626262]">
                    Zatím jste nepřidali žádné doporučené krmivo.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartDrawerOpen(false);
                      setActiveTab('questionnaire');
                      setTimeout(() => {
                        document
                          .getElementById('dotaznik-formular')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }, 60);
                    }}
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-[6px] text-xs font-semibold text-white bg-[#E65D0E] hover:bg-[#EE8906] cursor-pointer"
                  >
                    Vyplnit dotazník výživy
                  </button>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.product.id}
                    className="p-3.5 rounded-lg border border-[#E7DED9] bg-[#FBF7F8] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.product.imageUrl}
                          alt={item.product.name}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded bg-white border border-[#E7DED9] object-contain p-1 shrink-0"
                        />
                        <div>
                          <div className="text-xs text-[#626262]">
                            {item.product.brand} · {item.product.packageWeightKg} kg
                          </div>
                          <div className="text-sm font-semibold text-[#000100]">
                            {item.product.name}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUpdateCartQty(item.product.id, 0)}
                        className="text-[#626262] hover:text-[#BF0000] cursor-pointer"
                        aria-label="Odebrat položku"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#D8CECA] rounded-[6px] bg-white">
                        <button
                          type="button"
                          onClick={() => handleUpdateCartQty(item.product.id, item.amount - 1)}
                          className="w-7 h-7 inline-flex items-center justify-center text-[#383838] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs tabular-nums">
                          {item.amount}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateCartQty(item.product.id, item.amount + 1)}
                          className="w-7 h-7 inline-flex items-center justify-center text-[#383838] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-semibold text-[#000100] tabular-nums">
                        {(item.product.priceCzk * item.amount).toLocaleString('cs-CZ')} Kč
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 border-t border-[#E7DED9] space-y-3 bg-[#FBF7F8]">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#626262]">Celkem orientačně</span>
                  <span className="font-mono text-lg font-semibold text-[#000100] tabular-nums">
                    {cartTotalCzk.toLocaleString('cs-CZ')} Kč
                  </span>
                </div>
                {cartTotalCzk >= 5000 ? (
                  <p className="text-xs text-[#038439] font-medium">
                    ✓ Splňujete limit pro dopravu zdarma (od 5 000 Kč).
                  </p>
                ) : (
                  <p className="text-xs text-[#626262] tabular-nums">
                    Do dopravy zdarma zbývá {(5000 - cartTotalCzk).toLocaleString('cs-CZ')} Kč.
                  </p>
                )}
                <a
                  href="https://www.krmeniprokone.cz/kosik/"
                  target="_top"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[6px] text-sm font-semibold text-white bg-[#E65D0E] hover:bg-[#EE8906]"
                >
                  <span>Přejít do košíku na krmeniprokone.cz</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <p className="text-[11px] text-[#626262] leading-snug text-center">
                  Originální nizozemská krmiva bez GMO · Rychlá expedice po celé ČR
                </p>
              </div>
            )}
          </aside>
        </div>
      )}

      <ProductDetailModal
        product={inspectProduct}
        category={inspectCategory}
        allProducts={products}
        onClose={() => {
          setInspectProduct(null);
          setInspectCategory(null);
        }}
        onSelectProduct={(p) => {
          setInspectCategory(null);
          setInspectProduct(p);
        }}
        onAddToCart={handleAddToCart}
        addedProductId={addedProductId}
      />
    </div>
  );
}
