import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import FunnelRenderer from '../components/FunnelRenderer.jsx';

export default function PublicFunnel() {
  const { slug } = useParams();
  const [funnel, setFunnel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/funnels/slug/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('Embudo no encontrado');
        }
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setFunnel(data);
        const rawTitle = data.hero?.headline || data.name || 'Oferta Especial';
        document.title =
          rawTitle.includes('-') && !rawTitle.includes(' ')
            ? rawTitle.replace(/-/g, ' ')
            : rawTitle;
        // Track page view
        fetch(`/api/funnels/${data.id}/track`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event: 'view' }),
        }).catch(() => {});

        // Inject TikTok Pixel if configured
        if (data.tracking?.tiktokPixelId && !window.ttq) {
          /* eslint-disable */
          !(function (w, d, t) {
            w.TiktokAnalyticsObject = t;
            var ttq = (w[t] = w[t] || []);
            ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie'];
            ttq.setAndDefer = function (t, e) {
              t[e] = function () {
                t.push([e].concat(Array.prototype.slice.call(arguments, 0)));
              };
            };
            for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
            ttq.instance = function (t) {
              for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]);
              return e;
            };
            ttq.load = function (e, n) {
              var i = 'https://analytics.tiktok.com/i18n/pixel/events.js';
              ttq._i = ttq._i || {};
              ttq._i[e] = [];
              ttq._i[e]._u = i;
              ttq._t = ttq._t || {};
              ttq._t[e] = +new Date();
              ttq._o = ttq._o || {};
              ttq._o[e] = n || {};
              var o = d.createElement('script');
              o.type = 'text/javascript';
              o.async = !0;
              o.src = i + '?sdkid=' + e + '&lib=' + t;
              var a = d.getElementsByTagName('script')[0];
              a.parentNode.insertBefore(o, a);
            };
            ttq.load(data.tracking.tiktokPixelId);
            ttq.page();
          })(window, document, 'ttq');
          /* eslint-enable */
        }

        // Inject Meta Pixel if configured
        if (data.tracking?.metaPixelId && !window.fbq) {
          /* eslint-disable */
          !(function (f, b, e, v, n, t, s) {
            if (f.fbq) return;
            n = f.fbq = function () {
              n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
            };
            if (!f._fbq) f._fbq = n;
            n.push = n;
            n.loaded = !0;
            n.version = '2.0';
            n.queue = [];
            t = b.createElement(e);
            t.async = !0;
            t.src = v;
            s = b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t, s);
          })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
          window.fbq('init', data.tracking.metaPixelId);
          window.fbq('track', 'PageView');
          /* eslint-enable */
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const handleTrack = (event) => {
    if (!funnel?.id) return;
    fetch(`/api/funnels/${funnel.id}/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event }),
    }).catch(() => {});
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-4 border-purple-700 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-500">Cargando oferta...</p>
        </div>
      </div>
    );
  }

  if (error || !funnel) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white rounded-2xl shadow-lg p-6 max-w-sm w-full text-center space-y-3">
          <h1 className="text-xl font-black text-slate-900">Embudo no encontrado</h1>
          <p className="text-sm text-slate-500">
            La URL <code className="bg-slate-100 px-1.5 py-0.5 rounded">/f/{slug}</code> no existe o fue eliminada.
          </p>
          <Link
            to="/"
            className="inline-block px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-bold"
          >
            Ir al Panel de Embudos
          </Link>
        </div>
      </div>
    );
  }

  return <FunnelRenderer funnel={funnel} onTrack={handleTrack} />;
}
