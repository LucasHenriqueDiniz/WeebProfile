import type { CustomDesign } from "../../shared/custom/source"

/** A banner: the page in a little browser window, with a hand that clicks it. */
export const windowDesign: CustomDesign = {
  id: "window",
  name: "Window",
  half: `<svg viewBox="0 0 415 190" font-family="Poppins, sans-serif">
  <!-- Settings:
    {{$color "Color" = @color}}
    {{$picture "Picture" = @image}}
  -->
  <style>
    .float { animation: float 6s ease-in-out infinite alternate }
    .blob { animation: blob 9s ease-in-out infinite alternate }
    .late { animation-delay: -4s }
    .hand { animation: hand 7s ease-in-out infinite }
    .ring { animation: ring 7s ease-out infinite }
    @keyframes float { from { transform: translateY(3px) } to { transform: translateY(-3px) } }
    @keyframes blob { from { transform: translate(0px, 0px) } to { transform: translate(-9px, 7px) } }
    @keyframes hand { 0%, 10% { transform: translate(20px, 14px) } 28%, 34% { transform: translate(0px, 0px) scale(1) } 37% { transform: translate(0px, 0px) scale(.84) } 41%, 72% { transform: translate(0px, 0px) scale(1) } 90%, 100% { transform: translate(20px, 14px) } }
    @keyframes ring { 0%, 36% { transform: scale(.2); opacity: 0 } 39% { opacity: .9 } 52%, 100% { transform: scale(1); opacity: 0 } }
  </style>
  <defs>
    <clipPath id="card"><rect width="415" height="182" rx="24"/></clipPath>
    <clipPath id="page"><path d="M0 22 H190 V112 Q190 124 178 124 H12 Q0 124 0 112 Z"/></clipPath>
    <linearGradient id="light" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>
  </defs>
  <g clip-path="url(#card)">
    <rect width="415" height="182" fill="{{$color}}"/>
    <rect width="415" height="182" fill="url(#light)"/>
    <g class="blob"><circle cx="386" cy="14" r="78" fill="#fff" opacity=".12"/></g>
    <g class="blob late"><circle cx="196" cy="186" r="58" fill="#fff" opacity=".1"/></g>
    <path d="M-6 150 C60 128 112 166 188 152 S330 128 421 150 V190 H-6 Z" fill="#000" opacity=".1"/>
    <path d="M-6 168 C70 150 140 180 224 166 S360 156 421 168 V190 H-6 Z" fill="#000" opacity=".1"/>
  </g>
  <g fill="{{ink($color)}}">
    {{#title_lines 2}}<text x="22" y="{{i * 26 + 112 - title_rows * 13 - description_rows * 9.5}}" font-size="{{min(27 - total * 2, fit(25, 176, text))}}" font-weight="700">{{text}}</text>{{/title_lines}}
    {{#description_lines 3}}<text x="22" y="{{i * 19 + 109 + title_rows * 13 - total * 9.5}}" font-size="{{fit(14, 178, text)}}" font-weight="500">{{text}}</text>{{/description_lines}}
  </g>
  <g transform="translate(208 28) rotate(-3 95 62)">
    <g class="float">
      <rect x="-3" y="4" width="196" height="128" rx="15" fill="#000" opacity=".22"/>
      <rect x="-3" y="-3" width="196" height="130" rx="15" fill="#fff"/>
      <rect y="0" width="190" height="24" rx="12" fill="#eef1f6"/>
      <rect y="14" width="190" height="10" fill="#eef1f6"/>
      <circle cx="14" cy="11.500" r="4" fill="#ff6b6b"/><circle cx="27" cy="11.500" r="4" fill="#ffc53d"/><circle cx="40" cy="11.500" r="4" fill="#3ccf7e"/>
      <rect x="54" y="4.500" width="124" height="14" rx="7" fill="#fff"/>
      <text x="62" y="15" font-size="{{max(8, fit(9.5, 108, domain))}}" font-weight="500" fill="#5b6472">{{domain|22}}</text>
      <g clip-path="url(#page)">
        <rect y="22" width="190" height="102" fill="{{$color}}"/>
        <rect y="22" width="190" height="102" fill="#fff" opacity=".72"/>
        <circle cx="95" cy="73" r="34" fill="#fff"/>
        <text x="95" y="86" text-anchor="middle" font-size="36" font-weight="700" fill="#1d2433">{{letter}}</text>
        <image href="{{icon}}" x="73" y="51" width="44" height="44" preserveAspectRatio="xMidYMid meet"/>
        <image href="{{$picture}}" y="22" width="190" height="102" preserveAspectRatio="xMidYMid slice"/>
      </g>
      <g transform="translate(150 98)">
        <g class="ring" opacity="0"><circle r="19" fill="none" stroke="#fff" stroke-width="4"/></g>
        <g class="hand"><path d="M0 0 L0 23 L5.800 17.800 L9.600 26.200 L14 24.200 L10.200 16 L17.600 15.200 Z" fill="#1d2433" stroke="#fff" stroke-width="2.600" stroke-linejoin="round"/></g>
      </g>
    </g>
  </g>
</svg>
`,
}
