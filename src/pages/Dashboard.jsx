import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  ExternalLink,
  Copy,
  Check,
  Pencil,
  Trash2,
  CopyPlus,
  Eye,
  ShoppingBag,
  MessageCircle,
  Zap,
  ClipboardList,
  Mail,
  Send,
  Settings,
  Download,
  LogOut,
  KeyRound,
  ShieldCheck,
  QrCode,
  Sparkles,
} from 'lucide-react';

export default function Dashboard() {
  const [funnels, setFunnels] = useState([]);
  const [orders, setOrders] = useState([]);
  const [emails, setEmails] = useState([]);
  const [selectedEmails, setSelectedEmails] = useState([]);
  const [smtpConfig, setSmtpConfig] = useState({ configured: false, host: 'smtp.gmail.com', port: 465, user: '', fromName: 'Ofertas Exclusivas', autoSendDeliveryEmail: false });
  const [smtpPass, setSmtpPass] = useState('');
  const [showSmtp, setShowSmtp] = useState(false);
  const [rmFunnelId, setRmFunnelId] = useState('');
  const [rmSegment, setRmSegment] = useState('todos');
  const [rmProductFilter, setRmProductFilter] = useState('');
  const [rmSubject, setRmSubject] = useState('');
  const [rmMessage, setRmMessage] = useState('');
  const [rmSending, setRmSending] = useState(false);
  const [rmProgress, setRmProgress] = useState({ sent: 0, total: 0 });
  const [rmGenerating, setRmGenerating] = useState(false);
  const [rmStatus, setRmStatus] = useState('');
  const [autoPayConfig, setAutoPayConfig] = useState({ configured: false, apiKey: '', apiSecretMasked: '', hasSecret: false, providerName: 'Verificación Automática Yape / Plin' });
  const [autoApiSecret, setAutoApiSecret] = useState('');
  const [autoPayMsg, setAutoPayMsg] = useState('');
  const [qrDefaults, setQrDefaults] = useState({
    yapeQrUrl: '',
    yapeNumber: '',
    yapeName: '',
    autoQrUrl: '',
    autoNumber: '',
    autoName: '',
    autoShowNumber: false,
  });
  const [qrDefaultsMsg, setQrDefaultsMsg] = useState('');
  const [activeView, setActiveView] = useState('funnels');
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  const loadFunnels = async () => {
    try {
      const [fRes, oRes, eRes, sRes, aRes, qRes] = await Promise.all([
        fetch('/api/funnels'),
        fetch('/api/orders'),
        fetch('/api/remarketing/emails'),
        fetch('/api/remarketing/smtp'),
        fetch('/api/autopay/config'),
        fetch('/api/payment-defaults'),
      ]);
      const fData = await fRes.json();
      const oData = await oRes.json();
      const eData = await eRes.json();
      const sData = await sRes.json();
      const aData = await aRes.json();
      const qData = await qRes.json();
      const funnelsArr = Array.isArray(fData) ? fData : [];
      const emailsArr = Array.isArray(eData) ? eData : [];
      setFunnels(funnelsArr);
      setOrders(Array.isArray(oData) ? oData : []);
      setEmails(emailsArr);
      setSelectedEmails(emailsArr.map((x) => x.email));
      if (sData) setSmtpConfig(sData);
      if (aData && !aData.error) setAutoPayConfig(aData);
      if (qData && !qData.error) setQrDefaults(qData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectRemarketingFunnel = (funnelId) => {
    setRmFunnelId(funnelId);
    const fnl = funnels.find((f) => f.id === funnelId);
    if (!fnl) return;
    const url = `${window.location.origin}/f/${fnl.slug}`;
    const curr = fnl.pricing?.currency || 'S/';
    const price = fnl.pricing?.offerPrice || '';
    setRmSubject(`🔥 Nuevo Lanzamiento: ${fnl.hero?.headline || fnl.name} (${curr} ${price} solo hoy)`);
    setRmMessage(
      `¡Hola!\n\nComo ya eres parte de nuestra comunidad, queremos darte acceso prioritario a nuestro nuevo producto:\n\n👉 ${fnl.hero?.headline || fnl.name}\n\n${fnl.hero?.subheadline || ''}\n\n⚡ Oferta especial: ${curr} ${price}\nMira todos los detalles y pídelo por Yape aquí:\n${url}\n\n¡Cupos limitados!`
    );
  };

  const handleSaveSmtp = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/remarketing/smtp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...smtpConfig, pass: smtpPass }),
    });
    const data = await res.json();
    if (res.ok) {
      setSmtpConfig((prev) => ({ ...prev, configured: data.configured }));
      setSmtpPass('');
      setShowSmtp(false);
      setRmStatus('✅ Configuración SMTP guardada.');
    }
  };

  const handleToggleAutoDeliveryEmail = async () => {
    const nextVal = !smtpConfig.autoSendDeliveryEmail;
    setSmtpConfig((prev) => ({ ...prev, autoSendDeliveryEmail: nextVal }));
    const res = await fetch('/api/remarketing/smtp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...smtpConfig, autoSendDeliveryEmail: nextVal }),
    });
    if (res.ok) {
      setRmStatus(
        nextVal
          ? '✅ Envío automático del producto al Gmail activado.'
          : 'ℹ️ Envío automático al Gmail desactivado (entrega solo en pantalla).'
      );
    }
  };

  const handleGenerateRemarketingCopy = async (segmentOverride) => {
    const targetSeg = segmentOverride || rmSegment;
    const targetFunnel = rmFunnelId || funnels[0]?.id || '';
    if (!targetFunnel) {
      setRmStatus('⚠️ Crea o selecciona primero un embudo.');
      return;
    }
    setRmFunnelId(targetFunnel);
    setRmGenerating(true);
    try {
      const res = await fetch('/api/remarketing/generate-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ funnelId: targetFunnel, segment: targetSeg }),
      });
      const data = await res.json();
      if (res.ok) {
        setRmSubject(data.subject || '');
        setRmMessage(data.message || '');
        setRmStatus('✨ Correo generado según tu segmento y embudo.');
      }
    } finally {
      setRmGenerating(false);
    }
  };

  const handleSendRemarketing = async () => {
    setRmSending(true);
    setRmStatus('');
    const fnl = funnels.find((f) => f.id === rmFunnelId);
    const funnelUrl = fnl ? `${window.location.origin}/f/${fnl.slug}` : '';
    const CHUNK_SIZE = 10;
    const total = selectedEmails.length;
    setRmProgress({ sent: 0, total });
    let totalSent = 0;

    try {
      for (let i = 0; i < total; i += CHUNK_SIZE) {
        const batch = selectedEmails.slice(i, i + CHUNK_SIZE);
        const res = await fetch('/api/remarketing/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            emails: batch,
            subject: rmSubject,
            message: rmMessage,
            funnelUrl,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setRmStatus(`⚠️ Lote detenido en ${totalSent}/${total}: ${data.error}`);
          return;
        }
        totalSent += data.sentCount || batch.length;
        setRmProgress({ sent: totalSent, total });
      }
      setRmStatus(`✅ ¡Campaña enviada con éxito en lotes a ${totalSent} correo(s)!`);
    } catch (err) {
      setRmStatus(`⚠️ ${err.message}`);
    } finally {
      setRmSending(false);
    }
  };

  const handleSaveAutoPay = async (e) => {
    e.preventDefault();
    setAutoPayMsg('');
    const res = await fetch('/api/autopay/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apiKey: autoPayConfig.apiKey,
        apiSecret: autoApiSecret,
        providerName: autoPayConfig.providerName,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setAutoPayConfig((prev) => ({ ...prev, configured: data.configured, hasSecret: data.configured }));
      setAutoApiSecret('');
      setAutoPayMsg('✅ API Key y API Secret guardados correctamente.');
    } else {
      setAutoPayMsg(`⚠️ ${data.error || 'Error al guardar'}`);
    }
  };

  const handleSaveQrDefaults = async (e) => {
    e.preventDefault();
    setQrDefaultsMsg('');
    const res = await fetch('/api/payment-defaults', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(qrDefaults),
    });
    if (res.ok) {
      setQrDefaultsMsg('✅ QR, números y nombres predeterminados guardados correctamente.');
      setTimeout(() => setQrDefaultsMsg(''), 4000);
    } else {
      setQrDefaultsMsg('⚠️ Error al guardar configuración.');
    }
  };

  const handleConfirmAutoOrder = async (orderCode, amount) => {
    const res = await fetch('/api/autopay/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderCode, amount }),
    });
    if (res.ok) {
      setOrders((prev) => prev.map((o) => (o.orderCode === orderCode ? { ...o, status: 'pagado_auto' } : o)));
      setAutoPayMsg(`✅ Pedido ${orderCode} verificado automáticamente.`);
    }
  };

  const handleExportCsv = () => {
    const csv = ['email,ultimo_producto,fecha', ...emails.map((e) => `${e.email},"${e.lastProduct}",${e.lastDate}`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'clientes-remarketing.csv';
    link.click();
  };

  // Real-time Google/Gmail Anti-Spam Analyzer
  const spamWarnings = (() => {
    const warnings = [];
    const subj = rmSubject || '';
    const msg = rmMessage || '';
    const upperLetters = (subj.match(/[A-ZÁÉÍÓÚÑ]/g) || []).length;
    const allLetters = (subj.match(/[A-Za-zÁÉÍÓÚÑáéíóúñ]/g) || []).length;
    if (allLetters > 8 && upperLetters / allLetters > 0.45) {
      warnings.push('Evita exceso de MAYÚSCULAS en el asunto (activa filtros de spam).');
    }
    if (/!{2,}/.test(subj) || /!{3,}/.test(msg)) {
      warnings.push('Evita múltiples signos "!!" o "!!!" seguidos.');
    }
    if (/(gratis|100%\s*garantizado|dinero\s*f[aá]cil|hazte\s*rico)/i.test(`${subj} ${msg}`)) {
      warnings.push('Palabras como "GRATIS" o "100% garantizado" pueden enviar el correo a Promociones/Spam.');
    }
    if (selectedEmails.length > 50 && /gmail\.com$/i.test(smtpConfig.user || '')) {
      warnings.push('Gmail gratuito limita envíos masivos (~50-80/día). Para listas grandes usa Brevo o Resend SMTP.');
    }
    return warnings;
  })();

  const handleOrderStatus = async (orderId, status) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    }
  };

  const handleDeleteOrder = async (orderId) => {
    const res = await fetch(`/api/orders/${orderId}`, { method: 'DELETE' });
    if (res.ok) {
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
    }
  };

  useEffect(() => {
    loadFunnels();
  }, []);

  const slugify = (text) =>
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch('/api/funnels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName.trim(),
          slug: newSlug.trim() || slugify(newName),
        }),
      });
      const created = await res.json();
      if (res.ok) {
        setShowNewModal(false);
        setNewName('');
        setNewSlug('');
        navigate(`/editor/${created.id}`);
      }
    } finally {
      setCreating(false);
    }
  };

  const handleDuplicate = async (funnel) => {
    const res = await fetch('/api/funnels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...funnel,
        name: `${funnel.name} (Copia)`,
        slug: `${funnel.slug}-copia`,
      }),
    });
    if (res.ok) {
      loadFunnels();
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`¿Seguro que deseas eliminar el embudo "${name}"?`)) return;
    const res = await fetch(`/api/funnels/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setFunnels((prev) => prev.filter((f) => f.id !== id));
    }
  };

  const copyUrl = async (funnel) => {
    const fullUrl = `${window.location.origin}/f/${funnel.slug}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedId(funnel.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      prompt('Copia la URL de tu embudo:', fullUrl);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#742384] to-purple-600 flex items-center justify-center text-white shadow-md">
              <Zap className="w-5 h-5 fill-white" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                FunnelPro
              </h1>
              <p className="text-xs text-slate-500">
                Embudos para Meta Ads & TikTok Ads • Pago Yape + WhatsApp
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowNewModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#742384] hover:bg-[#5e1b6b] text-white font-bold text-sm shadow-md transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Crear Embudo</span>
            </button>
            <button
              onClick={async () => {
                await fetch('/api/auth/logout', { method: 'POST' });
                window.location.reload();
              }}
              title="Cerrar sesión"
              className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* View Switcher */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          <button
            onClick={() => setActiveView('funnels')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeView === 'funnels'
                ? 'bg-[#742384] text-white shadow'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Mis Embudos ({funnels.length})</span>
          </button>
          <button
            onClick={() => setActiveView('orders')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeView === 'orders'
                ? 'bg-[#742384] text-white shadow'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Pedidos / Leads ({orders.length})</span>
          </button>
          <button
            onClick={() => setActiveView('remarketing')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeView === 'remarketing'
                ? 'bg-[#742384] text-white shadow'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Remarketing por Correo ({emails.length})</span>
          </button>
          <button
            onClick={() => setActiveView('autopay')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeView === 'autopay'
                ? 'bg-[#742384] text-white shadow'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Verificación Automática</span>
          </button>
          <button
            onClick={() => setActiveView('qrdefaults')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeView === 'qrdefaults'
                ? 'bg-[#742384] text-white shadow'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Config. QR (Yape / Auto)</span>
          </button>
        </div>

        {activeView === 'qrdefaults' ? (
          <form onSubmit={handleSaveQrDefaults} className="space-y-6">
            <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-black text-base text-slate-900">
                  QR y Datos Predeterminados (Solo Yape y Pago Automático)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Al crear un nuevo embudo o elegir uno de estos 2 métodos en el editor, se cargarán automáticamente estos datos (Hotmart no se toca).
                </p>
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#742384] hover:bg-[#5e1b6b] text-white font-bold text-xs shadow cursor-pointer"
              >
                Guardar Configuración de QR
              </button>
            </div>

            {qrDefaultsMsg && (
              <div className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-4 py-2.5 rounded-xl">
                {qrDefaultsMsg}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card 1: Pago vía Yape */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-black text-sm text-slate-900">🟣 Pago vía Yape (Manual)</h3>
                    <p className="text-[11px] text-slate-500">Se usa cuando eliges "Solo Yape" en un embudo</p>
                  </div>
                  <img src="/logos/yape.png" alt="Yape" className="w-8 h-8 rounded-lg object-cover" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">URL de la imagen QR (Yape)</label>
                  <input
                    type="text"
                    value={qrDefaults.yapeQrUrl}
                    onChange={(e) => setQrDefaults({ ...qrDefaults, yapeQrUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#742384]"
                  />
                </div>

                {qrDefaults.yapeQrUrl && (
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-200 inline-block">
                    <img src={qrDefaults.yapeQrUrl} alt="Preview QR Yape" className="w-24 h-24 object-contain" />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Número de Yape</label>
                    <input
                      type="text"
                      value={qrDefaults.yapeNumber}
                      onChange={(e) => setQrDefaults({ ...qrDefaults, yapeNumber: e.target.value })}
                      placeholder="987 654 321"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nombre del titular</label>
                    <input
                      type="text"
                      value={qrDefaults.yapeName}
                      onChange={(e) => setQrDefaults({ ...qrDefaults, yapeName: e.target.value })}
                      placeholder="Nombre completo"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Card 2: Pago en Automático */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-black text-sm text-slate-900">⚡ Pago en Automático</h3>
                    <p className="text-[11px] text-slate-500">Se usa cuando eliges "Pago Automático" en un embudo</p>
                  </div>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Yape / Plin
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">URL de la imagen QR (Pago Automático)</label>
                  <input
                    type="text"
                    value={qrDefaults.autoQrUrl}
                    onChange={(e) => setQrDefaults({ ...qrDefaults, autoQrUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                {qrDefaults.autoQrUrl && (
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-200 inline-block">
                    <img src={qrDefaults.autoQrUrl} alt="Preview QR Auto" className="w-24 h-24 object-contain" />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Número de pago</label>
                    <input
                      type="text"
                      value={qrDefaults.autoNumber}
                      onChange={(e) => setQrDefaults({ ...qrDefaults, autoNumber: e.target.value })}
                      placeholder="987 654 321"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nombre del titular</label>
                    <input
                      type="text"
                      value={qrDefaults.autoName}
                      onChange={(e) => setQrDefaults({ ...qrDefaults, autoName: e.target.value })}
                      placeholder="Nombre completo"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          </form>
        ) : activeView === 'autopay' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: API Key & API Secret Form */}
            <form
              onSubmit={handleSaveAutoPay}
              className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-black text-base text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <span>Conectar Verificación Automática</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configura tu API Key y API Secret para verificar pagos Yape / Plin por monto exacto en automático.
                  </p>
                </div>
                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                    autoPayConfig.configured
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {autoPayConfig.configured ? 'Conectado ✅' : 'Sin configurar'}
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nombre del proveedor / pasarela
                  </label>
                  <input
                    type="text"
                    value={autoPayConfig.providerName || ''}
                    onChange={(e) => setAutoPayConfig({ ...autoPayConfig, providerName: e.target.value })}
                    placeholder="Ej. Yape/Plin AutoCheck"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#742384]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">API Key</label>
                  <input
                    type="text"
                    required
                    value={autoPayConfig.apiKey || ''}
                    onChange={(e) => setAutoPayConfig({ ...autoPayConfig, apiKey: e.target.value })}
                    placeholder="Ingresa tu API Key..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#742384]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    API Secret {autoPayConfig.hasSecret ? `(actual: ${autoPayConfig.apiSecretMasked})` : ''}
                  </label>
                  <input
                    type="password"
                    required={!autoPayConfig.hasSecret}
                    value={autoApiSecret}
                    onChange={(e) => setAutoApiSecret(e.target.value)}
                    placeholder={autoPayConfig.hasSecret ? 'Dejar vacío para mantener el actual' : 'Ingresa tu API Secret...'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#742384]"
                  />
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5 text-[11px]">
                  <p className="font-bold text-slate-800">Endpoint Webhook de Verificación (POST):</p>
                  <code className="block font-mono text-[#742384] break-all select-all bg-white p-2 rounded-lg border border-slate-200">
                    {window.location.origin}/api/autopay/webhook
                  </code>
                  <p className="text-slate-500">
                    Envía headers <code className="bg-slate-200 px-1 rounded">x-api-key</code>, <code className="bg-slate-200 px-1 rounded">x-api-secret</code> y JSON <code className="bg-slate-200 px-1 rounded">{`{"amount": 9.14}`}</code> o <code className="bg-slate-200 px-1 rounded">{`{"orderCode": "FP-123456"}`}</code>.
                  </p>
                </div>

                {autoPayMsg && (
                  <p className="text-xs font-bold text-slate-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
                    {autoPayMsg}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-[#742384] hover:bg-[#5e1b6b] text-white font-bold text-xs shadow cursor-pointer"
                >
                  Guardar API Key y API Secret
                </button>
              </div>
            </form>

            {/* Right: Live AutoPay Orders */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
              <div>
                <h2 className="font-black text-base text-slate-900">
                  Órdenes de Pago Automático (Yape / Plin)
                </h2>
                <p className="text-xs text-slate-500">
                  Cada pedido genera un código único + céntimos aleatorios (0.10–0.20) y temporizador de 5 minutos.
                </p>
              </div>

              {orders.filter((o) => o.orderCode).length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-100">
                  Aún no hay órdenes automáticas generadas. Activa el modo <strong>Pago Automático (Yape / Plin)</strong> en uno de tus embudos para verlo aquí.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-100 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                        <th className="py-2.5 px-3 font-bold">Pedido</th>
                        <th className="py-2.5 px-3 font-bold">Producto</th>
                        <th className="py-2.5 px-3 font-bold">Monto Exacto</th>
                        <th className="py-2.5 px-3 font-bold">Estado</th>
                        <th className="py-2.5 px-3 font-bold text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orders
                        .filter((o) => o.orderCode)
                        .map((ord) => (
                          <tr key={ord.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                              {ord.orderCode}
                              <div className="text-[10px] font-sans font-normal text-slate-400">
                                {ord.customerEmail || 'Sin correo'}
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-slate-800 line-clamp-1">{ord.funnelName}</div>
                              <div className="text-[10px] text-slate-500">{ord.offerTitle}</div>
                            </td>
                            <td className="py-2.5 px-3 font-black text-[#742384]">
                              {ord.currency} {Number(ord.amount).toFixed(2)}
                            </td>
                            <td className="py-2.5 px-3">
                              {ord.status === 'pagado_auto' ? (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                  ✅ Verificado Auto
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
                                  ⏳ Esperando pago
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              {ord.status !== 'pagado_auto' && (
                                <button
                                  type="button"
                                  onClick={() => handleConfirmAutoOrder(ord.orderCode, ord.amount)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                                >
                                  Verificar ahora
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : activeView === 'remarketing' ? (
          (() => {
            const productOptions = Array.from(new Set(emails.map((e) => e.lastProduct).filter(Boolean)));
            const filteredEmails = emails.filter((item) => {
              if (rmSegment === 'comprador' && item.status !== 'comprador') return false;
              if (rmSegment === 'abandono' && item.status !== 'abandono') return false;
              if (rmProductFilter && item.lastProduct !== rmProductFilter) return false;
              return true;
            });
            const buyersCount = emails.filter((e) => e.status === 'comprador').length;
            const abandonCount = emails.filter((e) => e.status !== 'comprador').length;

            return (
              <div className="space-y-5">
                {/* Top Card: SMTP + Auto-Delivery Email Toggle */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-black text-base text-slate-900">
                        ⚙️ Configuración de Correo y Entrega Automática al Gmail
                      </h2>
                      <p className="text-xs text-slate-500">
                        Conecta tu correo SMTP una sola vez para enviar campañas de remarketing y entregas automáticas.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSmtp((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>{smtpConfig.configured ? 'SMTP Conectado ✅' : 'Configurar SMTP'}</span>
                    </button>
                  </div>

                  {/* Option 5 Toggle: Auto-send product delivery link to buyer's Gmail */}
                  <label className="flex items-center justify-between gap-4 bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 cursor-pointer">
                    <div className="space-y-0.5">
                      <span className="block text-xs font-black text-emerald-950">
                        📧 Enviar enlace de descarga automáticamente al Gmail al confirmar el pago
                      </span>
                      <span className="block text-[11px] text-emerald-800">
                        Encendido: al verificar un Pago Automático, también envía el enlace de entrega al Gmail del cliente (requiere SMTP conectado). Apagado: se mantiene la entrega solo en pantalla.
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(smtpConfig.autoSendDeliveryEmail)}
                      onClick={handleToggleAutoDeliveryEmail}
                      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                        smtpConfig.autoSendDeliveryEmail ? 'bg-emerald-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                          smtpConfig.autoSendDeliveryEmail ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </label>

                  {showSmtp && (
                    <form
                      onSubmit={handleSaveSmtp}
                      className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3 text-xs"
                    >
                      <p className="font-bold text-slate-800">
                        Configuración SMTP (Gmail + Contraseña de aplicación, o Brevo / Resend)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Para evitar Spam y cumplir con Google, cada campaña añade botón de baja en 1 clic y pausa de 1.2s entre correos.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          placeholder="Host (smtp.gmail.com)"
                          value={smtpConfig.host}
                          onChange={(e) => setSmtpConfig({ ...smtpConfig, host: e.target.value })}
                          className="px-3 py-2 rounded-lg border border-slate-300 bg-white"
                        />
                        <input
                          type="number"
                          placeholder="Puerto (465)"
                          value={smtpConfig.port}
                          onChange={(e) => setSmtpConfig({ ...smtpConfig, port: Number(e.target.value) })}
                          className="px-3 py-2 rounded-lg border border-slate-300 bg-white"
                        />
                        <input
                          type="email"
                          required
                          placeholder="Tu correo (tucorreo@gmail.com)"
                          value={smtpConfig.user}
                          onChange={(e) => setSmtpConfig({ ...smtpConfig, user: e.target.value })}
                          className="px-3 py-2 rounded-lg border border-slate-300 bg-white"
                        />
                        <input
                          type="password"
                          placeholder="Contraseña de aplicación"
                          value={smtpPass}
                          onChange={(e) => setSmtpPass(e.target.value)}
                          className="px-3 py-2 rounded-lg border border-slate-300 bg-white"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-slate-900 text-white font-bold cursor-pointer"
                      >
                        Guardar SMTP
                      </button>
                    </form>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left: Step 1 — Segmented Contacts */}
                  <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="font-black text-base text-slate-900">
                          1. Elige tus Contactos
                        </h2>
                        <p className="text-xs text-slate-500">
                          Incluye compradores y quienes abandonaron el pago
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            navigator.clipboard?.writeText(selectedEmails.join(', '));
                            setRmStatus('📋 Correos copiados al portapapeles.');
                          }}
                          disabled={selectedEmails.length === 0}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-50"
                        >
                          Copiar
                        </button>
                        <button
                          onClick={handleExportCsv}
                          disabled={emails.length === 0}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-50"
                        >
                          <Download className="w-3.5 h-3.5" /> CSV
                        </button>
                      </div>
                    </div>

                    {/* Segment Filter Pills */}
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                      {[
                        { id: 'todos', label: `Todos (${emails.length})` },
                        { id: 'comprador', label: `✅ Compraron (${buyersCount})` },
                        { id: 'abandono', label: `⏱️ Abandonaron (${abandonCount})` },
                      ].map((seg) => (
                        <button
                          key={seg.id}
                          type="button"
                          onClick={() => setRmSegment(seg.id)}
                          className={`px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
                            rmSegment === seg.id
                              ? 'bg-[#742384] text-white border-[#742384]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {seg.label}
                        </button>
                      ))}
                    </div>

                    {/* Filter by Product & Select Visible */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        value={rmProductFilter}
                        onChange={(e) => setRmProductFilter(e.target.value)}
                        className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="">Todos los productos</option>
                        {productOptions.map((prod) => (
                          <option key={prod} value={prod}>
                            {prod}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setSelectedEmails(filteredEmails.map((e) => e.email))}
                          className="px-2 py-1 rounded-md bg-purple-50 text-purple-800 font-bold hover:bg-purple-100 cursor-pointer"
                        >
                          Marcar visibles
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedEmails([])}
                          className="px-2 py-1 rounded-md bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 cursor-pointer"
                        >
                          Limpiar
                        </button>
                      </div>
                    </div>

                    {filteredEmails.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-100">
                        No hay correos en este segmento todavía. Cuando un cliente ingrese su @gmail.com para pagar, quedará guardado aquí automáticamente.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 max-h-[400px] overflow-y-auto border border-slate-100 rounded-xl">
                        {filteredEmails.map((item) => {
                          const checked = selectedEmails.includes(item.email);
                          const isBuyer = item.status === 'comprador';
                          return (
                            <label
                              key={item.email}
                              className="flex items-center justify-between gap-3 p-3 hover:bg-slate-50 cursor-pointer text-xs"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedEmails((prev) => [...prev, item.email]);
                                    } else {
                                      setSelectedEmails((prev) => prev.filter((x) => x !== item.email));
                                    }
                                  }}
                                  className="accent-[#742384]"
                                />
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-900 truncate">{item.email}</p>
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {item.lastProduct}
                                  </p>
                                </div>
                              </div>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                  isBuyer
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {isBuyer ? '✅ Compró' : '⏱️ Abandonó'}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Right: Step 2 — AI Composer & Batch Sender */}
                  <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                    <div>
                      <h2 className="font-black text-base text-slate-900">
                        2. Redacta y Envía tu Campaña
                      </h2>
                      <p className="text-xs text-slate-500">
                        Elige el embudo a promocionar, genera el texto según el público y envía en lotes seguros.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Embudo / Producto a promocionar
                        </label>
                        <select
                          value={rmFunnelId}
                          onChange={(e) => handleSelectRemarketingFunnel(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-600"
                        >
                          <option value="">-- Selecciona un embudo para auto-llenar --</option>
                          {funnels.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name} (/f/{f.slug})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* AI & Quick Segment Templates */}
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={rmGenerating}
                          onClick={() => handleGenerateRemarketingCopy(rmSegment)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-xs font-black text-[#742384] cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{rmGenerating ? 'Redactando...' : 'Redactar automático según filtro'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={rmGenerating}
                          onClick={() => handleGenerateRemarketingCopy('abandono')}
                          className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-bold text-amber-900 cursor-pointer"
                        >
                          🔄 Recuperar abandonos
                        </button>
                        <button
                          type="button"
                          disabled={rmGenerating}
                          onClick={() => handleGenerateRemarketingCopy('comprador')}
                          className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-900 cursor-pointer"
                        >
                          🎁 Nuevo producto (compradores)
                        </button>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Asunto del correo
                        </label>
                        <input
                          type="text"
                          value={rmSubject}
                          onChange={(e) => setRmSubject(e.target.value)}
                          placeholder="Ej. Acceso especial hoy con descuento para ti"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Mensaje de remarketing
                        </label>
                        <textarea
                          rows={6}
                          value={rmMessage}
                          onChange={(e) => setRmMessage(e.target.value)}
                          placeholder="Escribe tu oferta de remarketing..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-purple-600"
                        />
                      </div>

                      {/* Google / Gmail Anti-Spam Compliance Guard */}
                      <div
                        className={`rounded-xl p-3 border text-xs space-y-1.5 ${
                          spamWarnings.length === 0
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                          <span className="flex items-center gap-1.5">
                            <img src="/logos/gmail.svg" alt="" className="w-4 h-4" />
                            {spamWarnings.length === 0
                              ? 'Cumplimiento Gmail / Anti-Spam: Óptimo ✅'
                              : 'Revisar entregabilidad antes de enviar ⚠️'}
                          </span>
                          <span className="text-[10px] font-semibold bg-white/80 px-2 py-0.5 rounded-full border border-black/10">
                            Lotes de 10 + Baja 1-clic + Pausa 1.2s
                          </span>
                        </div>
                        {spamWarnings.length > 0 && (
                          <ul className="list-disc pl-4 text-[11px] space-y-0.5">
                            {spamWarnings.map((w, i) => (
                              <li key={i}>{w}</li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {/* Batch Send Progress Bar */}
                      {rmSending && rmProgress.total > 0 && (
                        <div className="space-y-1 bg-purple-50 border border-purple-200 rounded-xl p-3">
                          <div className="flex justify-between text-[11px] font-bold text-purple-900">
                            <span>Enviando lotes seguros (sin timeout en Vercel)...</span>
                            <span>
                              {rmProgress.sent} / {rmProgress.total}
                            </span>
                          </div>
                          <div className="w-full h-2 bg-purple-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#742384] transition-all duration-300"
                              style={{
                                width: `${Math.round((rmProgress.sent / rmProgress.total) * 100)}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {rmStatus && (
                        <p className="text-xs font-bold text-slate-800 bg-slate-100 px-3 py-2 rounded-xl">
                          {rmStatus}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={handleSendRemarketing}
                          disabled={rmSending || selectedEmails.length === 0}
                          className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#742384] hover:bg-[#5e1b6b] text-white font-bold text-xs shadow cursor-pointer disabled:opacity-50"
                        >
                          <Send className="w-4 h-4" />
                          <span>
                            {rmSending
                              ? `Enviando (${rmProgress.sent}/${rmProgress.total})...`
                              : `Enviar por SMTP a ${selectedEmails.length} cliente(s)`}
                          </span>
                        </button>
                        <a
                          href={`mailto:?bcc=${encodeURIComponent(
                            selectedEmails.join(',')
                          )}&subject=${encodeURIComponent(rmSubject)}&body=${encodeURIComponent(
                            rmMessage
                          )}`}
                    className="py-3 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs text-center"
                  >
                    Abrir en mi Correo (CCO)
                  </a>
                </div>
              </div>
            </div>
          </div>
              </div>
            );
          })()
        ) : activeView === 'orders' ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {orders.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                Aún no hay pedidos o leads registrados. Cuando un cliente presione "Enviar captura de pago" en tu embudo, aparecerá aquí.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4 font-bold">Cliente</th>
                      <th className="py-3 px-4 font-bold">Contacto</th>
                      <th className="py-3 px-4 font-bold">Embudo / Oferta</th>
                      <th className="py-3 px-4 font-bold">Monto</th>
                      <th className="py-3 px-4 font-bold">Estado</th>
                      <th className="py-3 px-4 font-bold text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {ord.customerName}
                          <div className="text-[10px] font-normal text-slate-400">
                            {new Date(ord.createdAt).toLocaleString()}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {ord.customerContact || <span className="text-slate-400 italic">Sin dato</span>}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-800">{ord.funnelName}</div>
                          <div className="text-[11px] text-slate-500">{ord.offerTitle}</div>
                        </td>
                        <td className="py-3 px-4 font-black text-[#742384]">
                          {ord.currency} {ord.amount}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={ord.status}
                            onChange={(e) => handleOrderStatus(ord.id, e.target.value)}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                          >
                            <option value="pendiente">⏳ Pendiente</option>
                            <option value="pendiente_auto">⏱️ Pendiente Auto</option>
                            <option value="verificado">✅ Yape Verificado</option>
                            <option value="pagado_auto">⚡ Verificado Automático</option>
                            <option value="pagado_hotmart">🔥 Pagado en Hotmart</option>
                            <option value="enviado">🚀 Entregado / Enviado</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleDeleteOrder(ord.id)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                            title="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : loading ? (
          <div className="text-center py-16 text-slate-500 text-sm">Cargando embudos...</div>
        ) : funnels.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto space-y-4">
            <h2 className="text-xl font-black text-slate-900">Aún no tienes embudos</h2>
            <p className="text-sm text-slate-500">
              Crea tu primer embudo de venta con cronómetro, ofertas limitadas, QR de Yape y envío de captura por WhatsApp.
            </p>
            <button
              onClick={() => setShowNewModal(true)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#742384] text-white font-bold text-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Crear mi primer embudo
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {funnels.map((funnel) => {
              const stats = funnel.stats || { views: 0, buyClicks: 0, proofClicks: 0 };
              const publicPath = `/f/${funnel.slug}`;
              return (
                <div
                  key={funnel.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col"
                >
                  {/* Thumbnail */}
                  <div className="relative h-44 bg-slate-100 overflow-hidden">
                    {funnel.hero?.imageUrl ? (
                      <img
                        src={funnel.hero.imageUrl}
                        alt={funnel.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                        Sin imagen
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500 text-white shadow">
                        Activo
                      </span>
                      {funnel.urgency?.timerEnabled && (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-400 text-slate-950 shadow">
                          Cronómetro ON
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Info */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <h2 className="font-extrabold text-base text-slate-900 line-clamp-1">
                        {funnel.name}
                      </h2>

                      {/* Custom URL box */}
                      <div className="flex items-center justify-between gap-2 bg-slate-100 rounded-xl px-3 py-2 border border-slate-200">
                        <span className="text-xs font-mono text-slate-700 truncate">
                          {publicPath}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => copyUrl(funnel)}
                            title="Copiar URL personalizada"
                            className="p-1.5 rounded-lg hover:bg-white text-slate-600 transition cursor-pointer"
                          >
                            {copiedId === funnel.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <a
                            href={publicPath}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Abrir embudo en nueva pestaña"
                            className="p-1.5 rounded-lg hover:bg-white text-slate-600 transition"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <div className="bg-slate-50 rounded-xl p-2 text-center border border-slate-100">
                          <div className="flex items-center justify-center gap-1 text-slate-400 text-[10px] font-semibold">
                            <Eye className="w-3 h-3" /> Visitas
                          </div>
                          <p className="font-black text-sm text-slate-900">{stats.views}</p>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-2 text-center border border-slate-100">
                          <div className="flex items-center justify-center gap-1 text-purple-600 text-[10px] font-semibold">
                            <ShoppingBag className="w-3 h-3" /> Comprar
                          </div>
                          <p className="font-black text-sm text-slate-900">
                            {stats.buyClicks}
                            <span className="text-[10px] font-bold text-purple-600 ml-1">
                              ({stats.views > 0 ? Math.round((stats.buyClicks / stats.views) * 100) : 0}%)
                            </span>
                          </p>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-2 text-center border border-slate-100">
                          <div className="flex items-center justify-center gap-1 text-emerald-600 text-[10px] font-semibold">
                            <MessageCircle className="w-3 h-3" /> Capturas
                          </div>
                          <p className="font-black text-sm text-slate-900">
                            {stats.proofClicks}
                            <span className="text-[10px] font-bold text-emerald-600 ml-1">
                              ({stats.buyClicks > 0 ? Math.round((stats.proofClicks / stats.buyClicks) * 100) : 0}%)
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                      <Link
                        to={`/editor/${funnel.id}`}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Editar Embudo
                      </Link>
                      <button
                        onClick={() => handleDuplicate(funnel)}
                        title="Duplicar embudo"
                        className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition cursor-pointer"
                      >
                        <CopyPlus className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(funnel.id, funnel.name)}
                        title="Eliminar embudo"
                        className="p-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-rose-600 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Create New Funnel Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowNewModal(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4"
          >
            <h2 className="text-xl font-black text-slate-900">Crear Nuevo Embudo</h2>
            <p className="text-xs text-slate-500">
              Define un nombre interno y la URL personalizada para tu campaña de Meta Ads o TikTok Ads.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Nombre del embudo / producto</label>
              <input
                type="text"
                required
                placeholder="Ej. Smartwatch Ultra 2x1"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  setNewSlug(slugify(e.target.value));
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">URL personalizada</label>
              <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden bg-slate-50">
                <span className="px-3 py-2.5 text-xs font-mono text-slate-500 border-r border-slate-300">
                  /f/
                </span>
                <input
                  type="text"
                  required
                  placeholder="smartwatch-ultra-2x1"
                  value={newSlug}
                  onChange={(e) => setNewSlug(slugify(e.target.value))}
                  className="flex-1 px-3 py-2.5 text-sm font-mono bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2.5 rounded-xl bg-[#742384] hover:bg-[#5e1b6b] text-white text-xs font-bold shadow cursor-pointer disabled:opacity-60"
              >
                {creating ? 'Creando...' : 'Crear y Editar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
