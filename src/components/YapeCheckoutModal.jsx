import { useEffect, useRef, useState } from 'react';
import { X, Copy, Check, ShieldCheck, Smartphone, ExternalLink, Clock, RefreshCw, Download } from 'lucide-react';
import { buildHotmartCheckoutUrl } from '../utils/media.js';
import DeliverySuccessAnimation from './DeliverySuccessAnimation.jsx';

export default function YapeCheckoutModal({
  isOpen,
  onClose,
  funnel,
  selectedOffer,
  onProofClick,
  isPreview = false,
}) {
  const [copied, setCopied] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);
  const [customerEmail, setCustomerEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [emailConsent, setEmailConsent] = useState(true);
  const [activeMethod, setActiveMethod] = useState('yape');
  const [autoChannel, setAutoChannel] = useState('yape');
  const [autoOrder, setAutoOrder] = useState(null);
  const [autoLoading, setAutoLoading] = useState(false);
  const [autoSecondsLeft, setAutoSecondsLeft] = useState(300);
  const [autoVerified, setAutoVerified] = useState(false);
  const [autoDeliveryUrl, setAutoDeliveryUrl] = useState('');
  const [autoChecking, setAutoChecking] = useState(false);
  const [autoNotice, setAutoNotice] = useState('');
  const [pollCount, setPollCount] = useState(0);
  const [gmailConfirmed, setGmailConfirmed] = useState(false);
  const purchaseFiredRef = useRef(false);

  const isValidGmail = (val) => /^[^\s@]+@gmail\.com$/i.test(String(val || '').trim());
  const gmailOk = isValidGmail(customerEmail);

  const isAutoMode = funnel?.payment?.mode === 'auto';

  const createAutoOrder = async (channelOverride) => {
    if (!funnel) return;
    const ch = channelOverride || autoChannel;
    const amountVal = selectedOffer ? selectedOffer.price : funnel?.pricing?.offerPrice || 0;
    const offerTitleVal = selectedOffer ? selectedOffer.title : funnel.name;
    const productNameVal = funnel?.hero?.headline || funnel.name;
    const currVal = funnel?.pricing?.currency || 'S/';

    const resolvedDeliveryUrl = selectedOffer?.autoDeliveryUrl || funnel?.payment?.autoDeliveryUrl || '';
    setAutoVerified(false);
    setAutoNotice('');
    setPollCount(0);
    setAutoDeliveryUrl(resolvedDeliveryUrl);

    if (isPreview) {
      const cents = 0.14;
      setAutoOrder({
        orderCode: 'FP-849201',
        baseAmount: Number(amountVal),
        cents,
        exactAmount: Number((Number(amountVal) + cents).toFixed(2)),
        currency: currVal,
        productName: productNameVal,
        offerTitle: offerTitleVal,
        expiresAt: Date.now() + 5 * 60 * 1000,
      });
      setAutoSecondsLeft(300);
      return;
    }

    setAutoLoading(true);
    try {
      const res = await fetch('/api/autopay/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          funnelId: funnel.id,
          slug: funnel.slug,
          offerId: selectedOffer?.id || '',
          productName: productNameVal,
          offerTitle: offerTitleVal,
          baseAmount: amountVal,
          currency: currVal,
          autoDeliveryUrl: resolvedDeliveryUrl,
          channel: ch,
          customerEmail: customerEmail.trim(),
          emailConsent,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setAutoOrder(data);
        setAutoSecondsLeft(Math.max(0, Math.floor((data.expiresAt - Date.now()) / 1000)));
      } else {
        setAutoNotice(`⚠️ ${data.error || 'No se pudo iniciar el pedido.'}`);
      }
    } finally {
      setAutoLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      setAutoOrder(null);
      setAutoVerified(false);
      setGmailConfirmed(false);
      setEmailError('');
      purchaseFiredRef.current = false;
    } else if (isAutoMode) {
      setAutoOrder(null);
      setAutoVerified(false);
      setGmailConfirmed(false);
      setEmailError('');
      purchaseFiredRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isAutoMode, selectedOffer?.id]);

  // 5-minute countdown timer
  useEffect(() => {
    if (!isOpen || !isAutoMode || !autoOrder || autoVerified) return;
    const interval = setInterval(() => {
      const rem = Math.max(0, Math.floor((autoOrder.expiresAt - Date.now()) / 1000));
      setAutoSecondsLeft(rem);
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen, isAutoMode, autoOrder, autoVerified]);

  const onProofClickRef = useRef(onProofClick);
  onProofClickRef.current = onProofClick;

  // Auto-verification polling every 4s + instant check when user returns from Yape/Plin app
  useEffect(() => {
    if (!isOpen || !isAutoMode || !autoOrder?.orderCode || isPreview || autoVerified) {
      return;
    }

    let inFlight = false;
    const checkStatus = async (forceFinal = false) => {
      if (inFlight) return;
      if (!forceFinal && autoOrder.expiresAt && Date.now() > autoOrder.expiresAt + 10000) return;
      inFlight = true;
      try {
        setPollCount((c) => c + 1);
        const res = await fetch(
          `/api/autopay/status/${encodeURIComponent(autoOrder.orderCode)}?_t=${Date.now()}`,
          { cache: 'no-store' }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (data.status === 'ACCEPTED' || data.verified === true) {
          setAutoVerified(true);
          setAutoNotice('');
          if (data.deliveryUrl) setAutoDeliveryUrl(data.deliveryUrl);
          if (!purchaseFiredRef.current && onProofClickRef.current) {
            purchaseFiredRef.current = true;
            onProofClickRef.current();
          }
        }
      } catch {
        // Ignore transient poll errors
      } finally {
        inFlight = false;
      }
    };

    const handleResume = () => {
      if (document.visibilityState === 'visible') {
        checkStatus(true);
      }
    };

    const poll = setInterval(() => checkStatus(false), 4000);
    window.addEventListener('focus', handleResume);
    document.addEventListener('visibilitychange', handleResume);

    return () => {
      clearInterval(poll);
      window.removeEventListener('focus', handleResume);
      document.removeEventListener('visibilitychange', handleResume);
    };
  }, [isOpen, isAutoMode, autoOrder?.orderCode, autoOrder?.expiresAt, isPreview, autoVerified]);

  const handleManualConfirm = async () => {
    if (!autoOrder?.orderCode || isPreview) return;
    setAutoChecking(true);
    setAutoNotice('');
    try {
      const res = await fetch(`/api/autopay/confirm/${encodeURIComponent(autoOrder.orderCode)}`, {
        method: 'POST',
      });
      const data = await res.json();
      if (data.status === 'ACCEPTED' || data.verified === true) {
        setAutoVerified(true);
        if (data.deliveryUrl) setAutoDeliveryUrl(data.deliveryUrl);
        if (!purchaseFiredRef.current && onProofClickRef.current) {
          purchaseFiredRef.current = true;
          onProofClickRef.current();
        }
      } else {
        setAutoNotice(
          `⚠️ Aún no se detecta el abono (${data.status || 'PENDIENTE'}). Sigue esperando unos segundos o verifica que transferiste exactamente ${currency} ${autoOrder.exactAmount.toFixed(2)}.`
        );
      }
    } catch {
      setAutoNotice('⚠️ Error de conexión al verificar. Intenta nuevamente en unos segundos.');
    } finally {
      setAutoChecking(false);
    }
  };

  if (!isOpen || !funnel) return null;

  const { payment, pricing, hero } = funnel;
  const currency = pricing?.currency || 'S/';
  const amount = selectedOffer ? selectedOffer.price : pricing?.offerPrice || 0;
  const offerTitle = selectedOffer ? selectedOffer.title : funnel.name;
  const hotmartUrl = (selectedOffer?.hotmartUrl || payment?.hotmartUrl || '').trim();
  const showMethodTabs = false;
  const currentTab = isAutoMode ? 'auto' : payment?.mode === 'hotmart' ? 'hotmart' : 'yape';

  const cleanNumber = (payment?.yapeNumber || '').replace(/\s+/g, '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cleanNumber || payment?.yapeNumber || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleDownloadQr = async (qrUrl) => {
    if (!qrUrl) return;
    try {
      if (qrUrl.startsWith('data:')) {
        const a = document.createElement('a');
        a.href = qrUrl;
        a.download = `QR-Pago-${autoOrder?.orderCode || 'Yape-Plin'}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        return;
      }
      const res = await fetch(qrUrl);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `QR-Pago-${autoOrder?.orderCode || 'Yape-Plin'}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
    } catch {
      window.open(qrUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const buildWhatsappUrl = () => {
    const phone = (payment?.proofWhatsappNumber || '').replace(/\D/g, '');
    const template =
      payment?.proofMessageTemplate ||
      'Hola! Acabo de realizar mi pago por Yape de {monto} por "{producto}" ({oferta}). Adjunto mi captura de pago para verificación y envío.';
    let message = template
      .replace(/\{monto\}/g, `${currency} ${amount}`)
      .replace(/\{producto\}/g, hero?.headline || funnel.name)
      .replace(/\{oferta\}/g, offerTitle);
    if (customerEmail.trim()) {
      message += `\nMi correo: ${customerEmail.trim()}`;
    }
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  };

  const handleProofClick = (e) => {
    if (!gmailOk) {
      if (e && e.preventDefault) e.preventDefault();
      setEmailError('⚠️ Ingresa tu correo @gmail.com para poder entregarte el producto.');
      return;
    }
    setEmailError('');
    if (!isPreview) {
      fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          funnelId: funnel.id,
          funnelName: funnel.name,
          slug: funnel.slug,
          customerEmail: customerEmail.trim(),
          emailConsent,
          customerName: customerEmail.trim() ? customerEmail.split('@')[0] : 'Cliente WhatsApp',
          customerContact: customerEmail.trim(),
          offerTitle,
          amount,
          currency,
        }),
      }).catch(() => {});
    }
    if (onProofClick) onProofClick();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm p-0 sm:p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Payment Header */}
        <div
          className="px-4 py-3 sm:px-5 sm:py-4 text-white flex items-center justify-between shrink-0"
          style={{
            background:
              currentTab === 'hotmart'
                ? 'linear-gradient(135deg, #f04e23 0%, #c8320b 100%)'
                : 'linear-gradient(135deg, #742384 0%, #5a1868 100%)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <img
              src={
                currentTab === 'hotmart'
                  ? '/logos/hotmart.png'
                  : currentTab === 'auto' && autoChannel === 'plin'
                  ? '/logos/yape.png'
                  : '/logos/yape.png'
              }
              alt={currentTab === 'hotmart' ? 'Hotmart' : 'Yape / Plin'}
              className="w-10 h-10 rounded-xl object-cover shadow-md border border-white/25 bg-white"
            />
            <div>
              <h3 className="font-extrabold text-base leading-tight">
                {currentTab === 'hotmart'
                  ? 'Paga seguro con Hotmart'
                  : currentTab === 'auto'
                  ? 'Pago Automático Yape / Plin'
                  : 'Paga rápido con Yape'}
              </h3>
              <p className="text-xs text-white/85">
                {currentTab === 'hotmart'
                  ? 'Acceso inmediato a tu correo'
                  : currentTab === 'auto'
                  ? 'Verificación y entrega en automático'
                  : 'Verificación inmediata por WhatsApp'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-5 overflow-y-auto space-y-3 sm:space-y-4">
          {/* Method Switcher (when mode === 'both') */}
          {showMethodTabs && (
            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => setActiveMethod('yape')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
                  currentTab === 'yape'
                    ? 'bg-white text-[#742384] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <img src="/logos/yape.png" alt="" className="w-4 h-4 rounded" />
                <span>Yape (Perú)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMethod('hotmart')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
                  currentTab === 'hotmart'
                    ? 'bg-white text-orange-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <img src="/logos/hotmart.png" alt="" className="w-4 h-4 rounded" />
                <span>Tarjeta / Hotmart</span>
              </button>
            </div>
          )}

          {/* Order summary (shown for standard Yape or Hotmart, AutoPay has its own summary) */}
          {currentTab !== 'auto' && (
            <div className="bg-purple-50 border border-purple-200 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="pr-3">
                <p className="text-[11px] uppercase font-bold tracking-wider text-purple-700">
                  Tu pedido seleccionado
                </p>
                <p className="text-sm font-bold text-slate-900 line-clamp-1">{offerTitle}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11px] text-slate-500">Total a pagar</p>
                <p className="text-2xl font-black text-[#742384]">
                  {currency} {amount}
                </p>
              </div>
            </div>
          )}

          {currentTab === 'auto' ? (
            <div className="space-y-3.5">
              {/* AutoPay Verified Success State with HTML/CSS Delivery Courier Animation */}
              {autoVerified ? (
                <div className="animate-bounce-in bg-gradient-to-br from-emerald-50 via-white to-teal-50 border-2 border-emerald-400 rounded-3xl p-4 sm:p-5 text-center space-y-3.5 shadow-xl relative overflow-hidden">
                  <DeliverySuccessAnimation />

                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider shadow-sm">
                      ✓ Pago Aceptado en Automático
                    </span>
                    <h4 className="font-black text-xl text-emerald-950 leading-tight pt-1">
                      ¡Tu producto ya está listo!
                    </h4>
                  </div>

                  <div className="bg-white/90 border border-emerald-200 rounded-2xl p-3 text-xs text-slate-700 space-y-1">
                    <p>
                      Pedido <strong className="font-mono text-emerald-800">{autoOrder?.orderCode}</strong> •{' '}
                      <strong className="text-slate-900">
                        {currency} {autoOrder?.exactAmount?.toFixed(2)}
                      </strong>
                    </p>
                    <p className="font-bold text-slate-900 line-clamp-2">{autoOrder?.productName}</p>
                  </div>

                  {!gmailOk ? (
                    <div className="bg-white rounded-2xl p-3.5 border-2 border-amber-300 space-y-2.5 text-left shadow-sm">
                      <p className="text-xs font-extrabold text-amber-900">
                        📌 Ingresa tu correo @gmail.com (obligatorio) para desbloquear tu entrega:
                      </p>
                      <div className="relative flex items-center">
                        <img
                          src="/logos/gmail.svg"
                          alt=""
                          className="w-4 h-4 absolute left-3.5 pointer-events-none opacity-80"
                        />
                        <input
                          type="email"
                          required
                          value={customerEmail}
                          onChange={(e) => {
                            setCustomerEmail(e.target.value);
                            setEmailError('');
                          }}
                          placeholder="tucorreo@gmail.com"
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-amber-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!isValidGmail(customerEmail)) {
                            setEmailError('⚠️ Debe ser un correo válido terminado en @gmail.com');
                            return;
                          }
                          setEmailError('');
                          if (!isPreview && autoOrder?.orderCode) {
                            fetch(`/api/autopay/order/${encodeURIComponent(autoOrder.orderCode)}`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ customerEmail: customerEmail.trim(), emailConsent }),
                            }).catch(() => {});
                          }
                        }}
                        className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs cursor-pointer"
                      >
                        Confirmar correo Gmail y recibir producto
                      </button>
                      {emailError && <p className="text-[11px] font-bold text-rose-600">{emailError}</p>}
                    </div>
                  ) : autoDeliveryUrl ? (
                    <a
                      href={autoDeliveryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-glow-whatsapp inline-flex items-center justify-center gap-2.5 w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 text-white font-black text-sm shadow-lg"
                    >
                      <img src="/logos/delivery-gift.png" alt="" className="w-6 h-6 object-contain" />
                      <span>Acceder / Descargar mi producto ahora</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  ) : (
                    <p className="text-xs font-bold text-emerald-800 bg-white rounded-2xl p-3.5 border border-emerald-200">
                      🎁 Tu acceso ha sido enviado automáticamente a <strong>{customerEmail}</strong>. Revisa tu bandeja de Gmail.
                    </p>
                  )}
                </div>
              ) : autoLoading ? (
                <div className="py-6 px-3 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full border-4 border-purple-200 border-t-[#742384] animate-spin mx-auto" />
                  <div className="space-y-1">
                    <p className="text-sm font-black text-slate-900">
                      🔒 Preparando tu pago seguro...
                    </p>
                    <p className="text-xs text-slate-500">
                      Reservando tu código único de pedido y QR de Yape / Plin
                    </p>
                  </div>
                  <div className="bg-purple-50 border border-purple-200 rounded-2xl p-3 text-left space-y-1">
                    <p className="text-[10px] font-bold uppercase text-purple-700">Producto seleccionado</p>
                    <p className="text-xs font-extrabold text-slate-900 line-clamp-1">{hero?.headline || funnel.name}</p>
                    <p className="text-xs font-bold text-[#742384]">Precio base: {currency} {amount}</p>
                  </div>
                </div>
              ) : !gmailConfirmed && !autoOrder ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!gmailOk) {
                      setEmailError('Ingresa un correo válido que termine en @gmail.com');
                      return;
                    }
                    setEmailError('');
                    setGmailConfirmed(true);
                    if (!isPreview && typeof window !== 'undefined') {
                      const currCode = currency === '$' ? 'USD' : 'PEN';
                      if (window.fbq) window.fbq('track', 'InitiateCheckout', { value: amount, currency: currCode });
                      if (window.ttq) window.ttq.track('InitiateCheckout', { value: amount, currency: currCode });
                    }
                    createAutoOrder();
                  }}
                  className="py-2 space-y-3.5"
                >
                  <div className="bg-purple-50 border border-purple-200 rounded-2xl p-3.5 space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-wider text-purple-700">
                      Paso 1 de 2 • Tu acceso digital
                    </p>
                    <p className="text-sm font-black text-slate-900 leading-snug">
                      {offerTitle}
                    </p>
                    <p className="text-xs font-extrabold text-[#742384]">
                      Precio: {currency} {amount} (Pago único por Yape / Plin)
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-extrabold text-slate-800">
                      📧 ¿A qué correo <span className="text-[#742384]">@gmail.com</span> enviamos tu producto?
                    </label>
                    <div className="relative">
                      <span className="w-5 h-5 rounded bg-rose-50 text-rose-600 font-black text-[11px] flex items-center justify-center absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                        M
                      </span>
                      <input
                        type="email"
                        required
                        autoFocus
                        value={customerEmail}
                        onChange={(e) => {
                          setCustomerEmail(e.target.value);
                          if (emailError) setEmailError('');
                        }}
                        placeholder="tucorreo@gmail.com"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border-2 border-purple-200 focus:border-[#742384] text-sm bg-white focus:outline-none"
                      />
                    </div>
                    {emailError && (
                      <p className="text-[11px] font-bold text-rose-600">{emailError}</p>
                    )}
                    <p className="text-[11px] text-slate-500 leading-snug">
                      Apenas realices el pago por Yape o Plin, tu enlace se desbloquea aquí mismo y también llega a este Gmail.
                    </p>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#742384] to-purple-700 hover:from-[#5d1b6a] hover:to-purple-800 text-white font-black text-sm shadow-lg cursor-pointer transition active:scale-[0.98]"
                  >
                    ⚡ Continuar al pago Yape / Plin
                  </button>
                </form>
              ) : !autoOrder ? (
                <div className="py-6 text-center space-y-3">
                  <p className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3">
                    {autoNotice || 'No se pudo generar el pedido.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => createAutoOrder()}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                  >
                    Reintentar
                  </button>
                </div>
              ) : (
                <>
                  {/* 5-Minute Timer + Unique Order Code + Product Name (Compact Mobile Layout) */}
                  <div className="bg-slate-900 text-white rounded-2xl px-3.5 py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-slate-300 font-bold">
                          Pedido Único
                        </p>
                        <p className="text-sm sm:text-base font-mono font-black tracking-wide text-amber-300">
                          {autoOrder.orderCode}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] uppercase tracking-wider text-slate-300 font-bold flex items-center justify-end gap-1">
                          <Clock className="w-3 h-3 text-amber-400" /> Tiempo límite
                        </p>
                        <p className="text-base sm:text-lg font-mono font-black tabular-nums text-white">
                          {String(Math.floor(autoSecondsLeft / 60)).padStart(2, '0')}:
                          {String(autoSecondsLeft % 60).padStart(2, '0')}
                        </p>
                      </div>
                    </div>
                    <div className="border-t border-white/15 pt-1.5 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-200 truncate font-semibold">
                        📦 {selectedOffer?.title || selectedOffer?.label || autoOrder.productName}
                      </span>
                    </div>
                    <p className="text-[10px] text-emerald-300 font-semibold">
                      ⚡ Apenas pagues, tu descarga se desbloquea aquí mismo al instante.
                    </p>
                  </div>

                  {/* Exact Amount with Cents in Bright Fluorescent Red (Mobile Optimized) */}
                  <div className="bg-gradient-to-r from-[#FF0844] via-[#FF1E38] to-[#FF3B30] border-2 border-[#FF8599] rounded-2xl p-3 sm:p-3.5 space-y-1.5 text-white shadow-[0_0_20px_rgba(255,20,60,0.45)]">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[10px] sm:text-[11px] font-black text-amber-200 uppercase tracking-wider">
                          🚨 MONTO EXACTO (YAPE / PLIN):
                        </p>
                        <p className="text-2xl sm:text-3xl font-black text-white tabular-nums drop-shadow-sm leading-none mt-0.5">
                          {currency} {autoOrder.exactAmount.toFixed(2)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(autoOrder.exactAmount.toFixed(2));
                          setCopiedAmount(true);
                          setTimeout(() => setCopiedAmount(false), 2000);
                        }}
                        className="px-3 py-2 rounded-xl bg-white hover:bg-rose-50 text-[#FF0844] text-xs font-black shadow cursor-pointer shrink-0"
                      >
                        {copiedAmount ? '¡Copiado!' : 'Copiar monto'}
                      </button>
                    </div>
                    <p className="text-[10px] sm:text-[11px] text-white/95 leading-snug font-semibold bg-black/15 rounded-xl px-2.5 py-1.5">
                      💡 Los <strong>{currency} {autoOrder.cents.toFixed(2)}</strong> extras son para verificar y entregar tu producto en automático.
                    </p>
                  </div>

                  {/* QR Display: If autoShowNumber is ON show classic vertical QR+Number+Verified layout; if OFF keep compact QR-download layout */}
                  {(() => {
                    const chName = payment?.autoName || payment?.yapeName || payment?.plinName || '';
                    const chNum = payment?.autoNumber || payment?.yapeNumber || payment?.plinNumber || '';
                    const chQr = payment?.autoQrUrl || payment?.yapeQrUrl || payment?.plinQrUrl || '';
                    const showNum = Boolean(payment?.autoShowNumber) && Boolean(chNum);
                    const cleanChNum = chNum.replace(/\s+/g, '');

                    if (showNum) {
                      return (
                        <div className="space-y-3">
                          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-center">
                            {chQr ? (
                              <div className="inline-block bg-white p-2.5 rounded-2xl shadow-sm border border-slate-200 mb-2">
                                <img
                                  src={chQr}
                                  alt="Código QR Yape"
                                  className="w-44 h-44 object-contain mx-auto rounded-lg"
                                />
                              </div>
                            ) : (
                              <div className="w-44 h-44 mx-auto bg-slate-200 rounded-xl flex items-center justify-center text-slate-500 text-xs mb-2">
                                Sin QR configurado
                              </div>
                            )}
                            <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
                              Escanea el QR o yapea al número indicado por el monto exacto.
                            </p>
                          </div>

                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between bg-slate-100 rounded-xl px-3.5 py-2.5 border border-slate-200">
                              <div className="flex items-center gap-2.5">
                                <Smartphone className="w-4 h-4 text-[#742384]" />
                                <div>
                                  <p className="text-[11px] text-slate-500 font-medium">Número de Yape</p>
                                  <p className="text-base font-extrabold text-slate-900 tracking-wide">
                                    {chNum}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(cleanChNum || chNum);
                                  setCopied(true);
                                  setTimeout(() => setCopied(false), 2000);
                                }}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#742384] hover:bg-[#5d1b6a] text-white text-xs font-bold transition cursor-pointer"
                              >
                                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                {copied ? '¡Copiado!' : 'Copiar'}
                              </button>
                            </div>

                            <div className="bg-slate-100 rounded-xl px-3.5 py-2.5 border border-slate-200 flex items-center justify-between">
                              <div>
                                <p className="text-[11px] text-slate-500 font-medium">Titular que recibe el pago</p>
                                <p className="text-sm font-bold text-slate-900">
                                  {chName || 'No configurado'}
                                </p>
                              </div>
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                                Verificado
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-2.5">
                        <div className="bg-slate-50 border border-purple-200 rounded-2xl p-3 text-center space-y-2">
                          <div className="flex items-center justify-center gap-3">
                            {chQr ? (
                              <div className="bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm shrink-0">
                                <img
                                  src={chQr}
                                  alt="QR Yape / Plin"
                                  className="w-28 h-28 sm:w-36 sm:h-36 object-contain rounded-lg"
                                />
                              </div>
                            ) : (
                              <div className="w-28 h-28 bg-slate-200 rounded-xl flex items-center justify-center text-xs text-slate-500">
                                Sin QR
                              </div>
                            )}
                            <div className="text-left space-y-1.5 flex-1 min-w-0">
                              {chName && (
                                <p className="text-[11px] font-bold text-slate-600 leading-tight">
                                  Titular:<br />
                                  <span className="text-slate-900 font-black text-xs">{chName}</span>
                                </p>
                              )}
                              {chQr && (
                                <button
                                  type="button"
                                  onClick={() => handleDownloadQr(chQr)}
                                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#00F5A0] via-[#00E5B8] to-[#00D9F5] hover:brightness-105 text-slate-950 font-black text-xs shadow-[0_0_18px_rgba(0,229,184,0.55)] border border-white flex items-center justify-center gap-1.5 transition active:scale-[0.98] cursor-pointer"
                                >
                                  <Download className="w-4 h-4 stroke-[2.5] shrink-0" />
                                  <span>DESCARGAR QR</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Compact Fluorescent 2-Step Visual Instruction */}
                        <div className="rounded-2xl p-2.5 bg-gradient-to-r from-[#9D00FF] via-[#742384] to-[#E100FF] text-white shadow-md border border-fuchsia-300/60 space-y-1.5">
                          <div className="flex items-center gap-2 bg-black/25 rounded-xl px-2.5 py-1.5">
                            <img src="/logos/step-download.png" alt="Paso 1" className="w-6 h-6 object-contain shrink-0" />
                            <p className="text-[11px] leading-tight">
                              <strong className="text-[#00F5A0]">1. Descarga el QR</strong> a tu galería.
                            </p>
                          </div>
                          <div className="flex items-center gap-2 bg-black/25 rounded-xl px-2.5 py-1.5">
                            <img src="/logos/step-phone.png" alt="Paso 2" className="w-6 h-6 object-contain shrink-0" />
                            <p className="text-[11px] leading-tight">
                              <strong className="text-amber-300">2. En Yape/Plin:</strong> toca <strong>Escanear QR → Subir de galería</strong> e ingresa el <strong>monto exacto</strong>.
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Waiting / Ya pagué / Expired Status */}
                  {autoSecondsLeft > 0 ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                        <span>
                          Buscando tu pago en automático...{' '}
                          {pollCount > 0 ? `(revisión #${pollCount})` : ''}
                        </span>
                      </div>
                      {autoNotice && (
                        <p className="text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 leading-snug">
                          {autoNotice}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={handleManualConfirm}
                        disabled={autoChecking}
                        className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-md transition cursor-pointer disabled:opacity-60"
                      >
                        {autoChecking ? 'Verificando abono...' : '✅ Ya pagué'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => createAutoOrder()}
                      className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-900 text-white font-bold text-xs cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Tiempo agotado — Generar nuevo código y monto</span>
                    </button>
                  )}
                </>
              )}
            </div>
          ) : currentTab === 'hotmart' ? (
            <div className="space-y-4">
              <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 text-center space-y-2">
                <img src="/logos/hotmart.png" alt="Hotmart" className="w-12 h-12 mx-auto rounded-xl shadow-sm" />
                <h4 className="font-black text-sm text-slate-900">
                  Pago seguro vía Hotmart • Entrega Automática
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Paga con tarjeta de crédito/débito, PayPal o efectivo desde cualquier país y recibe tu acceso al instante en tu correo.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2">
                <div className="relative flex items-center">
                  <img
                    src="/logos/gmail.svg"
                    alt=""
                    className="w-4 h-4 absolute left-3.5 pointer-events-none opacity-80"
                  />
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Tu correo (ej. nombre@gmail.com)"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
                  />
                </div>
                <label className="flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={emailConsent}
                    onChange={(e) => setEmailConsent(e.target.checked)}
                    className="accent-orange-600 w-3.5 h-3.5 rounded"
                  />
                  <span>Acepto recibir mi acceso y ofertas VIP (cero spam)</span>
                </label>
              </div>

              <a
                href={buildHotmartCheckoutUrl(hotmartUrl, customerEmail)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleProofClick}
                className="w-full flex items-center justify-center gap-2.5 py-4 px-5 rounded-2xl bg-gradient-to-r from-orange-500 to-rose-600 hover:brightness-110 text-white font-black text-base shadow-lg shadow-orange-500/30 transition"
              >
                <img src="/logos/hotmart.png" alt="" className="w-6 h-6 rounded bg-white p-0.5" />
                <span>{payment?.hotmartButtonText || 'Ir a pagar en Hotmart'}</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              <div className="flex items-center justify-center gap-1.5 flex-wrap text-[10px] font-black text-slate-600 pt-1">
                <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200">VISA</span>
                <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200">Mastercard</span>
                <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200">PayPal</span>
                <span className="text-emerald-700 font-bold ml-1">• Garantía 7 días</span>
              </div>
            </div>
          ) : (
            <>

          {/* QR Code */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-center">
            {payment?.yapeQrUrl ? (
              <div className="inline-block bg-white p-2.5 rounded-2xl shadow-sm border border-slate-200 mb-2">
                <img
                  src={payment.yapeQrUrl}
                  alt="Código QR Yape"
                  className="w-44 h-44 object-contain mx-auto rounded-lg"
                />
              </div>
            ) : (
              <div className="w-44 h-44 mx-auto bg-slate-200 rounded-xl flex items-center justify-center text-slate-500 text-xs mb-2">
                Sin QR configurado
              </div>
            )}

            <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
              {payment?.yapeInstructions ||
                'Escanea el código QR desde tu app Yape o yapea al número indicado.'}
            </p>
          </div>

          {/* Recipient Details: Number & Name */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between bg-slate-100 rounded-xl px-3.5 py-2.5 border border-slate-200">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-4 h-4 text-[#742384]" />
                <div>
                  <p className="text-[11px] text-slate-500 font-medium">Número de Yape</p>
                  <p className="text-base font-extrabold text-slate-900 tracking-wide">
                    {payment?.yapeNumber || 'No configurado'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#742384] hover:bg-[#5d1b6a] text-white text-xs font-bold transition cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? '¡Copiado!' : 'Copiar'}
              </button>
            </div>

            <div className="bg-slate-100 rounded-xl px-3.5 py-2.5 border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-slate-500 font-medium">Titular que recibe el pago</p>
                <p className="text-sm font-bold text-slate-900">
                  {payment?.yapeName || 'No configurado'}
                </p>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                Verificado
              </span>
            </div>

            {/* Extra optional payment methods if enabled */}
            {payment?.extraMethods?.filter((m) => m.enabled).map((m) => (
              <div
                key={m.id}
                className="bg-slate-50 rounded-xl px-3.5 py-2 border border-slate-200 text-xs flex justify-between items-center"
              >
                <span className="font-bold text-slate-700">{m.name}:</span>
                <span className="text-slate-800 font-medium">{m.detail}</span>
              </div>
            ))}
          </div>

          {/* Step 2: Email Capture with Gmail Logo + Consent + Glowing WhatsApp Button */}
          <div className="pt-2 border-t border-slate-200 space-y-3">
            <div className="bg-gradient-to-br from-purple-50 to-emerald-50/70 border border-purple-200 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <img src="/logos/gmail.svg" alt="Correo" className="w-5 h-5 shrink-0" />
                  <span className="text-xs font-extrabold text-slate-800">
                    Paso final: Tu Gmail <span className="text-rose-600">* (obligatorio para entrega)</span>
                  </span>
                </div>
              </div>

              <div className="relative flex items-center">
                <img
                  src="/logos/gmail.svg"
                  alt=""
                  className="w-4 h-4 absolute left-3.5 pointer-events-none opacity-80"
                />
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => {
                    setCustomerEmail(e.target.value);
                    setEmailError('');
                  }}
                  placeholder="tucorreo@gmail.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#742384] bg-white shadow-sm"
                />
              </div>
              {emailError && (
                <p className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                  {emailError}
                </p>
              )}

              <label className="flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={emailConsent}
                  onChange={(e) => setEmailConsent(e.target.checked)}
                  className="accent-[#742384] w-3.5 h-3.5 rounded"
                />
                <span>Acepto recibir mi comprobante y ofertas VIP (cero spam)</span>
              </label>
            </div>

            <a
              href={buildWhatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleProofClick}
              className="btn-glow-whatsapp w-full flex items-center justify-center gap-3 py-4 px-5 rounded-2xl bg-gradient-to-r from-[#22e56b] via-[#25D366] to-[#12b856] hover:brightness-110 text-white font-black text-base tracking-wide border border-emerald-200/70 transition transform active:scale-[0.98]"
            >
              <img src="/logos/whatsapp.svg" alt="WhatsApp" className="w-6 h-6 shrink-0 drop-shadow" />
              <span className="drop-shadow-sm">
                {payment?.proofButtonText || 'Enviar captura de pago por WhatsApp'}
              </span>
            </a>

            <p className="text-[11px] text-center text-slate-500 mt-2 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Se enviará al +{ (payment?.proofWhatsappNumber || '').replace(/\D/g, '') } para verificación inmediata
            </p>
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
