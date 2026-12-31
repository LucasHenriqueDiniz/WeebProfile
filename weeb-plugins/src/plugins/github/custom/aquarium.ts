import type { CustomDesign } from "../../shared/custom/source"

/** One fish per language, larger the larger its share of the code, as far as its place lets it. */
export const aquarium: CustomDesign = {
  id: "aquarium",
  name: "Aquarium",
  half: `<svg viewBox="0 0 415 281">
  <!-- Settings:
    {{$water "Water" = #2aa3e0}}
    {{$sand "Sand" = #ffe19a}}
    {{$fish "Fish, up to 5" = 5}}
    {{$title "Title" = What swims in my repos}}
    {{$number "What the octopus counts" = @contributions}}
    {{$says "What it says" = contributions a year!}}
  -->
  <style>
    text { font-family: Poppins, sans-serif; font-weight: 700 }
    .p1 { transform: translate(100px, 122px) }  .p2 { transform: translate(262px, 98px) }
    .p3 { transform: translate(366px, 138px) }  .p4 { transform: translate(203px, 180px) }
    .p5 { transform: translate(291px, 184px) }
    .p3 .share, .p4 .share, .p5 .share { display: none }
    .swim { animation: swim 5s ease-in-out infinite alternate }
    .weed { animation: weed 4s ease-in-out infinite alternate }
    .bubble { animation: rise 9s linear infinite }
    .wave { animation: wave 5s linear infinite }
    .hop { animation: hop .9s ease-in-out infinite alternate }
    @keyframes swim { from { transform: translateX(7px) } to { transform: translateX(-7px) } }
    @keyframes weed { from { transform: rotate(-5deg) } to { transform: rotate(6deg) } }
    @keyframes rise { from { transform: translateY(30px) } to { transform: translateY(-250px) } }
    @keyframes wave { to { transform: translateX(-60px) } }
    @keyframes hop { to { transform: translateY(-4px) } }
  </style>
  <defs>
    <linearGradient id="water" x2="0" y2="1">
      <stop stop-color="#b9f5f0"/><stop offset=".45" stop-color="#67dcee"/><stop offset="1" stop-color="{{$water}}"/>
    </linearGradient>
    <clipPath id="glass"><rect width="415" height="270" rx="24"/></clipPath>
    <g id="fish" stroke-linejoin="round">
      <path d="M22 0L48-17Q41 0 48 17Z"/><path d="M-8-15Q4-34 18-28L16-10Z"/><ellipse rx="32" ry="21"/>
    </g>
  </defs>
  <g clip-path="url(#glass)">
    <rect width="415" height="270" fill="url(#water)"/>
    <path d="M60 0H120L70 270H-30ZM190 0H230L250 270H150ZM300 0H350L440 270H330Z" fill="#fff" opacity=".2"/>
    <path class="wave" d="M0 0V12Q15 22 30 12T60 12T90 12T120 12T150 12T180 12T210 12T240 12T270 12T300 12T330 12T360 12T390 12T420 12T450 12T480 12V0Z" fill="#f2fffc"/>

    <g fill="none" stroke-linecap="round" stroke-width="10">
      <g transform="translate(20 244)"><path class="weed" d="M0 0Q-12-22 0-42T2-84" stroke="#12a06d"/></g>
      <g transform="translate(38 248)"><path class="weed" d="M0 0Q10-16 0-32T4-58" stroke="#3ecb86" style="animation-delay:-2s"/></g>
      <g transform="translate(400 246)"><path class="weed" d="M0 0Q12-20 0-38T-2-70" stroke="#12a06d" style="animation-delay:-1s"/></g>
      <path d="M368 246V206M368 228Q354 226 354 212M368 220Q383 218 382 202" stroke="#ff6f9c"/>
    </g>
    <path d="M0 234Q70 216 150 230T300 226T415 232V270H0Z" fill="{{$sand}}"/>
    <path d="M0 252Q90 238 190 250T415 246V270H0Z" fill="#fbc968"/>

    {{#repeat 9}}
    <circle class="bubble" cx="{{i * 97 % 390 + 14}}" cy="244" r="{{i % 3 * 2 + 3}}" fill="#fff" opacity=".6" style="animation-delay:-{{i * 1.7}}s"/>
    {{/repeat}}

    <text x="22" y="50" font-size="{{fit(20, 370, $title)}}" fill="#083a5e">{{$title}}</text>

    {{#languages min($fish, 5)}}
    <g transform="translate({{max(0, 3 - total) * 45}} 0)"><g class="p{{n}}"><g class="swim" style="animation-delay:-{{i * 1.3}}s">
      <g transform="scale({{min(percent / 50 + 0.66, 0.9 + max(0, 2 - i) * 0.32 + max(0, 1 - i) * 0.36)}})">
        <use href="#fish" fill="#fff" stroke="#fff" stroke-width="6"/>
        <use href="#fish" fill="{{color}}"/>
        <ellipse cx="-3" cy="9" rx="21" ry="8" fill="#fff" opacity=".28"/>
        <path d="M2 1Q15-3 17 8Q7 13 2 1Z" fill="#fff" opacity=".5"/>
        <circle cx="-16" cy="-5" r="7" fill="#fff"/><circle cx="-17.5" cy="-5" r="3.8" fill="#17132b"/>
        <path d="M-26 7Q-21 11-16 7" fill="none" stroke="#17132b" stroke-width="2.2" stroke-linecap="round"/>
      </g>
    </g></g></g>
    {{/languages}}
    <!-- The names again from the first, so that no fish swims over one -->
    {{#languages min($fish, 5)}}
    <g transform="translate({{max(0, 3 - total) * 45}} 0)"><g class="p{{n}}"><g class="swim" style="animation-delay:-{{i * 1.3}}s">
      <text y="{{min(percent * 0.48 + 31, 34 + max(0, 2 - i) * 10 + max(0, 1 - i) * 4)}}" font-size="13" text-anchor="middle" fill="#083a5e" stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke">{{name|12}}<tspan class="share"> {{percent}}%</tspan></text>
    </g></g></g>
    {{/languages}}

    <g transform="translate(48 204)"><g class="hop"><g transform="scale(1.9)" stroke-linecap="round" stroke-linejoin="round">
      <path d="M8 24C7 28 4.5 29 2 28M13 25C13 29 11 31 8.5 31M19 25C19 29 21 31 23.5 31M24 24C25 28 27.5 29 30 28" fill="none" stroke="#e8559b" stroke-width="4.2"/><path d="M7 20C2 20 1.5 14 5.5 13M25 20C30 20 30.5 14 26.5 13" fill="none" stroke="#e8559b" stroke-width="3.4"/><path d="M16 4C23.5 4 27.5 9 27.5 16C27.5 20 26 22.5 25 26H7C6 22.5 4.5 20 4.5 16C4.5 9 8.5 4 16 4Z" fill="#ff7ab8"/><circle cx="21.5" cy="8.6" r="1.7" fill="#ffb0d6"/><circle cx="24" cy="12" r="1.1" fill="#ffb0d6"/><circle cx="11.8" cy="17" r="3.7" fill="#fff"/><circle cx="20.2" cy="17" r="3.7" fill="#fff"/><circle cx="11.8" cy="17.2" r="2.3" fill="#2a1430"/><circle cx="20.2" cy="17.2" r="2.3" fill="#2a1430"/><path d="M14.2 21.8Q16 23.5 17.8 21.8" fill="none" stroke="#2a1430" stroke-width="1.5"/>
    </g></g></g>
    <path d="M130 223H332A16 16 0 0 1 332 255H130A16 16 0 0 1 115 243L105 237L114 236A16 16 0 0 1 130 223Z" fill="#fff"/>
    <text x="232" y="244.5" font-size="{{fit(14.5, 204, $number, $says)}}" text-anchor="middle" fill="#17132b">{{$number}} {{$says}}</text>
  </g>
</svg>`,
}
