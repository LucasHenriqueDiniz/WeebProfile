import type { CustomDesign } from "../../shared/custom/source"

/** The favorite anime hung out to dry, each with its score. */
export const clothesline: CustomDesign = {
  id: "clothesline",
  name: "Clothesline",
  half: `<svg viewBox="0 0 415 281">
  <!-- Settings:
    {{$sky "Sky" = #ffd0e0}}
    {{$hill "Hill" = #c4275f}}
    {{$pegs "Pegs" = #ffc61f}}
    {{$title "Title" = Favorite anime}}
  -->
  <style>
    text { font-family: Poppins, sans-serif; font-weight: 700 }
    .photo { animation: swing 3.2s ease-in-out infinite alternate }
    .cloud { animation: drift 26s linear infinite }
    @keyframes swing { from { transform: rotate(-4deg) } to { transform: rotate(4deg) } }
    @keyframes drift { from { transform: translateX(-130px) } to { transform: translateX(430px) } }
  </style>
  <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="{{$sky}}"/><stop offset="1" stop-color="#fff0d9"/></linearGradient>
    <clipPath id="card"><rect width="415" height="270" rx="24"/></clipPath>
    <clipPath id="cover"><rect x="-31" y="13" width="62" height="88" rx="7"/></clipPath>
    <path id="puff" d="M20 34A15 15 0 0 1 22 4A22 22 0 0 1 62-4A18 18 0 0 1 92 8A13 13 0 0 1 92 34Z" fill="#fff"/>
  </defs>
  <g clip-path="url(#card)">
    <rect width="415" height="270" fill="url(#sky)"/>
    <circle cx="352" cy="44" r="58" fill="#ffc861" opacity=".35"/><circle cx="352" cy="44" r="38" fill="#ffc861"/>
    <use class="cloud" href="#puff" y="60" style="animation-delay:-9s" opacity=".9"/>
    <use class="cloud" href="#puff" y="128" style="animation-delay:-21s" opacity=".7"/>
    <path d="M-10 244Q70 178 170 222T330 204T430 228V280H-10Z" fill="#ff8fb4"/>
    <path d="M-10 234Q90 206 210 230T430 218V280H-10Z" fill="{{$hill}}"/>

    <text x="22" y="40" font-size="{{fit(20, 285, $title)}}" fill="#8a1244">{{$title}}</text>
    <path d="M-6 65Q207 95 421 65" fill="none" stroke="#8a1244" stroke-width="5" stroke-linecap="round"/>

    {{#favorites 5}}
    <g transform="translate({{(i - (total - 1) / 2) * 78 + 207}} {{80.6 - (i - (total - 1) / 2) * (i - (total - 1) / 2) * 3.4}})"><g class="photo" style="animation-delay:-{{i * 1.1}}s">
      <rect x="-37" y="7" width="74" height="119" rx="11" fill="#fff"/>
      <image href="{{cover}}" x="-31" y="13" width="62" height="88" preserveAspectRatio="xMidYMid slice" clip-path="url(#cover)"/>
      <text y="118" font-size="13.5" text-anchor="middle" fill="#8a1244">★ {{score}}</text>
      <rect x="-6" y="-7" width="12" height="25" rx="5" fill="{{$pegs}}"/><rect x="-6" y="2" width="12" height="4.5" fill="#e08a00"/>
    </g></g>
    {{/favorites}}

    <text x="22" y="254" font-size="15" fill="#fff">{{anime_completed}} anime finished, {{episodes}} {{episodes|episode|episodes}}</text>
  </g>
</svg>`,
}
