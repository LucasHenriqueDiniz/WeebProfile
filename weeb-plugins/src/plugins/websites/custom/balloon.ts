import type { CustomDesign } from "../../shared/custom/source"

/** A banner: the icon on a hot air balloon, over hills. */
export const balloon: CustomDesign = {
  id: "balloon",
  name: "Balloon",
  half: `<svg viewBox="0 0 415 190" font-family="Poppins, sans-serif">
  <!-- Settings:
    {{$color "Color" = @color}}
    {{$icon "Icon" = @icon}}
  -->
  <style>
    .bob { animation: bob 5s ease-in-out infinite alternate }
    .rock { animation: rock 7s ease-in-out infinite alternate }
    .far { animation: bob 6s ease-in-out -3s infinite alternate }
    .cloud { animation: cloud 46s linear infinite }
    .cloud2 { animation: cloud2 34s linear -20s infinite }
    .bird { animation: bird 16s linear -2s infinite }
    .wing { animation: wing .5s ease-in-out infinite alternate }
    @keyframes bob { from { transform: translateY(4px) } to { transform: translateY(-4px) } }
    @keyframes rock { from { transform: rotate(-2.5deg) } to { transform: rotate(2.5deg) } }
    @keyframes cloud { from { transform: translateX(-90px) } to { transform: translateX(440px) } }
    @keyframes cloud2 { from { transform: translateX(440px) } to { transform: translateX(-90px) } }
    @keyframes bird { from { transform: translate(-30px, 0px) } 50% { transform: translate(205px, 12px) } to { transform: translate(445px, 0px) } }
    @keyframes wing { from { transform: scaleY(1) } to { transform: scaleY(.35) } }
  </style>
  <defs>
    <clipPath id="card"><rect width="415" height="182" rx="24"/></clipPath>
    <clipPath id="bag"><path d="M0 -47 C29 -47 45 -26 45 -3 C45 19 25 31 14 46 H-14 C-25 31 -45 19 -45 -3 C-45 -26 -29 -47 0 -47 Z"/></clipPath>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity=".93"/></linearGradient>
  </defs>
  <g clip-path="url(#card)">
    <rect width="415" height="182" fill="{{$color}}"/>
    <rect width="415" height="182" fill="url(#sky)"/>
    <circle cx="259" cy="31" r="22" fill="#ffd45c" opacity=".3"/><circle cx="259" cy="31" r="14" fill="#ffd45c"/>
    <g class="cloud" fill="#fff"><g transform="translate(0 16)"><circle cx="14" cy="8" r="10"/><circle cx="30" cy="2" r="14"/><circle cx="48" cy="8" r="11"/><rect x="4" y="6" width="55" height="13" rx="6.500"/></g></g>
    <g class="cloud2" fill="#fff"><g transform="translate(0 124)"><circle cx="11" cy="6" r="8"/><circle cx="24" cy="1" r="11"/><circle cx="38" cy="6" r="9"/><rect x="3" y="5" width="44" height="10" rx="5"/></g></g>
    <g class="bird"><g transform="translate(0 16)" fill="none" stroke="#3c4660" stroke-width="3" stroke-linecap="round"><path class="wing" d="M-9 -4 Q-4 -7 0 0 Q4 -7 9 -4"/></g></g>
    <g fill="{{$color}}">
      <path d="M-6 140 C40 112 84 116 128 138 S232 156 288 128 S380 112 421 130 V190 H-6 Z" opacity=".28"/>
      <path d="M-6 158 C60 136 118 146 176 158 S300 168 421 144 V190 H-6 Z" opacity=".5"/>
      <path d="M-6 172 C80 158 170 172 250 168 S370 160 421 168 V190 H-6 Z"/>
    </g>
    <g fill="#2f9e57"><path d="M20 164 L30 136 L40 164 Z"/><path d="M36 167 L44 146 L52 167 Z"/><path d="M232 171 L241 148 L250 171 Z"/><path d="M386 166 L396 138 L406 166 Z"/></g>
    <g transform="translate(262 96) scale(.36)"><g class="far">
      <path d="M0 -47 C29 -47 45 -26 45 -3 C45 19 25 31 14 46 H-14 C-25 31 -45 19 -45 -3 C-45 -26 -29 -47 0 -47 Z" fill="#fff"/>
      <g clip-path="url(#bag)" fill="{{$color}}" opacity=".55"><rect x="-45" y="-47" width="18" height="94"/><rect x="-9" y="-47" width="18" height="94"/><rect x="27" y="-47" width="18" height="94"/></g>
      <rect x="-11" y="56" width="22" height="16" rx="5" fill="#8a5a34"/><path d="M-11 46 V58 M11 46 V58" stroke="#8a5a34" stroke-width="4"/>
    </g></g>
  </g>
  {{#title_lines 2}}<text x="22" y="{{i * 26 + 98 - title_rows * 13 - description_rows * 9.5}}" font-size="{{min(28 - total * 2, fit(26, 206, text))}}" font-weight="700" fill="#1d2433">{{text}}</text>{{/title_lines}}
  {{#description_lines 3}}<text x="22" y="{{i * 19 + 95 + title_rows * 13 - total * 9.5}}" font-size="{{fit(14, 206, text)}}" font-weight="500" fill="#333c52">{{text}}</text>{{/description_lines}}
  <g transform="translate(338 70)"><g class="bob"><g class="rock">
    <path d="M-12 46 L-10 62 M12 46 L10 62" stroke="#6b4426" stroke-width="3" stroke-linecap="round"/>
    <rect x="-14" y="60" width="28" height="20" rx="6" fill="#a86d3d"/><rect x="-14" y="60" width="28" height="7" rx="3.500" fill="#8a5a34"/>
    <g clip-path="url(#bag)">
      <rect x="-46" y="-48" width="92" height="96" fill="#fff"/>
      <g fill="{{$color}}"><path d="M-46 -48 H-26 Q-38 0 -14 47 H-46 Z"/><path d="M-11 -48 H11 Q17 0 6 47 H-6 Q-17 0 -11 -48 Z"/><path d="M46 -48 H26 Q38 0 14 47 H46 Z"/></g>
      <path d="M20 -48 C40 -20 30 20 8 48 H46 V-48 Z" fill="#000" opacity=".1"/>
      <ellipse cx="-22" cy="-24" rx="9" ry="14" fill="#fff" opacity=".35" transform="rotate(24 -22 -24)"/>
    </g>
    <rect x="-15" y="44" width="30" height="6" rx="3" fill="#1d2433" opacity=".75"/>
    <circle cy="-6" r="23" fill="#fff"/>
    <text y="3.500" text-anchor="middle" font-size="26" font-weight="700" fill="#1d2433">{{letter}}</text>
    <image href="{{$icon}}" x="-15" y="-21" width="30" height="30" preserveAspectRatio="xMidYMid meet"/>
  </g></g></g>
</svg>
`,
}
