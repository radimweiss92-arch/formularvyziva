import React, { useState } from 'react';
import { X, Check, AlertCircle, ExternalLink, ShoppingBag, Minus, Plus } from 'lucide-react';
import { FeedCategory, FeedProduct } from '../types/questionnaire';

interface ProductDetailModalProps {
  product: FeedProduct | null;
  category: FeedCategory | null;
  allProducts: FeedProduct[];
  onClose: () => void;
  onSelectProduct: (p: FeedProduct) => void;
  onAddToCart: (product: FeedProduct, amount: number) => void;
  addedProductId: string | null;
}

const FORM_LABELS: Record<FeedProduct['form'], string> = {
  balancer: 'Balancer / granule',
  granule: 'Granule',
  musli: 'Müsli / řezanka',
  mash: 'Mash / slobber k namáčení',
};

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  category,
  allProducts,
  onClose,
  onSelectProduct,
  onAddToCart,
  addedProductId,
}) => {
  const [imgError, setImgError] = useState(false);
  const [qty, setQty] = useState(1);

  if (!product && !category) return null;

  const isAdded = product ? addedProductId === product.id : false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E7DED9] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E7DED9]">
          <span className="text-xs font-mono text-[#626262] uppercase tracking-wider">
            {product
              ? `krmeniprokone.cz · Price ID ${product.shoptetPriceId ?? product.shoptetCode}`
              : 'Kategorie krmeniprokone.cz'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-[6px] text-[#626262] hover:text-[#000100] hover:bg-[#FBF7F8] cursor-pointer"
            aria-label="Zavřít detail"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {product && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
              <div className="sm:col-span-5 aspect-[4/3] rounded-lg overflow-hidden bg-white border border-[#E7DED9] p-3 flex items-center justify-center">
                {!imgError ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-4 text-center text-xs text-[#626262]">
                    {product.brand}
                  </div>
                )}
              </div>

              <div className="sm:col-span-7 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#626262]">
                  <span className="font-semibold text-[#000100]">{product.brand}</span>
                  <span aria-hidden="true">·</span>
                  <span>{FORM_LABELS[product.form]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{product.packageWeightKg} kg</span>
                  {product.nonGmo && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#038439] font-medium">Bez GMO</span>
                    </>
                  )}
                </div>

                <h3 className="font-display text-2xl font-bold text-[#000100] leading-tight">
                  {product.name}
                </h3>

                <div className="flex items-baseline gap-4 pt-1">
                  <span className="font-mono text-xl font-semibold text-[#000100] tabular-nums">
                    {product.priceCzk.toLocaleString('cs-CZ')} Kč
                  </span>
                  {product.inStock ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#038439]">
                      <Check className="w-3.5 h-3.5" />
                      Skladem
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#BF0000]">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Momentálně nedostupné
                    </span>
                  )}
                </div>

                <p className="text-sm text-[#383838] leading-relaxed">
                  {product.shortDescription}
                </p>

                {/* Shoptet Add to Cart Controls */}
                {product.inStock && (
                  <div className="pt-2 flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex items-center border border-[#D8CECA] rounded-[6px] bg-[#FBF7F8]">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="w-9 h-9 inline-flex items-center justify-center text-[#383838] hover:text-[#000100] cursor-pointer"
                        aria-label="Snížit množství"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center font-mono text-sm font-medium tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.min(20, q + 1))}
                        className="w-9 h-9 inline-flex items-center justify-center text-[#383838] hover:text-[#000100] cursor-pointer"
                        aria-label="Zvýšit množství"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onAddToCart(product, qty)}
                      className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[6px] text-sm font-semibold text-white bg-[#E65D0E] hover:bg-[#EE8906] transition-colors cursor-pointer"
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
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-[#E7DED9] pt-5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#626262] mb-3">
                Nutriční parametry a omezení
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-[#FBF7F8] border border-[#E7DED9]">
                  <div className="text-xs text-[#626262]">Škrob</div>
                  <div className="font-mono text-base font-medium text-[#000100] tabular-nums mt-0.5">
                    {product.starchPct.toFixed(1)} %
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#FBF7F8] border border-[#E7DED9]">
                  <div className="text-xs text-[#626262]">Cukr</div>
                  <div className="font-mono text-base font-medium text-[#000100] tabular-nums mt-0.5">
                    {product.sugarPct.toFixed(1)} %
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#FBF7F8] border border-[#E7DED9]">
                  <div className="text-xs text-[#626262]">Hrubý protein</div>
                  <div className="font-mono text-base font-medium text-[#000100] tabular-nums mt-0.5">
                    {product.proteinPct.toFixed(1)} %
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#FBF7F8] border border-[#E7DED9]">
                  <div className="text-xs text-[#626262]">Strav. energie</div>
                  <div className="font-mono text-base font-medium text-[#000100] tabular-nums mt-0.5">
                    {product.digestibleEnergyMj.toFixed(1)} MJ/kg
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#383838]">
                <span>{product.grainFree ? '✓ Bez obilovin' : '• Obsahuje obiloviny'}</span>
                <span>{product.soakable ? '✓ Vhodné k namáčení' : '• Podávat v suchém stavu'}</span>
                <span>{product.suitableForMetabolic ? '✓ Vhodné při EMS / PPID' : '• Nevhodné při EMS'}</span>
                <span>{product.suitableForUlcers ? '✓ Šetrné k žaludku' : '• Nevhodné při vředech'}</span>
              </div>
            </div>

            <div className="border-t border-[#E7DED9] pt-4 flex flex-wrap items-center justify-between gap-3">
              <a
                href={product.urlSlug}
                target="_top"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E65D0E] hover:text-[#EE8906] hover:underline"
              >
                <span>Otevřít detail na krmeniprokone.cz</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-[6px] text-xs font-semibold text-[#383838] bg-[#FBF7F8] border border-[#E7DED9] hover:border-[#000100] cursor-pointer"
              >
                Zavřít
              </button>
            </div>
          </div>
        )}

        {!product && category && (
          <div className="p-6 space-y-5">
            <div>
              <h3 className="font-display text-2xl font-bold text-[#000100]">
                {category.name}
              </h3>
              <p className="text-sm text-[#383838] mt-2 leading-relaxed">
                {category.description}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#626262]">
                Produkty v této kategorii
              </div>
              {allProducts
                .filter((p) => p.categoryId === category.id)
                .map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-lg bg-[#FBF7F8] border border-[#E7DED9] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProduct(item)}
                      className="text-left flex-1 cursor-pointer flex items-center gap-3"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded bg-white border border-[#E7DED9] object-contain p-1 shrink-0"
                      />
                      <div>
                        <div className="text-xs text-[#626262]">
                          {item.brand} · Škrob + cukr {(item.starchPct + item.sugarPct).toFixed(1)} %
                        </div>
                        <div className="text-sm font-semibold text-[#000100] hover:text-[#E65D0E] mt-0.5">
                          {item.name}
                        </div>
                      </div>
                    </button>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="font-mono text-sm font-medium text-[#000100] tabular-nums">
                          {item.priceCzk.toLocaleString('cs-CZ')} Kč
                        </div>
                        <div className={`text-xs ${item.inStock ? 'text-[#038439]' : 'text-[#BF0000]'}`}>
                          {item.inStock ? 'Skladem' : 'Vyprodáno'}
                        </div>
                      </div>
                      {item.inStock && (
                        <button
                          type="button"
                          onClick={() => onAddToCart(item, 1)}
                          className="px-3.5 py-2 rounded-[6px] text-xs font-semibold text-white bg-[#E65D0E] hover:bg-[#EE8906] cursor-pointer whitespace-nowrap"
                        >
                          {addedProductId === item.id ? 'Přidáno ✓' : 'Do košíku'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>

            <div className="pt-2 border-t border-[#E7DED9] flex items-center justify-between">
              <a
                href={category.urlSlug}
                target="_top"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E65D0E] hover:underline"
              >
                <span>Zobrazit celou kategorii na krmeniprokone.cz</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
