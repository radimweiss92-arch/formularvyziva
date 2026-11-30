export interface ShoptetCartPayload {
  action: 'shoptetAddToCart';
  productCode: string;
  priceId?: string;
  amount: number;
  productName: string;
  productUrl?: string;
}

export function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function hasEmbedQueryParam(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('embed') === '1' || params.get('shoptet') === '1';
}

export function postResizeToShoptet(height: number): void {
  if (typeof window === 'undefined' || !isRunningInIframe()) return;
  try {
    window.parent.postMessage(
      {
        action: 'kpkResize',
        type: 'kpkResize',
        height: Math.ceil(height),
      },
      '*'
    );
  } catch {
    // ignore cross-origin errors
  }
}

export function sendAddToCartToShoptet(payload: Omit<ShoptetCartPayload, 'action'>): boolean {
  if (typeof window === 'undefined') return false;
  const message: ShoptetCartPayload = {
    action: 'shoptetAddToCart',
    ...payload,
  };

  if (isRunningInIframe()) {
    try {
      window.parent.postMessage(message, '*');
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function generateShoptetIframeHtml(appUrl: string): string {
  const cleanUrl = appUrl.replace(/\/+$/, '');
  return `<!-- Vložte do Shoptetu: Vzhled a obsah -> Články / Informační stránky -> HTML zdroj -->
<div id="kpk-dotaznik-wrap" style="width:100%;max-width:1160px;margin:0 auto;">
  <iframe
    id="kpk-dotaznik-iframe"
    src="${cleanUrl}/?embed=1"
    title="Výživový dotazník krmeniprokone.cz"
    style="width:100%;min-height:820px;border:0;display:block;overflow:hidden;background:transparent;"
    loading="lazy"
    allow="clipboard-write"
  ></iframe>
</div>`;
}

export function generateShoptetBridgeScript(appOrigin: string): string {
  let origin = appOrigin;
  try {
    origin = new URL(appOrigin).origin;
  } catch {
    // keep raw string
  }

  return `<!-- Vložte do Shoptetu: Vzhled a obsah -> Editor -> HTML kód -> Zápatí (před </body>) -->
<script>
(function () {
  var ALLOWED_ORIGIN = '${origin}';
  var iframeEl = document.getElementById('kpk-dotaznik-iframe');

  window.addEventListener('message', function (event) {
    if (event.origin !== ALLOWED_ORIGIN) return;
    var data = event.data || {};

    // 1. Automatické přizpůsobení výšky iframe bez druhého posuvníku
    if (data.action === 'kpkResize' && iframeEl && typeof data.height === 'number') {
      iframeEl.style.height = Math.max(680, data.height + 16) + 'px';
      return;
    }

    // 2. Přímé vložení doporučeného krmiva do košíku Shoptetu
    if (data.action === 'shoptetAddToCart') {
      if (typeof shoptet !== 'undefined' && shoptet.cartShared && typeof shoptet.cartShared.addToCart === 'function') {
        var cartPayload = { amount: data.amount || 1 };
        if (data.priceId) {
          cartPayload.priceId = Number(data.priceId) || data.priceId;
        } else if (data.productCode) {
          cartPayload.productCode = data.productCode;
        }

        shoptet.cartShared.addToCart(cartPayload, false);

        if (event.source) {
          event.source.postMessage({
            action: 'shoptetCartAdded',
            productCode: data.productCode,
            amount: cartPayload.amount
          }, event.origin);
        }
      } else if (data.productUrl) {
        // Záložní přesměrování na detail produktu, pokud není API košíku dostupné
        window.location.href = data.productUrl;
      }
    }
  });
})();
</script>`;
}
