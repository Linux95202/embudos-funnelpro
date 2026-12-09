export default function DeliverySuccessAnimation() {
  return (
    <div className="relative w-full h-52 rounded-2xl overflow-hidden bg-gradient-to-b from-[#F4FBE9] via-white to-[#ECF7D8] border-2 border-[#7FB34A]/60 shadow-inner select-none">
      {/* Top Celebration Pill with Motion Graphics Shimmer */}
      <div className="delivery-bubble-pop absolute top-2 inset-x-0 flex justify-center z-20 px-2">
        <div className="relative overflow-hidden bg-gradient-to-r from-[#1D6B31] via-[#2E8B44] to-[#1D6B31] text-white font-black text-[11px] sm:text-xs px-3.5 py-1 rounded-full shadow-md border-2 border-white flex items-center gap-1.5">
          <span className="delivery-shimmer-bar" />
          <span className="relative z-10">🎉</span>
          <span className="relative z-10">¡COMPRA EXITOSA! TU PEDIDO ESTÁ LISTO</span>
        </div>
      </div>

      {/* Motion Graphics Confetti & Twinkling Geometric Accents */}
      <span className="delivery-confetti-1 left-[10%] top-8 bg-amber-400 rounded-sm" />
      <span className="delivery-confetti-2 left-[24%] top-12 bg-emerald-500 rounded-full" />
      <span className="delivery-confetti-1 right-[18%] top-9 bg-orange-400 rounded-sm" style={{ animationDelay: '0.5s' }} />
      <span className="delivery-confetti-2 right-[8%] top-14 bg-lime-500 rounded-full" style={{ animationDelay: '0.9s' }} />
      <span className="delivery-star-twinkle left-[18%] top-7 text-amber-400 text-xs font-black">✦</span>
      <span className="delivery-star-twinkle right-[24%] top-8 text-emerald-500 text-xs font-black" style={{ animationDelay: '0.7s' }}>✦</span>

      {/* Main Flat-Vector Motion Graphics Scene (SVG + CSS) */}
      <svg
        viewBox="0 0 420 220"
        className="w-full h-full pt-4"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Compra exitosa y entrega inmediata"
      >
        {/* Organic Ground & Background Blobs */}
        <ellipse cx="210" cy="196" rx="178" ry="20" fill="#A9CF6A" opacity="0.55" />
        <ellipse cx="215" cy="194" rx="125" ry="13" fill="#8CC04B" opacity="0.45" />
        <ellipse cx="122" cy="212" rx="34" ry="5" fill="#A9CF6A" opacity="0.7" />
        <ellipse cx="78" cy="213" rx="9" ry="3" fill="#A9CF6A" opacity="0.7" />

        {/* Soft Sage Background Shapes */}
        <path
          d="M55 182C38 148 52 110 82 118C98 122 108 148 102 182H55Z"
          fill="#CFE6A7"
        />
        <path
          d="M275 186C275 135 315 112 342 128C362 140 365 168 352 186H275Z"
          fill="#DCEEC0"
        />

        {/* Botanical Leaves (Right) */}
        <g className="delivery-leaf-sway" style={{ transformOrigin: '310px 185px' }}>
          <path
            d="M302 186C298 152 316 122 336 122C344 136 334 170 314 186H302Z"
            fill="#81B644"
          />
          <path d="M311 182L329 130" stroke="#4D8223" strokeWidth="1.5" strokeLinecap="round" />
          <path
            d="M320 186C326 158 348 142 362 148C362 164 345 182 328 186H320Z"
            fill="#95C758"
          />
          <path d="M326 183L354 154" stroke="#4D8223" strokeWidth="1.3" strokeLinecap="round" />
        </g>

        {/* Drifting Cloud */}
        <path
          className="delivery-cloud-drift"
          d="M192 52H224C224 44 217 39 210 41C207 34 196 35 194 43C189 44 188 50 192 52Z"
          fill="#A9CF6A"
          opacity="0.75"
        />

        {/* Animated Motion-Graphics Dashed Arc from Phone to Parachute */}
        <path
          className="delivery-dash-flow"
          d="M190 62Q255 32 308 66"
          stroke="#7AB33E"
          strokeWidth="1.8"
          strokeDasharray="5 5"
          strokeLinecap="round"
          opacity="0.65"
        />

        {/* Floating Cart Badge (Left) with Pulse Ring */}
        <g className="delivery-badge-bob" style={{ animationDelay: '0s' }}>
          <circle className="delivery-pulse-ring" cx="52" cy="108" r="18" stroke="#81B644" strokeWidth="1.5" />
          <circle cx="52" cy="108" r="18" fill="#EBF4D6" stroke="#D5E7B3" strokeWidth="1.5" />
          <path
            d="M42 102H46L48.5 113H58.5L60.5 105H47"
            stroke="#81B644"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="50" cy="116.5" r="1.5" fill="#81B644" />
          <circle cx="57" cy="116.5" r="1.5" fill="#81B644" />
        </g>

        {/* Floating Shopping Bag Badge (Top-Left) */}
        <g className="delivery-badge-bob" style={{ animationDelay: '0.7s' }}>
          <circle className="delivery-pulse-ring" cx="96" cy="56" r="18" stroke="#81B644" strokeWidth="1.5" style={{ animationDelay: '0.9s' }} />
          <circle cx="96" cy="56" r="18" fill="#EBF4D6" stroke="#D5E7B3" strokeWidth="1.5" />
          <rect x="89" y="51" width="14" height="14" rx="2" fill="#81B644" />
          <path
            d="M92.5 51V49C92.5 47 94 45.5 96 45.5C98 45.5 99.5 47 99.5 49V51"
            stroke="#5D8E2B"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>

        {/* Tilted 3D Smartphone with Spring Entrance */}
        <g className="delivery-phone-enter" style={{ transformOrigin: '146px 120px' }}>
          <g transform="rotate(-7 148 125)">
            {/* Phone Side Thickness */}
            <rect x="92" y="45" width="96" height="150" rx="14" fill="#185C2A" />
            {/* Phone Outer Frame */}
            <rect x="98" y="43" width="96" height="150" rx="14" fill="#8DC04E" />
            {/* Phone Screen */}
            <rect x="104" y="51" width="84" height="133" rx="9" fill="#F9FDF2" />
            {/* Top Speaker & Menu */}
            <rect x="136" y="46.5" width="20" height="2.2" rx="1" fill="#185C2A" />
            <line x1="168" y1="58" x2="180" y2="58" stroke="#6FA436" strokeWidth="2" strokeLinecap="round" />
            <line x1="172" y1="62" x2="180" y2="62" stroke="#6FA436" strokeWidth="2" strokeLinecap="round" />

            {/* Product Preview inside Phone */}
            <line x1="115" y1="90" x2="152" y2="90" stroke="#99C75E" strokeWidth="2.5" strokeLinecap="round" />

            {/* Animated Delivery Truck Row inside Phone */}
            <rect x="112" y="98" width="68" height="24" rx="5" fill="#EFF7DF" />
            <g className="delivery-truck-drive">
              {/* Speed lines */}
              <line x1="115" y1="107" x2="120" y2="107" stroke="#95C758" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="113" y1="111" x2="119" y2="111" stroke="#95C758" strokeWidth="1.5" strokeLinecap="round" />
              <rect x="122" y="103" width="18" height="12" rx="2" fill="#A9CF6A" />
              <path d="M140 106H147L150 110V115H140V106Z" fill="#F59E0B" />
              <circle cx="127" cy="116" r="2.3" fill="#185C2A" />
              <circle cx="145" cy="116" r="2.3" fill="#185C2A" />
            </g>

            {/* 3 Mini Feature Squares with Staggered Pulse */}
            <rect className="delivery-tile-pop" x="112" y="128" width="19" height="15" rx="3" fill="#FCD34D" />
            <rect className="delivery-tile-pop" x="136" y="128" width="19" height="15" rx="3" fill="#FCD34D" style={{ animationDelay: '0.2s' }} />
            <rect className="delivery-tile-pop" x="160" y="128" width="19" height="15" rx="3" fill="#FCD34D" style={{ animationDelay: '0.4s' }} />

            {/* Green CTA Pill inside Phone with Pulse Glow */}
            <g className="delivery-btn-pulse" style={{ transformOrigin: '146px 158px' }}>
              <rect x="112" y="149" width="68" height="18" rx="9" fill="#7AB33E" />
              <text
                x="146"
                y="161.5"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="8.5"
                fontWeight="900"
                fontFamily="system-ui, sans-serif"
              >
                ¡ENVIADO! ✓
              </text>
            </g>

            {/* Bottom Progress Bar & Home Button */}
            <rect x="116" y="172" width="60" height="5" rx="2.5" fill="#FCD34D" />
            <rect x="136" y="187" width="20" height="3" rx="1.5" fill="#185C2A" />
          </g>
        </g>

        {/* Cute Green Cup (Bottom Left) with Subtle Tilt */}
        <g className="delivery-cup-wiggle" style={{ transformOrigin: '88px 195px' }}>
          <path d="M88 148L78 134" stroke="#4D8223" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M72 152C72 141 104 141 104 152H72Z" fill="#95C758" />
          <rect x="69" y="151" width="38" height="5" rx="2.5" fill="#7AB33E" />
          <path d="M73 156H103L99 194C99 197 96 198 88 198C80 198 77 197 77 194L73 156Z" fill="#1E7B3B" />
          <rect x="81" y="166" width="15" height="11" rx="2" fill="#A9CF6A" />
        </g>

        {/* Golden Shopping Bag Popping from Phone */}
        <g className="delivery-bag-pop" style={{ transformOrigin: '165px 86px' }}>
          <rect x="148" y="65" width="16" height="12" rx="3" fill="#F59E0B" stroke="#185C2A" strokeWidth="1.5" />
          <path d="M150 76H174L180 100L158 104L150 76Z" fill="#FBBF24" />
          <path d="M174 76L180 100L168 102L166 76H174Z" fill="#F59E0B" />
          <path
            d="M157 76C157 70 166 69 167 76"
            stroke="#D97706"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        {/* Joyful Customer Character (Right of Phone) with Bounce & Arm Motion */}
        <g className="delivery-buyer-cheer" style={{ transformOrigin: '245px 190px' }}>
          {/* Back Leg */}
          <path d="M254 152L272 182L265 186L247 158Z" fill="#F6B89E" />
          <path d="M273 174L279 188C276 192 269 191 267 185L271 174Z" fill="#174D24" />

          {/* Front Leg */}
          <path d="M236 154L222 188L214 185L228 152Z" fill="#F6B89E" />
          <path d="M223 185L210 194C206 193 206 188 212 185L222 182Z" fill="#174D24" />

          {/* Pleated Emerald Skirt */}
          <path d="M228 118H250L278 175C254 188 220 185 207 174L228 118Z" fill="#1E7B3B" />
          <path d="M232 120L215 175" stroke="#8CC04B" strokeWidth="1.3" opacity="0.8" />
          <path d="M237 120L226 179" stroke="#8CC04B" strokeWidth="1.3" opacity="0.8" />
          <path d="M241 120L239 181" stroke="#8CC04B" strokeWidth="1.3" opacity="0.8" />
          <path d="M245 120L252 180" stroke="#8CC04B" strokeWidth="1.3" opacity="0.8" />
          <path d="M248 120L266 176" stroke="#8CC04B" strokeWidth="1.3" opacity="0.8" />

          {/* Coral / Red-Orange Inner Top */}
          <path d="M231 86H248L250 119H229L231 86Z" fill="#E8532B" />

          {/* Dark Green Blazer */}
          <path d="M224 85L233 85L232 120L220 120L224 85Z" fill="#175428" />
          <path d="M245 85L255 86L255 120L244 120L245 85Z" fill="#175428" />

          {/* Left Arm Reaching to Grab Bag (Animated) */}
          <g className="delivery-arm-reach" style={{ transformOrigin: '226px 90px' }}>
            <path
              d="M226 90L198 86L176 72"
              stroke="#175428"
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="174" cy="71" r="4" fill="#F6B89E" />
          </g>

          {/* Right Arm */}
          <path
            d="M252 91L265 114L274 123"
            stroke="#175428"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="276" cy="125" r="3.8" fill="#F6B89E" />

          {/* Hair (Back) */}
          <path
            d="M228 64C225 54 246 50 255 58C262 64 270 76 265 86C258 94 242 90 232 82Z"
            fill="#2B2E34"
          />

          {/* Face & Happy Smile */}
          <circle cx="240" cy="70" r="8.5" fill="#F6B89E" />
          <path d="M231 68C232 61 243 59 248 65C244 65 237 66 231 68Z" fill="#2B2E34" />
          <circle cx="237.5" cy="70" r="1" fill="#1F2937" />
          <circle cx="243" cy="70" r="1" fill="#1F2937" />
          <circle cx="235.5" cy="72.5" r="1.5" fill="#F08080" opacity="0.55" />
          <circle cx="244.5" cy="72.5" r="1.5" fill="#F08080" opacity="0.55" />
          <path d="M238 73.5Q240.5 76 243 73.5" stroke="#991B1B" strokeWidth="1.2" strokeLinecap="round" />
        </g>

        {/* Parachute Package (Far Right, Descending + Floating with Pulse Ring) */}
        <g className="delivery-parachute-float" style={{ transformOrigin: '320px 60px' }}>
          <path d="M294 64C294 42 346 42 346 64H294Z" fill="#1E7B3B" />
          <path d="M304 64C306 46 334 46 336 64H304Z" fill="#FBBF24" />
          <path d="M314 64C315 47 325 47 326 64H314Z" fill="#1E7B3B" />
          <line x1="296" y1="64" x2="318" y2="92" stroke="#1E7B3B" strokeWidth="1.1" />
          <line x1="308" y1="64" x2="319" y2="92" stroke="#1E7B3B" strokeWidth="1.1" />
          <line x1="320" y1="64" x2="320" y2="92" stroke="#1E7B3B" strokeWidth="1.1" />
          <line x1="332" y1="64" x2="321" y2="92" stroke="#1E7B3B" strokeWidth="1.1" />
          <line x1="344" y1="64" x2="322" y2="92" stroke="#1E7B3B" strokeWidth="1.1" />
          <rect x="303" y="92" width="34" height="28" rx="3" fill="#FCD34D" />
          <rect x="317" y="92" width="6" height="28" fill="#F59E0B" />
          <rect x="303" y="103" width="34" height="5" fill="#F59E0B" opacity="0.65" />
          <circle className="delivery-pulse-ring" cx="320" cy="105.5" r="7" stroke="#1E7B3B" strokeWidth="1.5" />
          <circle cx="320" cy="105.5" r="6" fill="#1E7B3B" />
          <path
            d="M317.2 105.5L319.2 107.5L323 103.5"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  );
}
