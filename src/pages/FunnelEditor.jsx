import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  ExternalLink,
  Copy,
  Check,
  Image as ImageIcon,
  Clock,
  Wallet,
  Sparkles,
  Plus,
  Trash2,
  QrCode,
  Smartphone,
  Wand2,
  Loader2,
  Video,
} from 'lucide-react';
import FunnelRenderer from '../components/FunnelRenderer.jsx';

const TABS = [
  { id: 'producto', label: 'Producto & URL', icon: ImageIcon },
  { id: 'ofertas', label: 'Cronómetro & Ofertas', icon: Clock },
  { id: 'yape', label: 'Pagos (Yape / Hotmart)', icon: Wallet },
  { id: 'contenido', label: 'Contenido & Ads', icon: Sparkles },
];

export default function FunnelEditor() {
  const { id } = useParams();
  const [funnel, setFunnel] = useState(null);
  const [activeTab, setActiveTab] = useState('producto');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiNotice, setAiNotice] = useState('');
  const [adReference, setAdReference] = useState('');
  const [aiProductInput, setAiProductInput] = useState('');
  const [aiTargetPrice, setAiTargetPrice] = useState('');
  const [aiAngle, setAiAngle] = useState('oferta');
  const [showAdRef, setShowAdRef] = useState(false);
  const [qrDefaults, setQrDefaults] = useState(null);

  useEffect(() => {
    Promise.all([
      fetch(`/api/funnels/${id}`).then((res) => {
        if (!res.ok) throw new Error('No se encontró el embudo');
        return res.json();
      }),
      fetch('/api/payment-defaults')
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    ])
      .then(([data, defaults]) => {
        setFunnel(data);
        if (defaults) setQrDefaults(defaults);
      })
      .catch((err) => setErrorMsg(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const updatePath = (path, value) => {
    setFunnel((prev) => {
      const next = structuredClone(prev);
      const keys = path.split('.');
      let obj = next;
      for (let i = 0; i < keys.length - 1; i++) {
        if (!obj[keys[i]]) obj[keys[i]] = {};
        obj = obj[keys[i]];
      }
      obj[keys[keys.length - 1]] = value;
      return next;
    });
  };

  const handleFileUpload = (file, targetPath) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updatePath(targetPath, reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorMsg('');
    setSavedMsg('');
    try {
      const res = await fetch(`/api/funnels/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(funnel),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Error al guardar');
      } else {
        setFunnel(data);
        setSavedMsg('¡Guardado!');
        setTimeout(() => setSavedMsg(''), 2500);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAiGenerate = async () => {
    const productTitle =
      aiProductInput.trim() ||
      funnel?.hero?.headline?.trim() ||
      funnel?.name?.trim();
    if (!productTitle) {
      setErrorMsg('Escribe el nombre de tu producto en el generador de IA.');
      return;
    }
    setAiGenerating(true);
    setErrorMsg('');
    setAiNotice('');
    try {
      const res = await fetch('/api/ai/generate-funnel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productTitle,
          currency: funnel.pricing?.currency || 'S/',
          adReference: adReference.trim(),
          angle: aiAngle,
          targetPrice: aiTargetPrice.trim(),
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        setErrorMsg(result.error || 'Error al generar con IA');
        return;
      }
      const gen = result.data;
      setFunnel((prev) => ({
        ...prev,
        name: gen.name || prev.name,
        slug: gen.slug || prev.slug,
        theme: {
          ...prev.theme,
          ...(gen.theme || {}),
        },
        header: {
          ...prev.header,
          ...(gen.header || {}),
        },
        hero: {
          ...prev.hero,
          ...(gen.hero || {}),
          imageUrl: prev.hero?.imageUrl,
          galleryUrls: prev.hero?.galleryUrls,
        },
        urgency: {
          ...prev.urgency,
          ...(gen.urgency || {}),
        },
        pricing: {
          ...prev.pricing,
          ...(gen.pricing || {}),
          currency: prev.pricing?.currency || 'S/',
        },
        cta: {
          ...prev.cta,
          ...(gen.cta || {}),
          whatsappDirectNumber: prev.cta?.whatsappDirectNumber,
        },
        payment: {
          ...prev.payment,
          ...(gen.payment || {}),
          yapeQrUrl: prev.payment?.yapeQrUrl,
          yapeNumber: prev.payment?.yapeNumber,
          yapeName: prev.payment?.yapeName,
          proofWhatsappNumber: prev.payment?.proofWhatsappNumber,
        },
        content: {
          ...prev.content,
          ...(gen.content || {}),
        },
      }));
      setAiNotice(
        result.source === 'pollinations-ai'
          ? `✨ ¡Embudo (${gen.productType || 'auto'}) generado con Pollinations AI!`
          : `✨ ¡Embudo (${gen.productType || 'auto'}) generado automáticamente!`
      );
      setTimeout(() => setAiNotice(''), 4500);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setAiGenerating(false);
    }
  };

  const copyPublicUrl = async () => {
    const url = `${window.location.origin}/f/${funnel.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt('URL de tu embudo:', url);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Cargando editor...</div>;
  }

  if (!funnel) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3">
        <p className="text-rose-600 font-bold">{errorMsg || 'Embudo no encontrado'}</p>
        <Link to="/" className="text-sm font-bold underline">Volver al panel</Link>
      </div>
    );
  }

  const publicUrl = `/f/${funnel.slug}`;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-600 transition"
            title="Volver al panel"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <input
              type="text"
              value={funnel.name}
              onChange={(e) => updatePath('name', e.target.value)}
              className="font-black text-slate-900 text-base sm:text-lg bg-transparent border-b border-transparent hover:border-slate-300 focus:border-purple-600 focus:outline-none px-1"
            />
            <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
              <span>URL:</span>
              <code className="text-purple-700 font-mono font-bold">{publicUrl}</code>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {errorMsg && <span className="text-xs font-bold text-rose-600 mr-2">{errorMsg}</span>}
          {savedMsg && <span className="text-xs font-bold text-emerald-600 mr-2">{savedMsg}</span>}

          <button
            type="button"
            onClick={copyPublicUrl}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copiado' : 'Copiar URL'}</span>
          </button>

          <a
            href={publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Abrir Embudo</span>
          </a>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#742384] hover:bg-[#5e1b6b] text-white text-xs font-bold shadow cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
          </button>
        </div>
      </header>

      {/* Split Workspace */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 sm:p-6">
        {/* Left: Editor Controls */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-slate-200 overflow-x-auto bg-slate-50/70">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3.5 text-xs font-bold whitespace-nowrap border-b-2 transition cursor-pointer ${
                    active
                      ? 'border-[#742384] text-[#742384] bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Panels */}
          <div className="p-5 sm:p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-180px)]">
            {activeTab === 'producto' && (
              <div className="space-y-5">
                {/* AI Auto-Generator Banner (Redesigned for Speed & Marketing Angles) */}
                <div className="rounded-2xl bg-gradient-to-br from-purple-800 via-[#742384] to-fuchsia-700 p-4 text-white shadow-md space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-purple-100">
                      <Wand2 className="w-4 h-4" />
                      <span>Generador Experto con IA</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=${encodeURIComponent(
                          aiProductInput || funnel.hero?.headline || funnel.name || ''
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold text-white transition"
                      >
                        🔍 Meta Ad Library
                      </a>
                      <a
                        href="https://ads.tiktok.com/business/creativecenter/inspiration/topads/pc/en"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold text-white transition"
                      >
                        🎵 TikTok Top Ads
                      </a>
                    </div>
                  </div>

                  {/* Direct Product + Target Price Inputs */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={aiProductInput}
                      onChange={(e) => setAiProductInput(e.target.value)}
                      placeholder="¿Qué vendes? Ej. Mega Pack 25,000 Amigurumis o Skill de Claude"
                      className="sm:col-span-8 px-3.5 py-2.5 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-300"
                    />
                    <input
                      type="number"
                      step="0.1"
                      value={aiTargetPrice}
                      onChange={(e) => setAiTargetPrice(e.target.value)}
                      placeholder={`Precio (${funnel.pricing?.currency || 'S/'} 9.90)`}
                      className="sm:col-span-4 px-3 py-2.5 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-300"
                    />
                  </div>

                  {/* 4 Marketing Angle Chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'oferta', label: '⚡ Oferta Irresistible' },
                      { id: 'dolor', label: '🔥 Dolor / Problema' },
                      { id: 'transformacion', label: '🎯 Transformación' },
                      { id: 'autoridad', label: '💎 Mega Pack / Pro' },
                    ].map((ang) => (
                      <button
                        key={ang.id}
                        type="button"
                        onClick={() => setAiAngle(ang.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          aiAngle === ang.id
                            ? 'bg-amber-400 text-slate-950 shadow'
                            : 'bg-white/15 text-purple-100 hover:bg-white/25'
                        }`}
                      >
                        {ang.label}
                      </button>
                    ))}
                  </div>

                  {/* Optional Collapsible Ad Reference */}
                  {showAdRef && (
                    <textarea
                      rows={2}
                      value={adReference}
                      onChange={(e) => setAdReference(e.target.value)}
                      placeholder="Pega aquí el copy de un anuncio ganador de Meta/TikTok Ads..."
                      className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/25 text-xs text-white placeholder:text-purple-200 focus:outline-none"
                    />
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAiGenerate}
                        disabled={aiGenerating}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#742384] hover:bg-purple-50 font-black text-xs shadow-md transition cursor-pointer disabled:opacity-60"
                      >
                        {aiGenerating ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Creando embudo ganador...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4" />
                            <span>Autocompletar todo con IA</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAdRef((v) => !v)}
                        className="text-[11px] font-bold text-purple-100 hover:text-white underline cursor-pointer"
                      >
                        {showAdRef ? 'Ocultar referencia' : '+ Anuncio de referencia'}
                      </button>
                    </div>
                    {aiNotice && (
                      <span className="text-xs font-bold text-emerald-200">{aiNotice}</span>
                    )}
                  </div>
                </div>

                <SectionTitle title="Titular Principal (Hook)" />
                <TextField
                  label="Titular principal / Nombre del producto"
                  value={funnel.hero?.headline}
                  onChange={(v) => updatePath('hero.headline', v)}
                  placeholder="Ej. Sérum Facial Vitamina C Pura"
                />

                <SectionTitle title="URL Personalizada del Embudo" />
                <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden bg-slate-50">
                  <span className="px-3 py-2.5 text-xs font-mono text-slate-500 border-r border-slate-300">
                    {window.location.origin}/f/
                  </span>
                  <input
                    type="text"
                    value={funnel.slug}
                    onChange={(e) =>
                      updatePath(
                        'slug',
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9-]+/g, '-')
                      )
                    }
                    className="flex-1 px-3 py-2.5 text-sm font-mono bg-white focus:outline-none"
                  />
                </div>

                <SectionTitle title="Barra Superior & Encabezado" />
                <ToggleField
                  label="Mostrar barra superior de urgencia"
                  checked={funnel.header?.topBarEnabled}
                  onChange={(v) => updatePath('header.topBarEnabled', v)}
                />
                {funnel.header?.topBarEnabled && (
                  <TextField
                    label="Texto de barra superior"
                    value={funnel.header?.topBarText}
                    onChange={(v) => updatePath('header.topBarText', v)}
                  />
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextField
                    label="Etiqueta de oferta (Badge)"
                    value={funnel.hero?.badgeText}
                    onChange={(v) => updatePath('hero.badgeText', v)}
                    placeholder="OFERTA LIMITADA -50% DCTO"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Color Marca</label>
                      <input
                        type="color"
                        value={funnel.theme?.primaryColor || '#742384'}
                        onChange={(e) => updatePath('theme.primaryColor', e.target.value)}
                        className="w-full h-10 rounded-xl border border-slate-300 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Color Botón</label>
                      <input
                        type="color"
                        value={funnel.theme?.ctaColor || '#16a34a'}
                        onChange={(e) => updatePath('theme.ctaColor', e.target.value)}
                        className="w-full h-10 rounded-xl border border-slate-300 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Subtítulo / Promesa de valor
                  </label>
                  <textarea
                    rows={3}
                    value={funnel.hero?.subheadline || ''}
                    onChange={(e) => updatePath('hero.subheadline', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                  />
                </div>

                <SectionTitle title="Imagen Principal del Producto" />
                <TextField
                  label="URL de la imagen del producto"
                  value={funnel.hero?.imageUrl}
                  onChange={(v) => updatePath('hero.imageUrl', v)}
                  placeholder="https://..."
                />
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    O sube una imagen desde tu PC:
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e.target.files?.[0], 'hero.imageUrl')}
                    className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-purple-50 file:text-purple-700 file:font-bold cursor-pointer"
                  />
                </div>

                <SectionTitle title="Galería Adicional (URLs)" />
                {(funnel.hero?.galleryUrls || []).map((url, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      type="text"
                      value={url}
                      onChange={(e) => {
                        const next = [...(funnel.hero?.galleryUrls || [])];
                        next[idx] = e.target.value;
                        updatePath('hero.galleryUrls', next);
                      }}
                      placeholder="https://..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = (funnel.hero?.galleryUrls || []).filter((_, i) => i !== idx);
                        updatePath('hero.galleryUrls', next);
                      }}
                      className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updatePath('hero.galleryUrls', [...(funnel.hero?.galleryUrls || []), ''])
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Agregar otra URL de imagen
                </button>

                <SectionTitle title="Videos del Producto (URLs: Google Drive, YouTube, TikTok, MP4)" />
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                  <TextField
                    label="URL de Video Principal (Opcional)"
                    value={funnel.hero?.videoUrl}
                    onChange={(v) => updatePath('hero.videoUrl', v)}
                    placeholder="https://drive.google.com/file/d/... o YouTube / MP4"
                  />
                  <ToggleField
                    label="Mostrar el video principal primero en la portada del embudo"
                    checked={funnel.hero?.videoAsHero}
                    onChange={(v) => updatePath('hero.videoAsHero', v)}
                  />

                  <div className="pt-2 border-t border-slate-200 space-y-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Videos adicionales en galería (URLs)
                    </label>
                    {(funnel.hero?.videoUrls || []).map((vUrl, idx) => (
                      <div key={idx} className="flex gap-2 items-center">
                        <Video className="w-4 h-4 text-purple-600 shrink-0" />
                        <input
                          type="text"
                          value={vUrl}
                          onChange={(e) => {
                            const next = [...(funnel.hero?.videoUrls || [])];
                            next[idx] = e.target.value;
                            updatePath('hero.videoUrls', next);
                          }}
                          placeholder="https://drive.google.com/... o https://youtu.be/... o .mp4"
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = (funnel.hero?.videoUrls || []).filter((_, i) => i !== idx);
                            updatePath('hero.videoUrls', next);
                          }}
                          className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updatePath('hero.videoUrls', [...(funnel.hero?.videoUrls || []), ''])
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Agregar URL de video
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'ofertas' && (
              <div className="space-y-5">
                <SectionTitle title="Cronómetro de Tiempo Limitado" />
                <ToggleField
                  label="Activar cronómetro de urgencia"
                  checked={funnel.urgency?.timerEnabled}
                  onChange={(v) => updatePath('urgency.timerEnabled', v)}
                />
                {funnel.urgency?.timerEnabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                    <TextField
                      label="Texto encima del reloj"
                      value={funnel.urgency?.timerLabel}
                      onChange={(v) => updatePath('urgency.timerLabel', v)}
                    />
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Modo</label>
                      <select
                        value={funnel.urgency?.timerMode || 'evergreen'}
                        onChange={(e) => updatePath('urgency.timerMode', e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option value="evergreen">Evergreen (minutos por visitante)</option>
                        <option value="fixed">Fecha y hora límite fija</option>
                      </select>
                    </div>
                    {funnel.urgency?.timerMode === 'fixed' ? (
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Fecha límite
                        </label>
                        <input
                          type="datetime-local"
                          value={funnel.urgency?.timerEndDate || ''}
                          onChange={(e) => updatePath('urgency.timerEndDate', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                        />
                      </div>
                    ) : (
                      <TextField
                        label="Minutos del cronómetro"
                        type="number"
                        value={funnel.urgency?.timerMinutes}
                        onChange={(v) => updatePath('urgency.timerMinutes', Number(v))}
                      />
                    )}
                  </div>
                )}

                <SectionTitle title="Escasez / Stock Limitado" />
                <ToggleField
                  label="Mostrar barra de stock limitado"
                  checked={funnel.urgency?.stockEnabled}
                  onChange={(v) => updatePath('urgency.stockEnabled', v)}
                />
                {funnel.urgency?.stockEnabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <TextField
                      label="Unidades restantes"
                      type="number"
                      value={funnel.urgency?.stockRemaining}
                      onChange={(v) => updatePath('urgency.stockRemaining', Number(v))}
                    />
                    <div className="sm:col-span-2">
                      <TextField
                        label="Texto de escasez (usa {stock})"
                        value={funnel.urgency?.stockText}
                        onChange={(v) => updatePath('urgency.stockText', v)}
                      />
                    </div>
                  </div>
                )}

                <SectionTitle title="Precios y Ofertas / Combos" />
                <div className="grid grid-cols-3 gap-3">
                  <TextField
                    label="Moneda"
                    value={funnel.pricing?.currency}
                    onChange={(v) => updatePath('pricing.currency', v)}
                  />
                  <TextField
                    label="Precio Antes"
                    type="number"
                    value={funnel.pricing?.originalPrice}
                    onChange={(v) => {
                      const orig = Number(v);
                      const offer = Number(funnel.pricing?.offerPrice || 0);
                      const curr = funnel.pricing?.currency || 'S/';
                      updatePath('pricing.originalPrice', orig);
                      if (orig > offer && orig > 0) {
                        const pct = Math.round(((orig - offer) / orig) * 100);
                        const saved = (orig - offer).toFixed(2).replace(/\.00$/, '');
                        updatePath('pricing.discountBadge', `🔥 -${pct}% HOY • AHORRAS ${curr} ${saved}`);
                      }
                    }}
                  />
                  <TextField
                    label="Precio Oferta"
                    type="number"
                    value={funnel.pricing?.offerPrice}
                    onChange={(v) => {
                      const offer = Number(v);
                      const orig = Number(funnel.pricing?.originalPrice || 0);
                      const curr = funnel.pricing?.currency || 'S/';
                      updatePath('pricing.offerPrice', offer);
                      if (orig > offer && orig > 0) {
                        const pct = Math.round(((orig - offer) / orig) * 100);
                        const saved = (orig - offer).toFixed(2).replace(/\.00$/, '');
                        updatePath('pricing.discountBadge', `🔥 -${pct}% HOY • AHORRAS ${curr} ${saved}`);
                      }
                    }}
                  />
                </div>
                <TextField
                  label="Etiqueta de descuento en imagen (se calcula automático)"
                  value={funnel.pricing?.discountBadge}
                  onChange={(v) => updatePath('pricing.discountBadge', v)}
                />

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">
                      Paquetes / Opciones de compra
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updatePath('pricing.offers', [
                          ...(funnel.pricing?.offers || []),
                          {
                            id: `off_${Date.now()}`,
                            title: 'Nuevo Pack',
                            subtitle: 'Descripción corta',
                            price: 99,
                            originalPrice: 149,
                            badge: '',
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 text-xs font-bold text-purple-700 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Agregar oferta
                    </button>
                  </div>

                  {(funnel.pricing?.offers || []).map((offer, idx) => (
                    <div
                      key={offer.id}
                      className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={offer.title}
                          onChange={(e) => {
                            const next = [...funnel.pricing.offers];
                            next[idx] = { ...next[idx], title: e.target.value };
                            updatePath('pricing.offers', next);
                          }}
                          placeholder="Título del pack"
                          className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = funnel.pricing.offers.filter((_, i) => i !== idx);
                            updatePath('pricing.offers', next);
                          }}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={offer.subtitle || ''}
                          onChange={(e) => {
                            const next = [...funnel.pricing.offers];
                            next[idx] = { ...next[idx], subtitle: e.target.value };
                            updatePath('pricing.offers', next);
                          }}
                          placeholder="Subtítulo"
                          className="col-span-2 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                        <input
                          type="text"
                          value={offer.badge || ''}
                          onChange={(e) => {
                            const next = [...funnel.pricing.offers];
                            next[idx] = { ...next[idx], badge: e.target.value };
                            updatePath('pricing.offers', next);
                          }}
                          placeholder="Badge (opcional)"
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          value={offer.price}
                          onChange={(e) => {
                            const next = [...funnel.pricing.offers];
                            next[idx] = { ...next[idx], price: Number(e.target.value) };
                            updatePath('pricing.offers', next);
                          }}
                          placeholder="Precio oferta"
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                        <input
                          type="number"
                          value={offer.originalPrice}
                          onChange={(e) => {
                            const next = [...funnel.pricing.offers];
                            next[idx] = { ...next[idx], originalPrice: Number(e.target.value) };
                            updatePath('pricing.offers', next);
                          }}
                          placeholder="Precio anterior"
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                      </div>
                      <input
                        type="text"
                        value={offer.hotmartUrl || ''}
                        onChange={(e) => {
                          const next = [...funnel.pricing.offers];
                          next[idx] = { ...next[idx], hotmartUrl: e.target.value };
                          updatePath('pricing.offers', next);
                        }}
                        placeholder="(Opcional) URL de pago Hotmart específica para este pack: https://pay.hotmart.com/..."
                        className="w-full px-3 py-1.5 rounded-lg border border-orange-200 text-xs bg-orange-50/40"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'yape' && (
              <div className="space-y-5">
                <SectionTitle title="Modo de Cobro del Botón Comprar" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'yape', title: '🟣 Solo Yape', desc: 'QR + captura WhatsApp' },
                    { id: 'auto', title: '⚡ Pago Automático', desc: 'Yape / Plin + 5 min + céntimos' },
                    { id: 'hotmart', title: '🔥 Solo Hotmart', desc: 'Redirige directo al checkout' },
                  ].map((m) => {
                    const currentMode =
                      funnel.payment?.mode === 'hotmart'
                        ? 'hotmart'
                        : funnel.payment?.mode === 'auto'
                        ? 'auto'
                        : 'yape';
                    const active = currentMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setFunnel((prev) => {
                            const next = structuredClone(prev);
                            next.payment = next.payment || {};
                            next.payment.mode = m.id;
                            if (m.id === 'yape' && qrDefaults) {
                              if (qrDefaults.yapeQrUrl) next.payment.yapeQrUrl = qrDefaults.yapeQrUrl;
                              if (qrDefaults.yapeNumber) next.payment.yapeNumber = qrDefaults.yapeNumber;
                              if (qrDefaults.yapeName) next.payment.yapeName = qrDefaults.yapeName;
                            }
                            if (m.id === 'auto' && qrDefaults) {
                              if (qrDefaults.autoQrUrl) next.payment.autoQrUrl = qrDefaults.autoQrUrl;
                              if (qrDefaults.autoNumber) next.payment.autoNumber = qrDefaults.autoNumber;
                              if (qrDefaults.autoName) next.payment.autoName = qrDefaults.autoName;
                              if (qrDefaults.autoShowNumber !== undefined) {
                                next.payment.autoShowNumber = Boolean(qrDefaults.autoShowNumber);
                              }
                            }
                            return next;
                          });
                        }}
                        className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
                          active
                            ? 'border-[#742384] bg-purple-50 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="text-xs font-black text-slate-900">{m.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{m.desc}</div>
                      </button>
                    );
                  })}
                </div>

                {funnel.payment?.mode === 'auto' && (
                  <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 space-y-3">
                    <div className="text-xs font-black text-emerald-900">
                      ⚡ Configuración de Pago Automático (Yape / Plin)
                    </div>
                    <p className="text-[11px] text-emerald-800 leading-relaxed">
                      Al presionar Comprar se genera un <strong>número de pedido único</strong>, un <strong>temporizador de 5 minutos</strong> y <strong>céntimos aleatorios (0.10–0.20)</strong> para verificar el pago y entregar el producto en automático.
                    </p>
                    <TextField
                      label="URL de entrega automática general (respaldo si un paquete no tiene URL propia)"
                      value={funnel.payment?.autoDeliveryUrl}
                      onChange={(v) => updatePath('payment.autoDeliveryUrl', v)}
                      placeholder="https://drive.google.com/... o link de descarga"
                    />
                    {(funnel.pricing?.offers || []).length > 0 && (
                      <div className="bg-white/90 border border-emerald-200 rounded-xl p-3 space-y-2.5">
                        <div className="text-[11px] font-black text-emerald-900">
                          📦 URL de entrega automática por paquete
                        </div>
                        <p className="text-[10px] text-emerald-700">
                          Asigna el enlace exacto que recibirá el cliente según el paquete que elija al pagar en automático:
                        </p>
                        {(funnel.pricing?.offers || []).map((offer, idx) => (
                          <div key={offer.id || idx} className="space-y-1">
                            <label className="block text-[11px] font-bold text-slate-700">
                              {offer.label || `Paquete ${idx + 1}`}{' '}
                              <span className="text-emerald-700 font-black">
                                (S/ {Number(offer.price || 0).toFixed(2)})
                              </span>
                            </label>
                            <input
                              type="text"
                              value={offer.autoDeliveryUrl || ''}
                              onChange={(e) => {
                                const next = [...funnel.pricing.offers];
                                next[idx] = { ...next[idx], autoDeliveryUrl: e.target.value };
                                updatePath('pricing.offers', next);
                              }}
                              placeholder={`URL de entrega automática para ${offer.label || `Paquete ${idx + 1}`}: https://drive.google.com/...`}
                              className="w-full px-3 py-1.5 rounded-lg border border-emerald-200 text-xs bg-emerald-50/40"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                    <TextField
                      label="URL del QR para Pago Automático (auto-rellenado o manual)"
                      value={funnel.payment?.autoQrUrl}
                      onChange={(v) => updatePath('payment.autoQrUrl', v)}
                      placeholder="https://... (si está vacío usa el QR de Yape)"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <TextField
                        label="Número de Pago Automático"
                        value={funnel.payment?.autoNumber}
                        onChange={(v) => updatePath('payment.autoNumber', v)}
                        placeholder="987 654 321"
                      />
                      <TextField
                        label="Titular de Pago Automático"
                        value={funnel.payment?.autoName}
                        onChange={(v) => updatePath('payment.autoName', v)}
                        placeholder="Nombre completo"
                      />
                    </div>
                    <ToggleField
                      label="Mostrar número de pago en pantalla (Interruptor)"
                      checked={Boolean(funnel.payment?.autoShowNumber)}
                      onChange={(v) => updatePath('payment.autoShowNumber', v)}
                    />
                  </div>
                )}

                {funnel.payment?.mode === 'hotmart' && (
                  <div className="bg-orange-50/80 border border-orange-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-black text-orange-900">
                      <img src="/logos/hotmart.png" alt="Hotmart" className="w-5 h-5 rounded" />
                      <span>Configuración de Checkout Hotmart (Entrega Automática)</span>
                    </div>
                    <TextField
                      label="URL de pago de Hotmart (General)"
                      value={funnel.payment?.hotmartUrl}
                      onChange={(v) => updatePath('payment.hotmartUrl', v)}
                      placeholder="https://pay.hotmart.com/XXXXXXXX"
                    />
                    <TextField
                      label="Texto del botón Hotmart"
                      value={funnel.payment?.hotmartButtonText}
                      onChange={(v) => updatePath('payment.hotmartButtonText', v)}
                      placeholder="Pagar con Tarjeta / Hotmart (Entrega Automática)"
                    />
                    <p className="text-[11px] text-orange-800">
                      💡 Si tienes distintos precios/paquetes, también puedes poner una URL de Hotmart diferente en cada paquete dentro de <strong>Cronómetro & Ofertas</strong>. Los parámetros UTM/src de tus anuncios se pasan automáticamente.
                    </p>
                    <div className="bg-white/90 border border-orange-200 rounded-xl p-2.5 text-[11px] space-y-1">
                      <span className="font-bold text-slate-700 block">
                        Webhook automático de Hotmart (pega esta URL en Hotmart → Herramientas → Webhook):
                      </span>
                      <code className="block font-mono text-orange-700 break-all select-all">
                        {window.location.origin}/api/webhooks/hotmart
                      </code>
                    </div>
                  </div>
                )}

                {(funnel.payment?.mode === 'yape' || !funnel.payment?.mode) && (
                  <>
                <SectionTitle title="Datos de Pago vía Yape (Modal Flotante)" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextField
                    label="Número de Yape"
                    value={funnel.payment?.yapeNumber}
                    onChange={(v) => updatePath('payment.yapeNumber', v)}
                    placeholder="987 654 321"
                  />
                  <TextField
                    label="Nombre del titular que recibe"
                    value={funnel.payment?.yapeName}
                    onChange={(v) => updatePath('payment.yapeName', v)}
                    placeholder="Juan Pérez García"
                  />
                </div>

                <div className="bg-purple-50/70 border border-purple-200 rounded-2xl p-4 space-y-3">
                  <TextField
                    label="URL de la imagen QR de Yape"
                    value={funnel.payment?.yapeQrUrl}
                    onChange={(v) => updatePath('payment.yapeQrUrl', v)}
                    placeholder="https://..."
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e.target.files?.[0], 'payment.yapeQrUrl')}
                      className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-purple-600 file:text-white file:font-bold cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = (funnel.payment?.yapeNumber || '987654321').replace(/\D/g, '');
                        updatePath(
                          'payment.yapeQrUrl',
                          `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=yape://pay?phone=${clean}`
                        );
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-purple-300 text-xs font-bold text-purple-800 hover:bg-purple-100 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" /> Generar QR con el número
                    </button>
                  </div>
                </div>

                <TextField
                  label="Instrucciones debajo del QR"
                  value={funnel.payment?.yapeInstructions}
                  onChange={(v) => updatePath('payment.yapeInstructions', v)}
                />

                <SectionTitle title="Botón de Enviar Captura de Pago (WhatsApp)" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextField
                    label="Número WhatsApp (con código país, ej. 51987654321)"
                    value={funnel.payment?.proofWhatsappNumber}
                    onChange={(v) => updatePath('payment.proofWhatsappNumber', v)}
                    placeholder="51987654321"
                  />
                  <TextField
                    label="Texto del botón de captura"
                    value={funnel.payment?.proofButtonText}
                    onChange={(v) => updatePath('payment.proofButtonText', v)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mensaje pre-llenado (variables: {'{monto}'}, {'{producto}'}, {'{oferta}'})
                  </label>
                  <textarea
                    rows={3}
                    value={funnel.payment?.proofMessageTemplate || ''}
                    onChange={(e) => updatePath('payment.proofMessageTemplate', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-purple-600"
                  />
                </div>

                  </>
                )}

                <SectionTitle title="Botón de Compra y WhatsApp Consultas" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextField
                    label="Texto del botón Comprar"
                    value={funnel.cta?.buyButtonText}
                    onChange={(v) => updatePath('cta.buyButtonText', v)}
                  />
                  <TextField
                    label="Subtexto de seguridad"
                    value={funnel.cta?.buyButtonSubtext}
                    onChange={(v) => updatePath('cta.buyButtonSubtext', v)}
                  />
                </div>
                <ToggleField
                  label="Mostrar barra fija flotante abajo en móvil"
                  checked={funnel.cta?.stickyCtaEnabled}
                  onChange={(v) => updatePath('cta.stickyCtaEnabled', v)}
                />
                <ToggleField
                  label="Mostrar botón secundario de consultas por WhatsApp"
                  checked={funnel.cta?.whatsappDirectEnabled}
                  onChange={(v) => updatePath('cta.whatsappDirectEnabled', v)}
                />
                {funnel.cta?.whatsappDirectEnabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <TextField
                      label="WhatsApp consultas (ej. 51987654321)"
                      value={funnel.cta?.whatsappDirectNumber}
                      onChange={(v) => updatePath('cta.whatsappDirectNumber', v)}
                    />
                    <TextField
                      label="Texto botón consultas"
                      value={funnel.cta?.whatsappDirectText}
                      onChange={(v) => updatePath('cta.whatsappDirectText', v)}
                    />
                  </div>
                )}
              </div>
            )}

            {activeTab === 'contenido' && (
              <div className="space-y-5">
                <SectionTitle title="Píxeles de Seguimiento (Meta Ads & TikTok Ads)" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <TextField
                    label="Meta Pixel ID (Facebook/Instagram)"
                    value={funnel.tracking?.metaPixelId}
                    onChange={(v) => updatePath('tracking.metaPixelId', v)}
                    placeholder="Ej. 123456789012345"
                  />
                  <TextField
                    label="TikTok Pixel ID"
                    value={funnel.tracking?.tiktokPixelId}
                    onChange={(v) => updatePath('tracking.tiktokPixelId', v)}
                    placeholder="Ej. CXXXXXXXXXXXX"
                  />
                </div>

                <SectionTitle title="Garantía & Prueba Social en Vivo (FOMO)" />
                <TextField
                  label="Texto de garantía"
                  value={funnel.content?.guaranteeText}
                  onChange={(v) => updatePath('content.guaranteeText', v)}
                />
                <ToggleField
                  label="Mostrar notificaciones flotantes de compras recientes (FOMO)"
                  checked={funnel.content?.fomoEnabled !== false}
                  onChange={(v) => updatePath('content.fomoEnabled', v)}
                />

                <SectionTitle title="Stack de Valor (¿Qué te llevas hoy + Bonos?)" />
                {(funnel.content?.valueStack || []).map((item, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => {
                        const next = [...(funnel.content?.valueStack || [])];
                        next[idx] = { ...next[idx], title: e.target.value };
                        updatePath('content.valueStack', next);
                      }}
                      placeholder="Ej. +25,000 Patrones PDF"
                      className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                    />
                    <input
                      type="text"
                      value={item.value || ''}
                      onChange={(e) => {
                        const next = [...(funnel.content?.valueStack || [])];
                        next[idx] = { ...next[idx], value: e.target.value };
                        updatePath('content.valueStack', next);
                      }}
                      placeholder="Valor (S/ 99)"
                      className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                    <label className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(item.isFreeBonus)}
                        onChange={(e) => {
                          const next = [...(funnel.content?.valueStack || [])];
                          next[idx] = { ...next[idx], isFreeBonus: e.target.checked };
                          updatePath('content.valueStack', next);
                        }}
                        className="accent-emerald-600"
                      />
                      Bono Gratis
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const next = (funnel.content?.valueStack || []).filter((_, i) => i !== idx);
                        updatePath('content.valueStack', next);
                      }}
                      className="p-1.5 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updatePath('content.valueStack', [
                      ...(funnel.content?.valueStack || []),
                      { title: 'Nuevo bono incluido', value: 'S/ 49', isFreeBonus: true },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold text-purple-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Agregar ítem al Stack de Valor
                </button>

                <SectionTitle title="Beneficios Clave" />
                {(funnel.content?.benefits || []).map((b, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={b.title}
                        onChange={(e) => {
                          const next = [...funnel.content.benefits];
                          next[idx] = { ...next[idx], title: e.target.value };
                          updatePath('content.benefits', next);
                        }}
                        placeholder="Título del beneficio"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = funnel.content.benefits.filter((_, i) => i !== idx);
                          updatePath('content.benefits', next);
                        }}
                        className="p-1.5 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={b.description}
                      onChange={(e) => {
                        const next = [...funnel.content.benefits];
                        next[idx] = { ...next[idx], description: e.target.value };
                        updatePath('content.benefits', next);
                      }}
                      placeholder="Descripción"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updatePath('content.benefits', [
                      ...(funnel.content?.benefits || []),
                      { icon: 'check', title: 'Nuevo beneficio', description: 'Detalle...' },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold text-purple-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Agregar beneficio
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Mobile Preview */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500 mb-3">
            <Smartphone className="w-4 h-4" />
            <span>Vista previa en vivo (Móvil TikTok / Meta Ads)</span>
          </div>
          <div className="w-full max-w-[390px] h-[740px] rounded-[42px] border-[10px] border-slate-900 bg-white shadow-2xl overflow-y-auto overflow-x-hidden relative">
            <FunnelRenderer funnel={funnel} isPreview />
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ title }) {
  return (
    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-1.5">
      {title}
    </h3>
  );
}

function TextField({ label, value, onChange, placeholder = '', type = 'text' }) {
  return (
    <div>
      <label className="block text-xs font-bold text-slate-700 mb-1">{label}</label>
      <input
        type={type}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600 bg-white"
      />
    </div>
  );
}

function ToggleField({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between gap-3 cursor-pointer py-1">
      <span className="text-xs font-bold text-slate-700">{label}</span>
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 accent-[#742384] cursor-pointer"
      />
    </label>
  );
}
