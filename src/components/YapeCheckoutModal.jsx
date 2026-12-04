import { useState } from 'react';
import { X, Copy, Check, ShieldCheck, Smartphone, Sparkles, ExternalLink } from 'lucide-react';
import { buildHotmartCheckoutUrl } from '../utils/media.js';

export default function YapeCheckoutModal({
  isOpen,
  onClose,
  funnel,
  selectedOffer,
  onProofClick,
  isPreview = false,
}) {
  const [copied, setCopied] = useState(false);
  const [customerEmail, setCustomerEmail] = useState('');
  const [emailConsent, setEmailConsent] = useState(true);
  const [activeMethod, setActiveMethod] = useState('yape');

  if (!isOpen || !funnel) return null;

  const { payment, pricing, hero } = funnel;
  const currency = pricing?.currency || 'S/';
  const amount = selectedOffer ? selectedOffer.price : pricing?.offerPrice || 0;
  const offerTitle = selectedOffer ? selectedOffer.title : funnel.name;
  const hotmartUrl = (selectedOffer?.hotmartUrl || payment?.hotmartUrl || '').trim();
  const showMethodTabs = payment?.mode === 'both' && Boolean(hotmartUrl);
  const currentTab = showMethodTabs ? activeMethod : payment?.mode === 'hotmart' ? 'hotmart' : 'yape';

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

  const handleProofClick = () => {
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
          className="px-5 py-4 text-white flex items-center justify-between"
          style={{
            background:
              currentTab === 'hotmart'
                ? 'linear-gradient(135deg, #f04e23 0%, #c8320b 100%)'
                : 'linear-gradient(135deg, #742384 0%, #5a1868 100%)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <img
              src={currentTab === 'hotmart' ? '/logos/hotmart.png' : '/logos/yape.png'}
              alt={currentTab === 'hotmart' ? 'Hotmart' : 'Yape'}
              className="w-10 h-10 rounded-xl object-cover shadow-md border border-white/25 bg-white"
            />
            <div>
              <h3 className="font-extrabold text-base leading-tight">
                {currentTab === 'hotmart' ? 'Paga seguro con Hotmart' : 'Paga rápido con Yape'}
              </h3>
              <p className="text-xs text-white/85">
                {currentTab === 'hotmart'
                  ? 'Acceso inmediato a tu correo'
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
        <div className="p-5 overflow-y-auto space-y-4">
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

          {/* Order summary */}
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

          {currentTab === 'hotmart' ? (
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
                    Paso final: Recibe tu acceso y envía tu captura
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
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Tu correo (ej. nombre@gmail.com)"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#742384] bg-white shadow-sm"
                />
              </div>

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
