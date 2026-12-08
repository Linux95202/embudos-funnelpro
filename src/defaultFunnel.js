export function createDefaultFunnel(overrides = {}) {
  const id = overrides.id || `fnl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  return {
    id,
    name: overrides.name || 'Audífonos Pro Max — Oferta Lanzamiento',
    slug: overrides.slug || 'audifonos-pro-max',
    status: 'published',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    theme: {
      primaryColor: '#742384', // Yape purple / high-contrast
      ctaColor: '#16a34a',     // High-converting green CTA
      accentColor: '#f59e0b',  // Urgency amber
      bgStyle: 'light',
    },
    header: {
      topBarEnabled: true,
      topBarText: '🔥 ENVÍO GRATIS SOLO POR HOY • PAGO SEGURO CON YAPE',
    },
    hero: {
      badgeText: 'OFERTA LIMITADA -50% DCTO',
      headline: 'Audífonos Pro Max con Cancelación Activa de Ruido',
      subheadline:
        'Sonido envolvente de estudio, hasta 40 horas de batería y resistencia al agua IPX5. Pide hoy con descuento exclusivo y recíbelo en la puerta de tu casa.',
      imageUrl:
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
      videoUrl: '',
      videoAsHero: false,
      galleryUrls: [
        'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=600&q=80',
        'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=600&q=80',
      ],
      videoUrls: [],
      rating: 4.9,
      reviewsCount: 348,
    },
    urgency: {
      timerEnabled: true,
      timerLabel: '⚡ ¡Esta oferta relámpago termina en:',
      timerMode: 'evergreen', // 'evergreen' | 'fixed'
      timerMinutes: 15,
      timerEndDate: '',
      stockEnabled: true,
      stockRemaining: 7,
      stockText: '¡Últimas {stock} unidades disponibles a este precio!',
    },
    pricing: {
      currency: 'S/',
      originalPrice: 199,
      offerPrice: 99,
      discountBadge: 'AHORRAS 50%',
      offers: [
        {
          id: 'off_1',
          title: '1 Unidad — Pack Individual',
          subtitle: 'Incluye cable USB-C + estuche protector',
          price: 99,
          originalPrice: 199,
          badge: '',
        },
        {
          id: 'off_2',
          title: '2 Unidades — Pack Dúo (2x1 Especial)',
          subtitle: '¡El más vendido! Envío Express GRATIS',
          price: 169,
          originalPrice: 398,
          badge: 'MÁS VENDIDO 🔥',
        },
      ],
    },
    cta: {
      buyButtonText: 'COMPRAR AHORA CON YAPE',
      buyButtonSubtext: 'Verificación inmediata • Envío asegurado',
      stickyCtaEnabled: true,
      whatsappDirectEnabled: true,
      whatsappDirectNumber: '51987654321',
      whatsappDirectText: '¿Dudas? Pregúntanos por WhatsApp',
      whatsappDirectMessage: 'Hola, estoy viendo la oferta de Audífonos Pro Max y tengo una consulta.',
    },
    payment: {
      mode: 'yape', // 'yape' | 'hotmart' | 'auto'
      yapeEnabled: true,
      hotmartUrl: '',
      hotmartButtonText: 'Pagar con Tarjeta / Hotmart (Entrega Automática)',
      autoDeliveryUrl: '',
      plinNumber: '987 654 321',
      plinName: 'Carlos Mendoza Quispe',
      plinQrUrl: '',
      yapeQrUrl:
        'https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=yape://pay?phone=987654321',
      yapeNumber: '987 654 321',
      yapeName: 'Carlos Mendoza Quispe',
      yapeInstructions:
        'Escanea el código QR desde tu app Yape o yapea al número indicado por el monto exacto de tu pedido.',
      proofWhatsappNumber: '51987654321',
      proofButtonText: 'Enviar captura de pago por WhatsApp',
      proofMessageTemplate:
        'Hola! Acabo de realizar mi pago por Yape de {monto} por "{producto}" ({oferta}). Adjunto mi captura de pago para verificación y envío.',
      extraMethods: [
        {
          id: 'plin',
          name: 'Plin (Opcional)',
          enabled: false,
          detail: '987 654 321 — Carlos Mendoza',
        },
      ],
    },
    content: {
      benefits: [
        {
          icon: 'zap',
          title: 'Cancelación de Ruido Real',
          description: 'Aísla hasta el 95% del ruido exterior en transporte, oficina o gimnasio.',
        },
        {
          icon: 'shield',
          title: 'Batería de Larga Duración',
          description: 'Hasta 40 horas continuas de música y llamadas sin preocuparte por el cargador.',
        },
        {
          icon: 'truck',
          title: 'Envío Rápido y Seguro',
          description: 'Despacho inmediato tras verificar tu Yape. Lima en 24h y provincias 24-48h.',
        },
      ],
      testimonials: [
        {
          name: 'Andrea R.',
          city: 'Lima',
          rating: 5,
          text: 'Me llegaron al día siguiente de enviar mi captura de Yape. El sonido es brutal por el precio.',
        },
        {
          name: 'Luis F.',
          city: 'Arequipa',
          rating: 5,
          text: 'Compré el pack dúo con mi enamorada. Súper fácil pagar por Yape y atención rápida por WhatsApp.',
        },
      ],
      faqs: [
        {
          question: '¿Cómo confirmo mi compra después de yapear?',
          answer:
            'Solo presiona el botón "Enviar captura de pago por WhatsApp" debajo del QR, adjunta tu comprobante y coordinamos el envío de inmediato.',
        },
        {
          question: '¿Cuánto demora el envío?',
          answer:
            'Lima Metropolitana entrega en 24 horas hábiles. Provincias de 24 a 72 horas vía Olva Courier o Shalom.',
        },
      ],
      guaranteeText: 'Garantía de 30 días contra fallas de fábrica • Compra 100% protegida',
      fomoEnabled: true,
      valueStack: [
        { title: 'Producto Principal + Accesorios', value: 'S/ 149', isFreeBonus: false },
        { title: 'Envío Express Asegurado', value: 'S/ 25', isFreeBonus: true },
        { title: 'Garantía de Reemplazo Inmediato', value: 'S/ 25', isFreeBonus: true },
      ],
    },
    tracking: {
      metaPixelId: '',
      tiktokPixelId: '',
    },
    stats: {
      views: 0,
      buyClicks: 0,
      proofClicks: 0,
    },
    ...overrides,
  };
}
