import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, ShoppingBag } from 'lucide-react';
import { FeedCategory, FeedProduct } from '../types/questionnaire';

interface CatalogViewProps {
  products: FeedProduct[];
  categories: FeedCategory[];
  onInspectProduct: (product: FeedProduct) => void;
  onAddToCart: (product: FeedProduct, amount: number) => void;
  addedProductId: string | null;
}

const FORM_LABEL: Record<FeedProduct['form'], string> = {
  balancer: 'Balancer',
  granule: 'Granule',
  musli: 'Müsli / řezanka',
  mash: 'Mash / slobber',
};

export const CatalogView: React.FC<CatalogViewProps> = ({
  products,
  categories,
  onInspectProduct,
  onAddToCart,
  addedProductId,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [onlyLowStarch, setOnlyLowStarch] = useState(false);
  const [onlyGrainFree, setOnlyGrainFree] = useState(false);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (onlyLowStarch && p.starchPct + p.sugarPct > 10) return false;
      if (onlyGrainFree && !p.grainFree) return false;
      return true;
    });
  }, [products, selectedCategory, onlyLowStarch, onlyGrainFree]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2 max-w-2xl">
        <div className="text-xs font-mono uppercase tracking-wider text-[#E65D0E] font-semibold">
          Sortiment krmeniprokone.cz
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#000100]">
          Katalog krmiv pro koně
        </h1>
        <p className="text-sm text-[#626262] leading-relaxed">
          Nizozemská krmiva VOERMEESTERS, MASTERS a VENTE bez GMO s možností přímého vložení do košíku.
        </p>
      </div>

      {/* Interactive Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#E7DED9]">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 rounded-[6px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#000100] text-white'
                : 'bg-white border border-[#E7DED9] text-[#383838] hover:border-[#000100]'
            }`}
          >
            Všechny kategorie ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 rounded-[6px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[#000100] text-white'
                  : 'bg-white border border-[#E7DED9] text-[#383838] hover:border-[#000100]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setOnlyLowStarch((v) => !v)}
            className={`px-3.5 py-2 rounded-[6px] text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer ${
              onlyLowStarch
                ? 'bg-[#FFF6EB] border-[#E65D0E] text-[#E65D0E]'
                : 'bg-white border-[#E7DED9] text-[#626262] hover:text-[#000100]'
            }`}
          >
            Škrob + cukr pod 10 %
          </button>
          <button
            type="button"
            onClick={() => setOnlyGrainFree((v) => !v)}
            className={`px-3.5 py-2 rounded-[6px] text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer ${
              onlyGrainFree
                ? 'bg-[#FFF6EB] border-[#E65D0E] text-[#E65D0E]'
                : 'bg-white border-[#E7DED9] text-[#626262] hover:text-[#000100]'
            }`}
          >
            Bez obilovin
          </button>
        </div>
      </div>

      {/* 3-Column Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="py-12 text-center border border-[#E7DED9] rounded-xl bg-white">
          <p className="text-sm text-[#626262]">
            Zvoleným filtrům neodpovídá žádný produkt.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => {
            const isAdded = addedProductId === product.id;
            return (
              <article
                key={product.id}
                className="group rounded-[20px] border border-[#E7DED9] bg-white overflow-hidden shadow-[0_6px_24px_-12px_rgba(36,28,24,0.06)] hover:border-[#E65D0E]/50 hover:shadow-[0_14px_34px_-14px_rgba(36,28,24,0.12)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
              >
                <div
                  onClick={() => onInspectProduct(product)}
                  className="aspect-[4/3] bg-[#FDFBFA] overflow-hidden border-b border-[#EFE7E3] p-5 flex items-center justify-center cursor-pointer"
                >
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-200"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#626262]">
                      <span>{product.brand} · {FORM_LABEL[product.form]}</span>
                      <span className={product.inStock ? 'text-[#038439] font-medium' : 'text-[#BF0000] font-medium'}>
                        {product.inStock ? 'Skladem' : 'Vyprodáno'}
                      </span>
                    </div>
                    <h2
                      onClick={() => onInspectProduct(product)}
                      className="text-base font-semibold text-[#000100] hover:text-[#E65D0E] leading-snug cursor-pointer"
                    >
                      {product.name}
                    </h2>
                    <p className="text-xs text-[#626262] line-clamp-2 leading-relaxed">
                      {product.shortDescription}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#F5EBEA] flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-semibold text-[#000100] tabular-nums">
                        {product.priceCzk.toLocaleString('cs-CZ')} Kč
                      </span>
                      <span className="text-xs text-[#626262] ml-1.5 tabular-nums">
                        / {product.packageWeightKg} kg
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {product.inStock && (
                        <button
                          type="button"
                          onClick={() => onAddToCart(product, 1)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] text-xs font-semibold text-white bg-[#E65D0E] hover:bg-[#EE8906] cursor-pointer"
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>V košíku</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>Do košíku</span>
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onInspectProduct(product)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#626262] hover:text-[#000100] cursor-pointer"
                        aria-label={`Detail ${product.name}`}
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
