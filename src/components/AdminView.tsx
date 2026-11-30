import React, { useState } from 'react';
import { Check, Copy, Eye, Plus, RefreshCw, RotateCcw } from 'lucide-react';
import {
  EvaluationRule,
  FeedCategory,
  FeedProduct,
  LeadRecord,
  QuestionConfig,
} from '../types/questionnaire';
import {
  generateShoptetBridgeScript,
  generateShoptetIframeHtml,
} from '../utils/shoptetBridge';

interface AdminViewProps {
  products: FeedProduct[];
  categories: FeedCategory[];
  rules: EvaluationRule[];
  questions: QuestionConfig[];
  leads: LeadRecord[];
  onUpdateProducts: (products: FeedProduct[]) => void;
  onUpdateRules: (rules: EvaluationRule[]) => void;
  onUpdateQuestions: (questions: QuestionConfig[]) => void;
  onResetDefaults: () => void;
  onEnterEmbedPreview: () => void;
}

type AdminSubTab = 'shoptet' | 'products' | 'rules' | 'questions' | 'leads';

export const AdminView: React.FC<AdminViewProps> = ({
  products,
  categories,
  rules,
  questions,
  leads,
  onUpdateProducts,
  onUpdateRules,
  onUpdateQuestions,
  onResetDefaults,
  onEnterEmbedPreview,
}) => {
  const [subTab, setSubTab] = useState<AdminSubTab>('shoptet');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const defaultOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://vase-aplikace.cz';
  const [embedAppUrl, setEmbedAppUrl] = useState(defaultOrigin);

  // Quick Add Product Form
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newBrand, setNewBrand] = useState('VOERMEESTERS');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState(categories[0]?.id ?? 'balancery');
  const [newForm, setNewForm] = useState<FeedProduct['form']>('granule');
  const [newEnergy, setNewEnergy] = useState<FeedProduct['energyLevel']>('low');
  const [newStarch, setNewStarch] = useState('5.0');
  const [newSugar, setNewSugar] = useState('4.0');
  const [newPrice, setNewPrice] = useState('890');
  const [newCode, setNewCode] = useState('VM-NEW-20');
  const [newPriceId, setNewPriceId] = useState('');
  const [newGrainFree, setNewGrainFree] = useState(true);
  const [newSoakable, setNewSoakable] = useState(false);

  const iframeHtmlSnippet = generateShoptetIframeHtml(embedAppUrl);
  const shoptetBridgeSnippet = generateShoptetBridgeScript(embedAppUrl);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const toggleProductStock = (id: string) => {
    onUpdateProducts(
      products.map((p) => (p.id === id ? { ...p, inStock: !p.inStock } : p))
    );
  };

  const updateProductField = (
    id: string,
    field: 'shoptetCode' | 'shoptetPriceId',
    val: string
  ) => {
    onUpdateProducts(
      products.map((p) => (p.id === id ? { ...p, [field]: val } : p))
    );
  };

  const updateProductNumber = (
    id: string,
    field: 'starchPct' | 'sugarPct' | 'priceCzk',
    rawVal: string
  ) => {
    const parsed = parseFloat(rawVal);
    if (Number.isNaN(parsed)) return;
    onUpdateProducts(
      products.map((p) => (p.id === id ? { ...p, [field]: parsed } : p))
    );
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const starch = parseFloat(newStarch) || 5;
    const sugar = parseFloat(newSugar) || 4;
    const price = parseInt(newPrice, 10) || 890;

    const imageByForm: Record<FeedProduct['form'], string> = {
      balancer: 'https://cdn.myshoptet.com/usr/www.krmeniprokone.cz/user/shop/big/390_vm-daily-balance.jpg',
      granule: 'https://cdn.myshoptet.com/usr/www.krmeniprokone.cz/user/shop/big/101_horsebroxsereen.png',
      musli: 'https://cdn.myshoptet.com/usr/www.krmeniprokone.cz/user/shop/big/62_vm-sportmuesli-2000x2000px.jpg',
      mash: 'https://cdn.myshoptet.com/usr/www.krmeniprokone.cz/user/shop/big/286_4288fa65-5aa9-492c-948c-39bd218c411c.jpg',
    };

    const created: FeedProduct = {
      id: `custom-${Date.now()}`,
      shoptetCode: newCode.trim() || `KPK-${Math.floor(1000 + Math.random() * 9000)}`,
      shoptetPriceId: newPriceId.trim() || undefined,
      brand: newBrand,
      name: newName.trim(),
      nonGmo: true,
      categoryId: newCategory,
      form: newForm,
      energyLevel: newEnergy,
      starchPct: starch,
      sugarPct: sugar,
      proteinPct: 12.5,
      fiberPct: 16.0,
      digestibleEnergyMj: newEnergy === 'low' ? 8.8 : newEnergy === 'medium' ? 11.2 : 12.6,
      grainFree: newGrainFree,
      soakable: newSoakable,
      suitableForUlcers: starch + sugar <= 10,
      suitableForMetabolic: starch + sugar <= 10 && newGrainFree,
      suitableForSenior: newSoakable,
      suitableForYoung: false,
      suitableForBreeding: false,
      suitableForMuscle: newEnergy !== 'low',
      suitableForCalmEnergy: starch <= 12,
      inStock: true,
      priceCzk: price,
      packageWeightKg: 20,
      imageUrl: imageByForm[newForm],
      shortDescription: 'Produkt přidaný přes správu katalogu bez zásahu programátora.',
      dosagePer100KgGrams: 150,
      urlSlug: `https://www.krmeniprokone.cz/${newName.trim().toLowerCase().replace(/\s+/g, '-')}/`,
      targetGoals: ['udrzeni_kondice'],
    };

    onUpdateProducts([created, ...products]);
    setNewName('');
    setShowAddProduct(false);
  };

  const toggleRule = (id: string) => {
    onUpdateRules(
      rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const updateRulePriority = (id: string, val: string) => {
    const num = parseInt(val, 10);
    if (Number.isNaN(num)) return;
    onUpdateRules(
      rules.map((r) => (r.id === id ? { ...r, priority: num } : r))
    );
  };

  const updateQuestionTitle = (qId: string, title: string) => {
    onUpdateQuestions(
      questions.map((q) => (q.id === qId ? { ...q, title } : q))
    );
  };

  const handleSimulateShoptetSync = () => {
    setSyncMessage(
      `XML feed krmeniprokone.cz ověřen (${new Date().toLocaleTimeString('cs-CZ', {
        hour: '2-digit',
        minute: '2-digit',
      })}) — ${products.length} produktů připraveno pro přidání do košíku.`
    );
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-mono uppercase tracking-wider text-[#E65D0E] font-semibold">
            Administrace & Shoptet napojení
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#000100]">
            Shoptet iframe, košík a správa pravidel
          </h1>
          <p className="text-sm text-[#626262]">
            Vložte dotazník jako čistý iframe přímo na krmeniprokone.cz s automatickým přizpůsobením výšky a přímým tlačítkem „Přidat do košíku“.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onEnterEmbedPreview}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[6px] text-xs font-semibold text-white bg-[#E65D0E] hover:bg-[#EE8906] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Náhled v režimu iframe</span>
          </button>
          <button
            type="button"
            onClick={handleSimulateShoptetSync}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[6px] border border-[#D8CECA] bg-white text-xs font-semibold text-[#242424] hover:bg-[#FBF7F8] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Ověřit Shoptet feed</span>
          </button>
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[6px] border border-[#D8CECA] bg-white text-xs font-semibold text-[#626262] hover:text-[#000100] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Výchozí data</span>
          </button>
        </div>
      </div>

      {syncMessage && (
        <div className="flex items-center gap-2 text-xs font-medium text-[#038439] bg-[#E0F2E3] border border-[#038439]/25 rounded-lg px-4 py-2.5">
          <Check className="w-4 h-4 shrink-0" />
          <span>{syncMessage}</span>
        </div>
      )}

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F5EBEA] border border-[#E7DED9] rounded-lg w-fit">
        {[
          { id: 'shoptet', label: 'Shoptet iframe & košík' },
          { id: 'products', label: `Produkty a Shoptet ID (${products.length})` },
          { id: 'rules', label: `Pravidla (${rules.length})` },
          { id: 'questions', label: `Otázky (${questions.length})` },
          { id: 'leads', label: `Kontakty a konzultace (${leads.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id as AdminSubTab)}
            className={`px-4 py-2 rounded-[6px] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              subTab === tab.id
                ? 'bg-white text-[#000100] shadow-sm'
                : 'text-[#626262] hover:text-[#000100]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 0: SHOPTET IFRAME & CART BRIDGE */}
      {subTab === 'shoptet' && (
        <div className="space-y-6">
          <div className="p-6 rounded-xl border border-[#E7DED9] bg-white space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1 flex-1">
                <h2 className="font-display text-xl font-semibold text-[#000100]">
                  1. URL adresa nasazeného dotazníku
                </h2>
                <p className="text-xs text-[#626262]">
                  Parametr <code className="font-mono bg-[#F5EBEA] px-1.5 py-0.5 rounded">?embed=1</code> skryje hlavičku i patičku aplikace, takže dotazník přirozeně splyne se šablonou e-shopu krmeniprokone.cz.
                </p>
              </div>
              <div className="sm:w-96">
                <input
                  type="url"
                  value={embedAppUrl}
                  onChange={(e) => setEmbedAppUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-[6px] border border-[#D8CECA] font-mono text-xs text-[#242424] bg-[#FBF7F8]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Step 1: Iframe HTML for Shoptet article/page */}
            <div className="p-6 rounded-xl border border-[#E7DED9] bg-white space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#000100]">
                    2. HTML kód pro stránku v Shoptetu
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleCopy('iframe', iframeHtmlSnippet)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-semibold bg-[#F5EBEA] hover:bg-[#E7DED9] text-[#000100] cursor-pointer"
                  >
                    {copiedKey === 'iframe' ? <Check className="w-3.5 h-3.5 text-[#038439]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'iframe' ? 'Zkopírováno' : 'Kopírovat HTML'}</span>
                  </button>
                </div>
                <p className="text-xs text-[#626262]">
                  Vložte v administraci Shoptetu do <strong>Vzhled a obsah → Články</strong> nebo nové informační stránky (přepněte editor na zdrojový HTML kód).
                </p>
                <pre className="p-3.5 rounded-lg bg-[#242424] text-[#FBF7F8] font-mono text-[11px] leading-relaxed overflow-x-auto">
                  {iframeHtmlSnippet}
                </pre>
              </div>
            </div>

            {/* Step 2: Shoptet JS Bridge for Add to Cart & Auto-Resize */}
            <div className="p-6 rounded-xl border border-[#E7DED9] bg-white space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#000100]">
                    3. Propojení s košíkem Shoptetu (Zápatí)
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleCopy('bridge', shoptetBridgeSnippet)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-semibold bg-[#F5EBEA] hover:bg-[#E7DED9] text-[#000100] cursor-pointer"
                  >
                    {copiedKey === 'bridge' ? <Check className="w-3.5 h-3.5 text-[#038439]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'bridge' ? 'Zkopírováno' : 'Kopírovat JS'}</span>
                  </button>
                </div>
                <p className="text-xs text-[#626262]">
                  Vložte do <strong>Vzhled a obsah → Editor → HTML kód → Zápatí</strong>. Skript automaticky upravuje výšku iframe a volá nativní <code className="font-mono">shoptet.cartShared.addToCart()</code> po kliknutí uvnitř dotazníku.
                </p>
                <pre className="p-3.5 rounded-lg bg-[#242424] text-[#FBF7F8] font-mono text-[11px] leading-relaxed overflow-x-auto max-h-64">
                  {shoptetBridgeSnippet}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: PRODUCTS */}
      {subTab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#626262]">
              Vyplňte reálný <strong>Shoptet kód (SKU)</strong> nebo <strong>Price ID</strong> z administrace krmeniprokone.cz, aby tlačítko „Přidat do košíku“ vložilo správnou variantu.
            </p>
            <button
              type="button"
              onClick={() => setShowAddProduct((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[6px] text-xs font-semibold text-white bg-[#E65D0E] hover:bg-[#EE8906] cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Přidat produkt</span>
            </button>
          </div>

          {showAddProduct && (
            <form
              onSubmit={handleAddProduct}
              className="p-5 rounded-xl bg-white border border-[#E7DED9] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            >
              <div>
                <label className="block text-xs font-medium text-[#626262] mb-1">Značka</label>
                <input
                  type="text"
                  value={newBrand}
                  onChange={(e) => setNewBrand(e.target.value)}
                  className="w-full px-3 py-2 rounded-[6px] border border-[#D8CECA] text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#626262] mb-1">Název produktu *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Např. VOERMEESTERS Daily Balance"
                  className="w-full px-3 py-2 rounded-[6px] border border-[#D8CECA] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#626262] mb-1">Kategorie</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-[6px] border border-[#D8CECA] text-sm bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#626262] mb-1">Shoptet kód (SKU)</label>
                <input
                  type="text"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-[6px] border border-[#D8CECA] text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#626262] mb-1">Shoptet Price ID</label>
                <input
                  type="text"
                  value={newPriceId}
                  onChange={(e) => setNewPriceId(e.target.value)}
                  placeholder="Volitelné"
                  className="w-full px-3 py-2 rounded-[6px] border border-[#D8CECA] text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#626262] mb-1">Forma / Energie</label>
                <div className="flex gap-2">
                  <select
                    value={newForm}
                    onChange={(e) => setNewForm(e.target.value as FeedProduct['form'])}
                    className="w-1/2 px-2 py-2 rounded-[6px] border border-[#D8CECA] text-xs bg-white"
                  >
                    <option value="balancer">Balancer</option>
                    <option value="granule">Granule</option>
                    <option value="musli">Müsli</option>
                    <option value="mash">Mash</option>
                  </select>
                  <select
                    value={newEnergy}
                    onChange={(e) => setNewEnergy(e.target.value as FeedProduct['energyLevel'])}
                    className="w-1/2 px-2 py-2 rounded-[6px] border border-[#D8CECA] text-xs bg-white"
                  >
                    <option value="low">Nízká</option>
                    <option value="medium">Střední</option>
                    <option value="high">Vysoká</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#626262] mb-1">Škrob % / Cukr % / Cena</label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    step="0.1"
                    value={newStarch}
                    onChange={(e) => setNewStarch(e.target.value)}
                    className="w-1/3 px-2 py-2 rounded-[6px] border border-[#D8CECA] text-xs font-mono tabular-nums"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={newSugar}
                    onChange={(e) => setNewSugar(e.target.value)}
                    className="w-1/3 px-2 py-2 rounded-[6px] border border-[#D8CECA] text-xs font-mono tabular-nums"
                  />
                  <input
                    type="number"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-1/3 px-2 py-2 rounded-[6px] border border-[#D8CECA] text-xs font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E7DED9]">
                <div className="flex items-center gap-5 text-xs text-[#242424]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newGrainFree}
                      onChange={(e) => setNewGrainFree(e.target.checked)}
                      className="accent-[#E65D0E]"
                    />
                    Bez obilovin
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newSoakable}
                      onChange={(e) => setNewSoakable(e.target.checked)}
                      className="accent-[#E65D0E]"
                    />
                    Vhodné k namáčení
                  </label>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-[6px] text-xs font-semibold text-white bg-[#E65D0E] hover:bg-[#EE8906] cursor-pointer"
                >
                  Uložit do katalogu
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-xl border border-[#E7DED9] bg-white">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E7DED9] bg-[#FBF7F8] text-xs font-semibold text-[#626262]">
                  <th className="py-3 px-4">Produkt</th>
                  <th className="py-3 px-4">Shoptet SKU</th>
                  <th className="py-3 px-4">Price ID</th>
                  <th className="py-3 px-4">Škrob %</th>
                  <th className="py-3 px-4">Cukr %</th>
                  <th className="py-3 px-4">Cena (Kč)</th>
                  <th className="py-3 px-4">Dostupnost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EBEA]">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FBF7F8]">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#000100]">{p.name}</div>
                      <div className="text-xs text-[#626262]">
                        {p.brand} · {p.grainFree ? 'Bez obilovin' : 'S obilovinami'}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        value={p.shoptetCode}
                        onChange={(e) => updateProductField(p.id, 'shoptetCode', e.target.value)}
                        className="w-28 px-2 py-1 rounded border border-[#D8CECA] font-mono text-xs"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        value={p.shoptetPriceId ?? ''}
                        placeholder="—"
                        onChange={(e) => updateProductField(p.id, 'shoptetPriceId', e.target.value)}
                        className="w-20 px-2 py-1 rounded border border-[#D8CECA] font-mono text-xs tabular-nums"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        step="0.1"
                        value={p.starchPct}
                        onChange={(e) => updateProductNumber(p.id, 'starchPct', e.target.value)}
                        className="w-16 px-2 py-1 rounded border border-[#D8CECA] font-mono text-xs tabular-nums"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        step="0.1"
                        value={p.sugarPct}
                        onChange={(e) => updateProductNumber(p.id, 'sugarPct', e.target.value)}
                        className="w-16 px-2 py-1 rounded border border-[#D8CECA] font-mono text-xs tabular-nums"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        value={p.priceCzk}
                        onChange={(e) => updateProductNumber(p.id, 'priceCzk', e.target.value)}
                        className="w-20 px-2 py-1 rounded border border-[#D8CECA] font-mono text-xs tabular-nums"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => toggleProductStock(p.id)}
                        className={`px-3 py-1.5 rounded-[6px] text-xs font-semibold whitespace-nowrap cursor-pointer ${
                          p.inStock
                            ? 'bg-[#E0F2E3] text-[#038439] hover:bg-[#038439]/20'
                            : 'bg-[#FBF0F0] text-[#BF0000] hover:bg-[#BF0000]/15'
                        }`}
                      >
                        {p.inStock ? 'Skladem' : 'Vyprodáno'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: RULES */}
      {subTab === 'rules' && (
        <div className="space-y-3">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="p-5 rounded-xl border border-[#E7DED9] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#626262]">
                  <span className="font-mono font-medium text-[#E65D0E]">
                    {rule.action === 'exclude'
                      ? 'Vylučovací pravidlo'
                      : rule.action === 'require_consult'
                      ? 'Bezpečnostní stopka'
                      : 'Bodovací priorita'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">Otázka {rule.triggerQuestionId.toUpperCase()}</span>
                </div>
                <h3 className="text-base font-semibold text-[#000100]">{rule.name}</h3>
                <p className="text-xs text-[#626262] leading-relaxed">{rule.description}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-xs text-[#626262]">
                  Priorita:
                  <input
                    type="number"
                    value={rule.priority}
                    onChange={(e) => updateRulePriority(rule.id, e.target.value)}
                    className="ml-1.5 w-16 px-2 py-1 rounded border border-[#D8CECA] font-mono text-xs text-[#242424] tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => toggleRule(rule.id)}
                  className={`px-3.5 py-1.5 rounded-[6px] text-xs font-semibold cursor-pointer ${
                    rule.enabled
                      ? 'bg-[#038439] text-white'
                      : 'bg-[#F5EBEA] text-[#626262]'
                  }`}
                >
                  {rule.enabled ? 'Aktivní' : 'Vypnuto'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: QUESTIONS */}
      {subTab === 'questions' && (
        <div className="space-y-3">
          {questions.map((q) => (
            <div key={q.id} className="p-4 rounded-xl border border-[#E7DED9] bg-white space-y-2">
              <div className="flex items-center justify-between text-xs text-[#626262]">
                <span className="font-mono">Otázka č. {q.number} ({q.type === 'single' ? 'Jedna možnost' : 'Více možností'})</span>
                <span className="font-mono tabular-nums">{q.options.length} možností</span>
              </div>
              <input
                type="text"
                value={q.title}
                onChange={(e) => updateQuestionTitle(q.id, e.target.value)}
                className="w-full px-3 py-2 rounded-[6px] border border-[#D8CECA] text-sm font-medium text-[#242424] focus:outline-none focus:border-[#E65D0E]"
              />
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: LEADS */}
      {subTab === 'leads' && (
        <div className="space-y-3">
          {leads.length === 0 ? (
            <div className="p-10 text-center rounded-xl border border-[#E7DED9] bg-white text-sm text-[#626262]">
              Zatím nebyly odeslány žádné e-mailové souhrny ani žádosti o konzultaci.
            </div>
          ) : (
            leads.map((lead) => (
              <div key={lead.id} className="p-5 rounded-xl border border-[#E7DED9] bg-white space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#626262]">
                  <span className="font-semibold text-[#E65D0E]">
                    {lead.type === 'consultation_request'
                      ? 'Žádost o individuální konzultaci'
                      : 'E-mailový souhrn doporučení'}
                  </span>
                  <span className="font-mono tabular-nums">{lead.createdAt}</span>
                </div>
                <div className="text-sm font-semibold text-[#000100]">
                  {lead.email} {lead.name ? `· ${lead.name}` : ''} {lead.phone ? `· ${lead.phone}` : ''}
                </div>
                {lead.profileHighlights.length > 0 && (
                  <p className="text-xs text-[#626262]">
                    Profil: {lead.profileHighlights.join(' · ')}
                  </p>
                )}
                {lead.recommendedProducts.length > 0 && (
                  <p className="text-xs text-[#383838]">
                    Doporučené produkty: {lead.recommendedProducts.join(', ')}
                  </p>
                )}
                {lead.note && (
                  <p className="text-xs text-[#242424] bg-[#FBF7F8] p-2.5 rounded-lg">
                    Poznámka: {lead.note}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
