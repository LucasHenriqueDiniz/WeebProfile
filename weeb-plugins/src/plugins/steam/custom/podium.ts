import type { CustomDesign } from "../../shared/custom/source"

/** The three most played games on a podium. */
export const podium: CustomDesign = {
  id: "podium",
  name: "Podium",
  half: `<svg viewBox="0 0 415 281">
  <!-- Settings:
    {{$stage "Stage" = #5a2bd6}}
    {{$first "First place" = #ffc61f}}
    {{$second "Second place" = #4fd8ff}}
    {{$third "Third place" = #ff86b3}}
    {{$title "Title" = Most played games}}
  -->
  <style>
    text { font-family: Poppins, sans-serif; font-weight: 700; text-anchor: middle }
    .place1 { transform: translate(207.5px, 142px); fill: {{$first}} }
    .place2 { transform: translate(78px, 164px); fill: {{$second}} }
    .place3 { transform: translate(337px, 182px); fill: {{$third}} }
    .confetti { animation: fall 7s linear infinite }
    .light { animation: light 5s ease-in-out infinite alternate }
    .crown { animation: hop .8s ease-in-out infinite alternate }
    @keyframes fall { from { transform: translateY(30px) rotate(0); opacity: 0 } 25% { opacity: 1 } to { transform: translateY(300px) rotate(540deg) } }
    @keyframes light { from { transform: rotate(-9deg) } to { transform: rotate(9deg) } }
    @keyframes hop { to { transform: translateY(-5px) } }
  </style>
  <defs>
    <linearGradient id="stage" x2="0" y2="1"><stop stop-color="{{$stage}}"/><stop offset="1" stop-color="#1f1163"/></linearGradient>
    <clipPath id="card"><rect width="415" height="270" rx="24"/></clipPath>
    <clipPath id="cover"><rect x="-56" y="-50" width="112" height="42" rx="8"/></clipPath>
  </defs>
  <g clip-path="url(#card)">
    <rect width="415" height="270" fill="url(#stage)"/>
    <g fill="#ffe27a" opacity=".22">
      <g transform="translate(70 -20)"><path class="light" d="M-10 0L70 300H230L10 0Z"/></g>
      <g transform="translate(345 -20)"><path class="light" d="M10 0L-70 300H-230L-10 0Z" style="animation-delay:-3s"/></g>
    </g>
    {{#repeat 20}}
    <g transform="translate({{i * 67 % 410}} 0)"><rect class="confetti" width="8" height="13" rx="3" fill="hsl({{i * 83 % 360}} 95% 68%)" style="animation-delay:-{{i * 1.9}}s"/></g>
    {{/repeat}}

    <text x="22" y="40" font-size="{{fit(20, 268, $title)}}" fill="#fff" style="text-anchor:start">{{$title}}</text>
    <text x="393" y="40" font-size="14" fill="#d9ceff" style="text-anchor:end">{{hours_total}} h total</text>

    {{#repeat 3}}
    <g class="place{{n}}">
      <rect x="-60.5" width="121" height="160" rx="18"/>
      <rect x="-60.5" y="66" width="121" height="100" fill="#000" opacity=".08"/>
    </g>
    {{/repeat}}
    {{#top 3}}
    <g class="place{{n}}">
      <text y="37" font-size="25" fill="#1c0f57">{{hours}} h</text>
      <text y="57" font-size="12.5" fill="#1c0f57">{{name|16}}</text>
      <rect x="-60" y="-54" width="120" height="50" rx="12" fill="#fff"/>
      <image href="{{cover}}" x="-56" y="-50" width="112" height="42" preserveAspectRatio="xMidYMid slice" clip-path="url(#cover)"/>
      <circle cx="-59" cy="-55" r="12" fill="#1c0f57" stroke="#fff" stroke-width="3"/><text x="-59" y="-50.5" font-size="13" fill="#fff">{{n}}</text>
    </g>
    {{/top}}
    {{#top 1}}<path class="crown" d="M194 84L189 64L200 72L207.5 59L215 72L226 64L221 84Z" fill="#ffc61f" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>{{/top}}
  </g>
</svg>`,
}
