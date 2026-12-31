import type { CustomDesign } from "../../shared/custom/source"

/** A banner: the site as a shop front, its name on the sign and a cat at the window. */
export const shop: CustomDesign = {
  id: "shop",
  name: "Shop",
  half: `<svg viewBox="0 0 415 190" font-family="Poppins, sans-serif">
  <!-- Settings:
    {{$color "Color" = @color}}
    {{$picture "Picture" = @image}}
  -->
  <style>
    .cloud { animation: cloud 50s linear infinite }
    .cloud2 { animation: cloud 50s linear -27s infinite }
    .tag { animation: tag 3.6s ease-in-out infinite alternate }
    .tail { animation: tail 2.4s ease-in-out infinite alternate }
    .blink { animation: blink 5s linear infinite }
    .lamp { animation: lamp 3s ease-in-out infinite alternate }
    .leaf { animation: leaf 4s ease-in-out infinite alternate }
    @keyframes cloud { from { transform: translateX(-80px) } to { transform: translateX(430px) } }
    @keyframes tag { from { transform: rotate(-7deg) } to { transform: rotate(7deg) } }
    @keyframes tail { from { transform: rotate(-14deg) } to { transform: rotate(16deg) } }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1) } 95%, 97% { transform: scaleY(.1) } }
    @keyframes lamp { from { opacity: .35 } to { opacity: .8 } }
    @keyframes leaf { from { transform: rotate(-3deg) } to { transform: rotate(3deg) } }
  </style>
  <defs>
    <clipPath id="card"><rect width="415" height="182" rx="24"/></clipPath>
    <clipPath id="glass"><rect x="62" y="92" width="150" height="66" rx="9"/></clipPath>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient>
  </defs>
  <g clip-path="url(#card)">
    <rect width="415" height="182" fill="{{$color}}"/>
    <rect width="415" height="182" fill="url(#sky)"/>
    <g class="cloud" fill="#fff"><g transform="translate(0 18)"><circle cx="14" cy="8" r="10"/><circle cx="30" cy="2" r="14"/><circle cx="48" cy="8" r="11"/><rect x="4" y="6" width="55" height="13" rx="6.500"/></g></g>
    <g class="cloud2" fill="#fff"><g transform="translate(0 40)"><circle cx="11" cy="6" r="8"/><circle cx="24" cy="1" r="11"/><circle cx="38" cy="6" r="9"/><rect x="3" y="5" width="44" height="10" rx="5"/></g></g>
    <g fill="{{$color}}" opacity=".3"><circle cx="8" cy="132" r="34"/><circle cx="410" cy="128" r="38"/></g>
    <g transform="translate(22 162)"><g class="leaf"><rect x="-4" y="-34" width="8" height="38" rx="4" fill="#8a5a34"/><circle cy="-50" r="21" fill="#38a862"/><circle cx="-6" cy="-57" r="9" fill="#5fc583"/></g></g>
    <g transform="translate(394 162)"><g class="leaf"><rect x="-4" y="-34" width="8" height="38" rx="4" fill="#8a5a34"/><circle cy="-48" r="19" fill="#38a862"/><circle cx="-5" cy="-54" r="8" fill="#5fc583"/></g></g>
    <rect y="160" width="415" height="30" fill="{{$color}}"/><rect y="160" width="415" height="30" fill="#0b1020" opacity=".55"/>
    <rect y="160" width="415" height="4" fill="#fff" opacity=".25"/>
  </g>
  <rect x="44" y="60" width="327" height="102" rx="6" fill="#fff6e6"/>
  <rect x="44" y="60" width="327" height="30" fill="#000" opacity=".08"/>
  <g>
    <rect x="58" y="88" width="158" height="74" rx="12" fill="#fff"/>
    <g clip-path="url(#glass)">
      <rect x="62" y="92" width="150" height="66" fill="{{$color}}"/><rect x="62" y="92" width="150" height="66" fill="#fff" opacity=".7"/>
      <circle cx="137" cy="125" r="24" fill="#fff"/>
      <text x="137" y="134.500" text-anchor="middle" font-size="27" font-weight="700" fill="#1d2433">{{letter}}</text>
      <image href="{{icon}}" x="122" y="110" width="30" height="30" preserveAspectRatio="xMidYMid meet"/>
      <image href="{{$picture}}" x="62" y="92" width="150" height="66" preserveAspectRatio="xMidYMid slice"/>
      <path d="M70 160 L100 88 H116 L86 160 Z" fill="#fff" opacity=".28"/>
    </g>
  </g>
  <rect x="230" y="92" width="50" height="70" rx="8" fill="{{$color}}"/><rect x="230" y="92" width="50" height="70" rx="8" fill="#000" opacity=".14"/>
  <rect x="237" y="99" width="36" height="34" rx="6" fill="#fff" opacity=".85"/><circle cx="272" cy="142" r="3.500" fill="#ffd45c"/>
  <g transform="translate(255 101)"><g class="tag"><path d="M-9 9 L0 0 L9 9" fill="none" stroke="#6b4426" stroke-width="2"/><rect x="-14" y="8" width="28" height="16" rx="4" fill="#ff7a59"/><path d="M-6 16.500 L-1.500 20 L6 12.500" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g></g>
  <rect x="294" y="92" width="64" height="48" rx="10" fill="#fff"/><rect x="298" y="96" width="56" height="40" rx="7" fill="#bfe3f7"/>
  <g transform="translate(326 136)">
    <g transform="translate(13 -3)"><g class="tail"><path d="M0 0 C12 -2 15 -12 9 -19" fill="none" stroke="#3a3f55" stroke-width="6" stroke-linecap="round"/></g></g>
    <path d="M-13 0 C-14 -13 -8 -18 0 -18 C8 -18 14 -13 13 0 Z" fill="#3a3f55"/>
    <path d="M-12 -24 L-10.500 -36 L-3 -30 H3 L10.500 -36 L12 -24 C12 -16 6 -12 0 -12 C-6 -12 -12 -16 -12 -24 Z" fill="#474d68"/>
    <g transform="translate(0 -23)"><g class="blink"><ellipse cx="-5" rx="2.700" ry="3.300" fill="#ffe07a"/><ellipse cx="5" rx="2.700" ry="3.300" fill="#ffe07a"/><circle cx="-5" r="1.400" fill="#14171f"/><circle cx="5" r="1.400" fill="#14171f"/></g></g>
    <path d="M-1.800 -18.500 H1.800 L0 -16.600 Z" fill="#ff9db0"/>
  </g>
  <rect x="290" y="136" width="72" height="8" rx="4" fill="#d9a066"/>
  <g fill="#ff7a9c"><circle cx="302" cy="133" r="4.500"/><circle cx="351" cy="133" r="4.500"/></g><g fill="#ffd45c"><circle cx="311" cy="134" r="3.500"/><circle cx="342" cy="134" r="3.500"/></g>
  <g>
    {{#repeat 11}}<path d="M{{i * 30.727 + 38.500}} 60 h30.727 v20 a15.363 13 0 0 1 -30.727 0 Z" fill="#fff"/><path d="M{{i * 30.727 + 38.500}} 60 h30.727 v20 a15.363 13 0 0 1 -30.727 0 Z" fill="{{$color}}" opacity="{{max(0, 1 - i % 2)}}"/>{{/repeat}}
    <rect x="38.500" y="60" width="338" height="7" fill="#000" opacity=".12"/>
  </g>
  <rect x="58" y="17" width="299" height="46" rx="14" fill="#000" opacity=".18"/>
  <rect x="58" y="13" width="299" height="46" rx="14" fill="{{$color}}"/>
  <rect x="61.500" y="16.500" width="292" height="39" rx="11" fill="none" stroke="{{ink($color)}}" stroke-width="2.500" opacity=".45"/>
  <g transform="translate({{207.5 - min(222, width(title, 21) * 1.03) / 2}} 36)">
    <circle cx="-6" r="15" fill="#fff"/>
    <text x="-6" y="6.500" text-anchor="middle" font-size="18" font-weight="700" fill="#1d2433">{{letter}}</text>
    <image href="{{icon}}" x="-16" y="-10" width="20" height="20" preserveAspectRatio="xMidYMid meet"/>
    <text x="17" y="{{max(14, fit(21, 222, title)) * 0.36}}" font-size="{{max(14, fit(21, 222, title))}}" font-weight="700" fill="{{ink($color)}}">{{title|26}}</text>
  </g>
  <text x="207.500" y="177" text-anchor="middle" font-size="12.500" font-weight="600" fill="#fff">{{description|50}}</text>
</svg>
`,
}
