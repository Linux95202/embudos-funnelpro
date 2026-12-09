export default function DeliverySuccessAnimation() {
  return (
    <div className="relative w-full h-44 rounded-2xl overflow-hidden bg-gradient-to-b from-sky-100 via-emerald-50 to-emerald-100 border-2 border-emerald-300 shadow-inner select-none">
      {/* Decorative colorful confetti sparkles */}
      <span className="delivery-sparkle left-5 top-4 bg-amber-400" style={{ animationDelay: '0.2s' }} />
      <span className="delivery-sparkle right-8 top-6 bg-fuchsia-500" style={{ animationDelay: '0.5s' }} />
      <span className="delivery-sparkle left-12 top-14 bg-emerald-500" style={{ animationDelay: '0.8s' }} />
      <span className="delivery-sparkle right-14 top-12 bg-sky-500" style={{ animationDelay: '1.1s' }} />

      {/* Speech Bubble above courier's head */}
      <div className="delivery-bubble-pop absolute top-2.5 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap">
        <div className="bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-600 text-white font-black text-[11px] sm:text-xs px-3.5 py-1.5 rounded-full shadow-lg border-2 border-white flex items-center gap-1.5">
          <span>🎉</span>
          <span>¡PEDIDO ENTREGADO CON ÉXITO!</span>
        </div>
        <div className="w-2.5 h-2.5 bg-teal-500 border-r-2 border-b-2 border-white rotate-45 mx-auto -mt-1.5" />
      </div>

      {/* Ground */}
      <div className="absolute bottom-0 inset-x-0 h-6 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 border-t-2 border-emerald-300" />

      {/* Scene Container */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 w-56 h-28 flex items-end justify-center gap-3">
        {/* Animated Courier (HTML + CSS character) */}
        <div className="delivery-courier-walk relative flex flex-col items-center">
          {/* Cap */}
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-8 h-3.5 bg-gradient-to-r from-[#742384] to-purple-600 rounded-t-full border border-purple-900/20" />
            <div className="w-10 h-1.5 bg-amber-400 rounded-full -mt-0.5 ml-2 shadow-sm" />
          </div>
          {/* Head */}
          <div className="w-8 h-8 rounded-full bg-[#FFD1A9] border-2 border-amber-700/20 -mt-0.5 relative flex flex-col items-center justify-center shadow-sm">
            <div className="flex gap-2 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-900" />
              <span className="w-1.5 h-1.5 rounded-full bg-slate-900" />
            </div>
            {/* Smile */}
            <div className="w-3.5 h-1.5 border-b-2 border-rose-500 rounded-b-full mt-0.5" />
          </div>
          {/* Torso / Vest */}
          <div className="relative w-10 h-11 rounded-t-xl rounded-b-md bg-gradient-to-b from-emerald-500 to-teal-600 border-2 border-emerald-700/20 -mt-0.5 flex items-center justify-center shadow">
            <span className="text-[9px] font-black text-amber-300 tracking-tighter">PRO</span>
            {/* Thumbs-Up Arm */}
            <div className="delivery-thumb-up absolute -right-6 -top-1 flex items-center">
              <div className="w-4 h-2.5 bg-emerald-500 rounded-full -rotate-12 border border-emerald-700/20" />
              <span className="text-lg -ml-1 drop-shadow">👍</span>
            </div>
          </div>
          {/* Legs */}
          <div className="flex gap-1.5 -mt-0.5">
            <div className="w-3 h-5 bg-slate-800 rounded-b-md" />
            <div className="w-3 h-5 bg-slate-800 rounded-b-md" />
          </div>
        </div>

        {/* Dropped Package Box */}
        <div className="delivery-box-drop relative w-12 h-11 rounded-lg bg-gradient-to-br from-amber-300 via-amber-400 to-orange-400 border-2 border-amber-700/30 shadow-md flex items-center justify-center mb-0.5">
          {/* Ribbon */}
          <div className="absolute inset-y-0 w-2.5 bg-[#742384]" />
          <div className="absolute inset-x-0 h-2 bg-[#742384]/90 top-3" />
          <span className="relative z-10 text-xs font-black text-white bg-emerald-600 rounded-full w-5 h-5 flex items-center justify-center shadow">
            ✓
          </span>
        </div>
      </div>
    </div>
  );
}
