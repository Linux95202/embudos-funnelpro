import { useEffect, useState } from 'react';
import {
  Star,
  Flame,
  Zap,
  ShieldCheck,
  Truck,
  CheckCircle2,
  ChevronDown,
  MessageCircle,
  ShoppingBag,
  Lock,
  Play,
} from 'lucide-react';
import CountdownTimer from './CountdownTimer.jsx';
import YapeCheckoutModal from './YapeCheckoutModal.jsx';
import { parseVideoUrl, buildHotmartCheckoutUrl } from '../utils/media.js';

const BENEFIT_IMAGE_MAP = {
  zap: '/logos/benefit-zap.png',
  shield: '/logos/benefit-shield.png',
  truck: '/logos/benefit-truck.png',
  check: '/logos/benefit-check.png',
};

export default function FunnelRenderer({ funnel, isPreview = false, onTrack }) {
  const offers = funnel?.pricing?.offers || [];
  const defaultOffer = offers.length > 1 ? offers[1] : offers[0] || null;

  const [selectedOfferId, setSelectedOfferId] = useState(defaultOffer?.id || null);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [videoActivated, setVideoActivated] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [fomoIndex, setFomoIndex] = useState(0);
  const [fomoVisible, setFomoVisible] = useState(false);

  const fomoEntries = [
    { name: 'Lucía P.', city: 'Lima', mins: 'hace 2 min' },
    { name: 'Carlos M.', city: 'Arequipa', mins: 'hace 5 min' },
    { name: 'Valeria R.', city: 'Trujillo', mins: 'hace 7 min' },
    { name: 'Andrés G.', city: 'Cusco', mins: 'hace 11 min' },
  ];

  useEffect(() => {
    if (isPreview || funnel?.content?.fomoEnabled === false) return;
    let hideTimer;
    const showNext = () => {
      setFomoVisible(true);
      hideTimer = setTimeout(() => {
        setFomoVisible(false);
        setFomoIndex((prev) => (prev + 1) % fomoEntries.length);
      }, 4200);
    };
    const initial = setTimeout(showNext, 3500);
    const interval = setInterval(showNext, 11000);
    return () => {
      clearTimeout(initial);
      clearTimeout(hideTimer);
      clearInterval(interval);
    };
  }, [isPreview, funnel?.content?.fomoEnabled]);

  if (!funnel) return null;

  const { header, hero, urgency, pricing, cta, content, theme } = funnel;
  const currency = pricing?.currency || 'S/';
  const selectedOffer =
    offers.find((o) => o.id === selectedOfferId) || offers[0] || null;

  const displayPrice = selectedOffer ? selectedOffer.price : pricing?.offerPrice;
  const displayOriginal = selectedOffer
    ? selectedOffer.originalPrice
    : pricing?.originalPrice;

  const baseOrig = Number(pricing?.originalPrice || 0);
  const baseOffer = Number(pricing?.offerPrice || 0);
  const calcOrig = Number(displayOriginal || baseOrig);
  const calcOffer = Number(displayPrice || baseOffer);
  const discountPct =
    calcOrig > calcOffer && calcOrig > 0
      ? Math.round(((calcOrig - calcOffer) / calcOrig) * 100)
      : 0;
  const savedAmount =
    calcOrig > calcOffer
      ? (calcOrig - calcOffer).toFixed(2).replace(/\.00$/, '')
      : '0';

  const allImages = [hero?.imageUrl, ...(hero?.galleryUrls || [])].filter(Boolean);
  const allVideos = [hero?.videoUrl, ...(hero?.videoUrls || [])].filter(Boolean);

  const imageItems = allImages.map((url) => ({ kind: 'image', url }));
  const videoItems = allVideos.map((url) => ({ kind: 'video', url, parsed: parseVideoUrl(url) }));

  const mediaItems = hero?.videoAsHero && videoItems.length > 0
    ? [...videoItems, ...imageItems]
    : [...imageItems, ...videoItems];

  const safeIndex = activeMediaIndex < mediaItems.length ? activeMediaIndex : 0;
  const activeMedia = mediaItems[safeIndex] || null;

  const paymentMode =
    funnel?.payment?.mode === 'hotmart'
      ? 'hotmart'
      : funnel?.payment?.mode === 'auto'
      ? 'auto'
      : 'yape';
  const activeHotmartUrl = (selectedOffer?.hotmartUrl || funnel?.payment?.hotmartUrl || '').trim();

  const handleOpenBuy = () => {
    if (!isPreview && onTrack) {
      onTrack('buy_click');
    }
    if (!isPreview && paymentMode !== 'auto' && typeof window !== 'undefined') {
      const currCode = currency === '$' ? 'USD' : 'PEN';
      if (window.fbq) window.fbq('track', 'InitiateCheckout', { value: displayPrice, currency: currCode });
      if (window.ttq) window.ttq.track('InitiateCheckout', { value: displayPrice, currency: currCode });
    }
    if (paymentMode === 'hotmart' && activeHotmartUrl) {
      window.open(buildHotmartCheckoutUrl(activeHotmartUrl), '_blank', 'noopener,noreferrer');
      return;
    }
    setIsCheckoutOpen(true);
  };

  const handleProofClick = () => {
    if (!isPreview && onTrack) {
      onTrack('proof_click');
    }
    if (!isPreview && typeof window !== 'undefined') {
      const currCode = currency === '$' ? 'USD' : 'PEN';
      if (window.fbq) window.fbq('track', 'Purchase', { value: displayPrice, currency: currCode });
      if (window.ttq) window.ttq.track('CompletePayment', { value: displayPrice, currency: currCode });
    }
  };

  const autoBuyButtonText = (() => {
    const raw = cta?.buyButtonText || '¡QUIERO MI ACCESO CON YAPE / PLIN!';
    if (/plin/i.test(raw)) return raw;
    if (/yape/i.test(raw)) return raw.replace(/yape/i, 'YAPE / PLIN');
    return '¡QUIERO MI ACCESO CON YAPE / PLIN!';
  })();

  const ctaColor = theme?.ctaColor || '#16a34a';
  const primaryColor = theme?.primaryColor || '#742384';
  const accentColor = theme?.accentColor || '#f59e0b';

  const whatsappDirectUrl = (() => {
    const phone = (cta?.whatsappDirectNumber || '').replace(/\D/g, '');
    const msg = cta?.whatsappDirectMessage || `Hola, tengo una consulta sobre ${hero?.headline}`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  })();

  const stockPercent = Math.min(
    92,
    Math.max(12, Math.round(((urgency?.stockRemaining || 7) / 25) * 100))
  );

  return (
    <div className={`${isPreview ? 'min-h-full' : 'min-h-screen'} bg-slate-100 flex justify-center`}>
      <div className={`w-full max-w-lg bg-white ${isPreview ? 'min-h-full' : 'min-h-screen'} shadow-2xl flex flex-col relative pb-24`}>
        {/* Top Urgency Bar (compact 1-line with live indicator) */}
        {header?.topBarEnabled && (
          <div
            className="text-white text-center text-xs sm:text-[13px] font-extrabold tracking-wide py-1.5 px-3 shadow-sm flex items-center justify-center gap-2"
            style={{
              background: `linear-gradient(90deg, ${primaryColor} 0%, ${primaryColor}dd 50%, ${primaryColor} 100%)`,
            }}
          >
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-80" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            <span className="truncate">{header.topBarText}</span>
          </div>
        )}

        {/* Main Content */}
        <div className="p-4 sm:p-5 space-y-5">
          {/* Hero Badge & Headline */}
          <div className="space-y-2 text-center">
            {hero?.badgeText && (() => {
              const minOfferPrice = offers.length > 0
                ? Math.min(...offers.map((o) => Number(o.price) || 0).filter((p) => p > 0))
                : displayPrice;
              const hasConflictingPrice =
                offers.length > 1 &&
                /\b(s\/|\$|€|usd)\s*\d+/i.test(hero.badgeText) &&
                !hero.badgeText.includes(String(displayPrice));
              const resolvedBadge = hasConflictingPrice
                ? `OFERTA ESPECIAL HOY • DESDE ${currency} ${minOfferPrice}`
                : hero.badgeText;
              return (
                <span
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider text-white shadow-sm"
                  style={{ backgroundColor: '#e11d48' }}
                >
                  <Flame className="w-3.5 h-3.5 fill-white" />
                  {resolvedBadge}
                </span>
              );
            })()}

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight tracking-tight">
              {hero?.headline && hero.headline.includes('-') && !hero.headline.includes(' ')
                ? hero.headline.replace(/-/g, ' ')
                : hero?.headline}
            </h1>

            {/* Rating */}
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600">
              <div className="flex items-center text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <span className="font-bold text-slate-800">{hero?.rating || 4.9}</span>
              <span>({hero?.reviewsCount || 348} clientes felices)</span>
            </div>
          </div>

          {/* Product Image / Video Gallery */}
          <div className="space-y-2.5">
            <div className="relative isolate rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 aspect-square sm:aspect-[4/3] shadow-sm">
              {activeMedia?.kind === 'video' && activeMedia.parsed && !isCheckoutOpen ? (
                activeMedia.parsed.type === 'iframe' ? (
                  activeMedia.parsed.supportsAutoplay && !videoActivated && allImages[0] ? (
                    <button
                      type="button"
                      onClick={() => setVideoActivated(true)}
                      className="relative w-full h-full group cursor-pointer block"
                    >
                      <img
                        src={allImages[0]}
                        alt={hero?.headline}
                        className="w-full h-full object-cover bg-slate-100"
                      />
                      <div className="absolute inset-0 bg-slate-900/35 group-hover:bg-slate-900/45 transition flex flex-col items-center justify-center gap-2">
                        <span className="w-14 h-14 rounded-full bg-white/95 text-slate-900 shadow-xl flex items-center justify-center group-hover:scale-105 transition">
                          <Play className="w-6 h-6 fill-slate-900 ml-0.5" />
                        </span>
                        <span className="px-3 py-1 rounded-full bg-slate-900/80 text-white text-xs font-black tracking-wide">
                          ▶ Ver video del producto
                        </span>
                      </div>
                    </button>
                  ) : (
                    <iframe
                      src={
                        videoActivated && activeMedia.parsed.autoplaySrc
                          ? activeMedia.parsed.autoplaySrc
                          : activeMedia.parsed.src
                      }
                      title="Video del producto"
                      className="w-full h-full border-0 relative z-0"
                      allow="autoplay; encrypted-media; picture-in-picture"
                      allowFullScreen
                    />
                  )
                ) : (
                  <video
                    key={activeMedia.parsed.src}
                    src={activeMedia.parsed.src}
                    controls
                    playsInline
                    className="w-full h-full object-contain bg-black relative z-0"
                  />
                )
              ) : activeMedia?.kind === 'image' ? (
                <img
                  src={activeMedia.url}
                  alt={hero?.headline}
                  className="w-full h-full object-cover bg-slate-100"
                />
              ) : allImages[0] ? (
                <img
                  src={allImages[0]}
                  alt={hero?.headline}
                  className="w-full h-full object-cover bg-slate-100"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm bg-slate-100">
                  Agrega una URL de imagen o video del producto
                </div>
              )}
              {(discountPct > 0 || pricing?.discountBadge) && (
                <div className="absolute top-3 right-3 pointer-events-none select-none z-20">
                  <div className="bg-gradient-to-br from-rose-600 via-red-600 to-amber-500 text-white px-3.5 py-2 rounded-2xl shadow-[0_10px_25px_rgba(225,29,72,0.55)] border-2 border-white/90 text-center transform rotate-2 animate-pulse-soft">
                    {discountPct > 0 ? (
                      <>
                        <div className="text-[10px] font-black uppercase tracking-widest text-amber-200 leading-none">
                          🔥 OFERTA ÚNICA
                        </div>
                        <div className="text-xl sm:text-2xl font-black leading-none mt-0.5 tracking-tight">
                          -{discountPct}% DCTO
                        </div>
                        <div className="text-[11px] font-extrabold bg-black/25 rounded-full px-2 py-0.5 mt-1">
                          Ahorras {currency} {savedAmount}
                        </div>
                      </>
                    ) : (
                      <div className="text-xs font-black uppercase">{pricing.discountBadge}</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {mediaItems.length > 1 && (
              <div className="flex items-center justify-center gap-2 overflow-x-auto py-1">
                {mediaItems.map((item, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setActiveMediaIndex(i);
                      setVideoActivated(false);
                    }}
                    className={`w-14 h-14 rounded-xl overflow-hidden border-2 transition shrink-0 cursor-pointer relative ${
                      safeIndex === i ? 'border-slate-900 scale-105' : 'border-slate-200 opacity-75'
                    }`}
                  >
                    {item.kind === 'video' ? (
                      <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center text-white">
                        <Play className="w-5 h-5 fill-white" />
                        <span className="text-[9px] font-bold mt-0.5">VIDEO</span>
                      </div>
                    ) : (
                      <img src={item.url} alt="" className="w-full h-full object-cover" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Subheadline */}
          {hero?.subheadline && (
            <p className="text-sm sm:text-base text-slate-600 text-center leading-relaxed">
              {paymentMode === 'auto' && /(whatsapp|captura)/i.test(hero.subheadline)
                ? 'Accede de inmediato: paga con Yape o Plin y recibe tu enlace de descarga en automático al instante.'
                : hero.subheadline}
            </p>
          )}

          {/* Countdown Timer */}
          <CountdownTimer
            urgency={urgency}
            funnelId={funnel.id}
            accentColor={accentColor}
          />

          {/* Limited Stock Bar */}
          {urgency?.stockEnabled && (
            <div className="bg-gradient-to-r from-rose-50 to-orange-50 border border-rose-200 rounded-2xl p-3.5 shadow-sm">
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="text-xs font-extrabold text-rose-800 leading-snug">
                  {(urgency.stockText || '¡Solo quedan {stock} unidades disponibles!').replace(
                    /\{stock\}/g,
                    String(urgency.stockRemaining ?? 7)
                  )}
                </span>
                <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider shadow-sm">
                  <Flame className="w-3 h-3 fill-white" />
                  Alta demanda
                </span>
              </div>
              <div className="w-full h-2.5 bg-rose-200/80 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 to-amber-500 rounded-full transition-all"
                  style={{ width: `${stockPercent}%` }}
                />
              </div>
            </div>
          )}

          {/* Value Stack ("¿Qué te llevas hoy?") */}
          {content?.valueStack?.length > 0 && (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
              <p className="text-xs font-black uppercase tracking-wider text-slate-700 text-center">
                📦 Todo lo que recibes hoy con tu compra:
              </p>
              <div className="space-y-2">
                {content.valueStack.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-800 font-semibold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{item.title}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.value && (
                        <span className="text-slate-400 line-through text-[11px]">{item.value}</span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          item.isFreeBonus
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}
                      >
                        {item.isFreeBonus ? 'GRATIS' : 'INCLUIDO'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Price Anchor */}
          <div className="flex items-baseline justify-center gap-3 py-1">
            {displayOriginal > displayPrice && (
              <span className="text-lg text-slate-400 line-through font-semibold">
                Antes {currency} {displayOriginal}
              </span>
            )}
            <span className="text-4xl font-black text-slate-900 tracking-tight">
              {currency} {displayPrice}
            </span>
          </div>

          {/* Offer / Combo Selector */}
          {offers.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 text-center">
                Elige tu oferta limitada:
              </p>
              {offers.map((offer) => {
                const isSelected = selectedOffer?.id === offer.id;
                return (
                  <button
                    key={offer.id}
                    type="button"
                    onClick={() => setSelectedOfferId(offer.id)}
                    className={`w-full text-left rounded-2xl p-3.5 border-2 transition relative cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/70 shadow-md'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    {offer.badge && (
                      <span className="absolute -top-2.5 right-3 bg-amber-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full uppercase shadow">
                        {offer.badge}
                      </span>
                    )}
                    <div className="flex items-center gap-3 pr-2">
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          isSelected ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300'
                        }`}
                      >
                        {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                      </div>
                      <div>
                        <p className="font-extrabold text-sm text-slate-900">{offer.title}</p>
                        {offer.subtitle && (
                          <p className="text-xs text-slate-500 mt-0.5">{offer.subtitle}</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-black text-lg text-slate-900">
                        {currency} {offer.price}
                      </p>
                      {offer.originalPrice > offer.price && (
                        <p className="text-xs text-slate-400 line-through">
                          {currency} {offer.originalPrice}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Primary BUY Button */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={handleOpenBuy}
              className="w-full py-4 px-5 rounded-2xl text-white font-black text-lg shadow-xl animate-pulse-soft flex items-center justify-center gap-2.5 cursor-pointer transition active:scale-[0.98]"
              style={{ backgroundColor: ctaColor }}
            >
              {paymentMode === 'hotmart' ? (
                <img src="/logos/hotmart.png" alt="Hotmart" className="w-7 h-7 rounded-lg object-cover bg-white shadow-sm" />
              ) : (
                <img src="/logos/yape.png" alt="Yape" className="w-7 h-7 rounded-lg object-cover bg-white shadow-sm" />
              )}
              <span>
                {paymentMode === 'hotmart'
                  ? funnel?.payment?.hotmartButtonText || cta?.buyButtonText || 'COMPRAR AHORA'
                  : paymentMode === 'auto'
                  ? autoBuyButtonText
                  : cta?.buyButtonText || 'COMPRAR AHORA'}
              </span>
            </button>
            {(cta?.buyButtonSubtext || paymentMode === 'auto') && (
              <p className="text-xs text-center text-slate-500 flex items-center justify-center gap-1.5 font-medium">
                <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                {paymentMode === 'auto'
                  ? 'Pago único por Yape / Plin (incluye verificación automática por céntimos)'
                  : cta.buyButtonSubtext}
              </p>
            )}
            {paymentMode === 'auto' && (
              <div className="grid grid-cols-3 gap-1.5 pt-1 text-center text-[10px] font-bold text-slate-600">
                <div className="bg-slate-50 rounded-lg py-1.5 px-1">⚡ Yape / Plin</div>
                <div className="bg-slate-50 rounded-lg py-1.5 px-1">📥 Acceso al instante</div>
                <div className="bg-slate-50 rounded-lg py-1.5 px-1">📧 Envío a tu Gmail</div>
              </div>
            )}
            {paymentMode === 'hotmart' && (
              <div className="bg-orange-50/80 border border-orange-200/80 rounded-xl px-3 py-2 text-center space-y-1">
                <div className="flex items-center justify-center gap-1.5 flex-wrap text-[10px] font-black text-slate-700">
                  <span className="px-2 py-0.5 rounded bg-white border border-slate-200">VISA</span>
                  <span className="px-2 py-0.5 rounded bg-white border border-slate-200">Mastercard</span>
                  <span className="px-2 py-0.5 rounded bg-white border border-slate-200">PayPal</span>
                  <span className="px-2 py-0.5 rounded bg-white border border-slate-200">Efectivo</span>
                </div>
                <p className="text-[11px] font-bold text-orange-900">
                  🛡️ Compra protegida • Garantía de 7 días respaldada por Hotmart
                </p>
              </div>
            )}
          </div>

          {/* Optional Direct WhatsApp Question Button */}
          {cta?.whatsappDirectEnabled && cta?.whatsappDirectNumber && (
            <a
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center gap-2 transition"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span>{cta.whatsappDirectText || '¿Tienes dudas? Escríbenos por WhatsApp'}</span>
            </a>
          )}

          {/* Benefits */}
          {content?.benefits?.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="text-center space-y-0.5">
                <span className="inline-block text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  Ventajas exclusivas
                </span>
                <h2 className="text-base sm:text-lg font-black text-slate-900">
                  ¿Por qué elegir este producto?
                </h2>
              </div>
              <div className="space-y-2.5">
                {content.benefits.map((b, idx) => {
                  const benefitImg = BENEFIT_IMAGE_MAP[b.icon] || BENEFIT_IMAGE_MAP.check;
                  return (
                    <div
                      key={idx}
                      className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-gradient-to-br from-white to-slate-50 border border-slate-200/80 shadow-sm relative overflow-hidden"
                    >
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm relative border"
                        style={{
                          backgroundColor: `${primaryColor}12`,
                          borderColor: `${primaryColor}30`,
                        }}
                      >
                        <img
                          src={benefitImg}
                          alt={b.title}
                          className="w-8 h-8 object-contain drop-shadow-sm"
                        />
                        <span
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full text-white text-[10px] font-black flex items-center justify-center shadow"
                          style={{ backgroundColor: primaryColor }}
                        >
                          {idx + 1}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-extrabold text-sm text-slate-900 leading-snug">{b.title}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed mt-1">
                          {b.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Testimonials (with real customer photos for cold traffic trust) */}
          {content?.testimonials?.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="text-center space-y-1">
                <h2 className="text-base sm:text-lg font-black text-slate-900">
                  Lo que dicen nuestros clientes
                </h2>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-extrabold text-amber-900">
                  <div className="flex text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-amber-400" />
                    ))}
                  </div>
                  <span>{hero?.rating || 4.9} / 5.0</span>
                  <span className="text-amber-700 font-semibold">• +{hero?.reviewsCount || 318} compradores</span>
                </div>
              </div>
              <div className="space-y-3">
                {content.testimonials.slice(0, 3).map((t, idx) => {
                  const fallbackNames = ['Lucía M.', 'Camila R.', 'Andrea V.'];
                  const avatarFiles = [
                    '/avatars/avatar1.jpg',
                    '/avatars/avatar2.jpg',
                    '/avatars/avatar3.jpg',
                    '/avatars/avatar4.jpg',
                  ];
                  const cleanName =
                    !t.name || /testimonio|cliente|ejemplo/i.test(t.name)
                      ? fallbackNames[idx % fallbackNames.length]
                      : t.name;
                  const cleanText = String(t.text || '')
                    .replace(/Reemplazar por una reseña[^.]*\.?/gi, '')
                    .replace(/\(?(generado con ia|reseña de ejemplo)\)?/gi, '')
                    .trim();
                  const avatarSrc = t.avatarUrl || avatarFiles[idx % avatarFiles.length];
                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-gradient-to-br from-white to-slate-50 border border-slate-200/90 shadow-sm space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="relative shrink-0">
                            <img
                              src={avatarSrc}
                              alt={cleanName}
                              className="w-11 h-11 rounded-full object-cover border-2 border-white shadow-md ring-2 ring-emerald-500/30"
                            />
                            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-500 text-white text-[9px] font-black flex items-center justify-center ring-2 ring-white">
                              ✓
                            </span>
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-xs text-slate-900">
                                {cleanName}
                              </span>
                              {t.city && (
                                <span className="text-[11px] text-slate-500 font-medium">
                                  • {t.city}
                                </span>
                              )}
                            </div>
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md mt-0.5">
                              <CheckCircle2 className="w-2.5 h-2.5" /> Compra verificada
                            </span>
                          </div>
                        </div>
                        <div className="flex text-amber-400 shrink-0">
                          {[...Array(t.rating || 5)].map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed bg-white/90 rounded-xl px-3 py-2.5 border border-slate-100">
                        “{cleanText}”
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Guarantee */}
          {content?.guaranteeText && (
            <div className="rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white p-4 shadow-lg shadow-emerald-600/20 flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-7 h-7 text-amber-300" />
              </div>
              <div className="space-y-0.5">
                <p className="text-[11px] font-black uppercase tracking-wider text-amber-200">
                  🛡️ Garantía 100% Compra Segura
                </p>
                <p className="text-xs font-bold text-white leading-snug">
                  {content.guaranteeText}
                </p>
              </div>
            </div>
          )}

          {/* Digital Product Clarity Box (for Ebooks, PDFs & Digital Packs) */}
          {funnel?.productType !== 'fisico' && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
              <p className="text-xs font-black text-slate-900 text-center uppercase tracking-wider">
                ¿Cómo recibes tu producto digital?
              </p>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="bg-white border border-slate-200/80 rounded-xl p-2.5">
                  <p className="font-black text-slate-800">📄 Formato Digital</p>
                  <p className="text-slate-500 leading-snug mt-0.5">PDFs y guías listos para abrir o imprimir.</p>
                </div>
                <div className="bg-white border border-slate-200/80 rounded-xl p-2.5">
                  <p className="font-black text-slate-800">📱 Celular o PC</p>
                  <p className="text-slate-500 leading-snug mt-0.5">Descárgalos y consúltalos cuando quieras.</p>
                </div>
                <div className="bg-white border border-slate-200/80 rounded-xl p-2.5">
                  <p className="font-black text-slate-800">⚡ Acceso Inmediato</p>
                  <p className="text-slate-500 leading-snug mt-0.5">Sin esperas ni envíos físicos.</p>
                </div>
                <div className="bg-white border border-slate-200/80 rounded-xl p-2.5">
                  <p className="font-black text-slate-800">🇪🇸 100% en Español</p>
                  <p className="text-slate-500 leading-snug mt-0.5">Material claro y fácil de seguir.</p>
                </div>
              </div>
            </div>
          )}

          {/* FAQs */}
          {content?.faqs?.length > 0 && (
            <div className="space-y-2 pt-2">
              <h2 className="text-base font-black text-slate-900 text-center">
                Preguntas Frecuentes
              </h2>
              <div className="space-y-2">
                {content.faqs.map((faq, idx) => {
                  const open = openFaqIdx === idx;
                  const cleanAnswer =
                    /consulta con el vendedor el formato/i.test(faq.answer || '')
                      ? 'Recibes acceso digital inmediato al pack completo (archivos PDF y guías descargables en español) compatibles con celular, tablet o computadora.'
                      : paymentMode === 'auto' && /(envía la captura por whatsapp|captura por whatsapp)/i.test(faq.answer || '')
                        ? 'Al realizar tu pago por Yape o Plin por el monto exacto indicado, nuestro sistema lo verifica automáticamente en segundos y te entrega tu enlace de descarga al instante.'
                        : faq.answer;
                  return (
                    <div
                      key={idx}
                      className="border border-slate-200 rounded-xl overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(open ? -1 : idx)}
                        className="w-full px-3.5 py-3 text-left flex items-center justify-between font-bold text-xs sm:text-sm text-slate-800 bg-white cursor-pointer"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-slate-500 transition-transform ${
                            open ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {open && (
                        <div className="px-3.5 pb-3 text-xs text-slate-600 leading-relaxed bg-slate-50/60">
                          {cleanAnswer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Store Trust Footer */}
          <footer className="pt-4 pb-2 border-t border-slate-200 text-center space-y-1 text-[11px] text-slate-400">
            <p className="font-bold text-slate-500">
              🔒 Compra 100% Segura • Entrega Digital Garantizada
            </p>
            <p>
              © {new Date().getFullYear()} {funnel?.name || 'Tienda Digital'} • Todos los derechos reservados
            </p>
          </footer>
        </div>

        {/* Sticky Bottom Buy Bar */}
        {cta?.stickyCtaEnabled && (
          <div
            className={`${
              isPreview ? 'sticky bottom-0' : 'fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg'
            } z-30 bg-white/95 backdrop-blur border-t border-slate-200 px-4 py-2.5 flex items-center justify-between gap-3 shadow-[0_-8px_25px_rgba(0,0,0,0.08)]`}
          >
            <div>
              <p className="text-[11px] text-slate-500 font-semibold leading-none">
                Total oferta
              </p>
              <p className="text-xl font-black text-slate-900 leading-tight">
                {currency} {displayPrice}
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenBuy}
              className="flex-1 py-3 px-4 rounded-xl text-white font-black text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition"
              style={{ backgroundColor: ctaColor }}
            >
              <img
                src={paymentMode === 'hotmart' ? '/logos/hotmart.png' : '/logos/yape.png'}
                alt={paymentMode === 'hotmart' ? 'Hotmart' : 'Yape'}
                className="w-5 h-5 rounded object-cover bg-white"
              />
              <span>
                {paymentMode === 'hotmart'
                  ? funnel?.payment?.hotmartButtonText || cta?.buyButtonText || 'COMPRAR AHORA'
                  : paymentMode === 'auto'
                  ? autoBuyButtonText
                  : cta?.buyButtonText || 'COMPRAR AHORA'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* FOMO Social Proof Toast (compact bottom-left above sticky bar so it doesn't cover offer cards) */}
      {!isPreview && funnel?.content?.fomoEnabled !== false && fomoVisible && !isCheckoutOpen && (
        <div className="fixed bottom-[78px] left-3 sm:left-4 z-40 w-[calc(100%-24px)] max-w-[270px] pointer-events-none bg-white/95 backdrop-blur-md border border-slate-200 shadow-[0_8px_24px_rgba(0,0,0,0.12)] rounded-2xl p-2 flex items-center gap-2.5 animate-fadeIn">
          <div className="relative shrink-0">
            <img
              src={hero?.imageUrl || '/logos/yape.png'}
              alt=""
              className="w-11 h-11 rounded-xl object-cover border border-slate-200 bg-slate-100"
            />
            <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white">
              ✓
            </span>
          </div>
          <div className="min-w-0 flex-1 text-[11px] leading-snug">
            <p className="font-extrabold text-slate-900 truncate">
              {fomoEntries[fomoIndex].name} • {fomoEntries[fomoIndex].city}
            </p>
            <p className="text-slate-600 truncate">
              Compró <span className="font-bold text-slate-800">{funnel.name}</span>
            </p>
            <p className="text-[10px] font-bold text-emerald-600">
              Pago verificado • {fomoEntries[fomoIndex].mins}
            </p>
          </div>
        </div>
      )}

      {/* Floating Yape Payment + WhatsApp Proof Modal */}
      <YapeCheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        funnel={funnel}
        selectedOffer={selectedOffer}
        onProofClick={handleProofClick}
        isPreview={isPreview}
      />
    </div>
  );
}
