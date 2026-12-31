import type { CustomDesign } from "../../shared/custom/source"

/** One building per month: the more contributions, the taller. An octopus drives by. */
export const city: CustomDesign = {
  id: "city",
  name: "City",
  half: `<svg viewBox="0 0 415 310">
  <!-- Settings:
    {{$sky "Sky" = #1d1160}}
    {{$car "Car" = #ffc61f}}
    {{$number "Big number" = @contributions}}
    {{$caption "Caption" = contributions}}
    {{$line "Second line" = in the last year}}
    {{$banner "Plane banner" = one building per month}}
  -->
  <style>
    text { font-family: Poppins, sans-serif; font-weight: 700; fill: #fff }
    .twinkle { animation: twinkle 2.4s ease-in-out infinite alternate }
    .cloud { animation: drift 60s linear infinite }
    .plane { animation: fly 26s linear infinite }
    .banner { animation: wave 1.2s ease-in-out infinite alternate }
    .propeller { animation: propeller .12s linear infinite alternate }
    .shooting { animation: shooting 9s ease-in infinite }
    .car { animation: drive 12s linear infinite }
    .bus { animation: bus 15s linear infinite }
    .shake { animation: shake .45s ease-in-out infinite alternate }
    .moon { animation: moon 5s ease-in-out infinite alternate }
    @keyframes twinkle { to { opacity: .15 } }
    @keyframes drift { from { transform: translateX(-180px) } to { transform: translateX(415px) } }
    @keyframes fly { from { transform: translateX(330px) } to { transform: translateX(-380px) } }
    @keyframes wave { from { transform: skewY(-1.6deg) } to { transform: skewY(1.6deg) } }
    @keyframes propeller { to { transform: scaleY(.15) } }
    @keyframes shooting { 0%, 86% { transform: translate(0, 0); opacity: 0 } 88% { opacity: 1 } 100% { transform: translate(-230px, 96px); opacity: 0 } }
    @keyframes drive { from { transform: translateX(-140px) } to { transform: translateX(445px) } }
    @keyframes bus { from { transform: translateX(445px) } to { transform: translateX(-120px) } }
    @keyframes shake { to { transform: translateY(-2px) } }
    @keyframes moon { to { opacity: .55 } }
  </style>
  <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="{{$sky}}"/><stop offset=".42" stop-color="#5a24b0"/><stop offset=".68" stop-color="#c04aa4"/><stop offset=".84" stop-color="#ff9a7d"/></linearGradient>
    <linearGradient id="shade"><stop stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#12083a" stop-opacity="0"/><stop offset="1" stop-color="#12083a" stop-opacity=".34"/></linearGradient>
    <linearGradient id="beam"><stop stop-color="#fff3a8" stop-opacity=".75"/><stop offset="1" stop-color="#fff3a8" stop-opacity="0"/></linearGradient>
    <clipPath id="card"><rect width="415" height="300" rx="24"/></clipPath>
    <pattern id="windows" x="-13.5" y="7" width="27" height="32" patternUnits="userSpaceOnUse"><g fill="#ffe98a"><rect x="3.75" y="0" width="6" height="8.5" rx="2.5"/><rect x="17.25" y="16" width="6" height="8.5" rx="2.5"/></g><g fill="#fff" opacity=".34"><rect x="17.25" y="0" width="6" height="8.5" rx="2.5"/><rect x="3.75" y="16" width="6" height="8.5" rx="2.5"/></g></pattern>
    <path id="roof0" d="M-16 1A16 15 0 0 1 16 1Z"/>
    <g id="roof1"><rect x="-12" y="-7" width="24" height="9" rx="4"/><rect x="-2" y="-24" width="4" height="20" rx="2"/><circle cy="-25" r="3.5" fill="#ff5d6c"/></g>
    <path id="roof2" d="M-20 2L-14-10H14L20 2Z"/>
    <path id="puff" d="M20 34A15 15 0 0 1 22 4A22 22 0 0 1 62-4A18 18 0 0 1 92 8A13 13 0 0 1 92 34Z" fill="#fff"/>
    <path id="spark" d="M0-7Q1-1 7 0Q1 1 0 7Q-1 1-7 0Q-1-1 0-7Z" fill="#fff"/>
  </defs>
  <g clip-path="url(#card)">
    <rect width="415" height="300" fill="url(#sky)"/>
    {{#repeat 16}}
    <circle class="twinkle" cx="{{i * 91 % 401 + 7}}" cy="{{i * 47 % 70 + 84}}" r="{{i % 3 * 0.6 + 1}}" fill="#fff" style="animation-delay:-{{i * 0.7}}s"/>
    {{/repeat}}
    <g transform="translate(312 92) scale(0.9)"><use class="twinkle" href="#spark" style="animation-delay:-0s"/></g><g transform="translate(232 82) scale(0.7)"><use class="twinkle" href="#spark" style="animation-delay:-0.8s"/></g>
    <path class="shooting" d="M330 24l46 -19" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0"/>
    <g transform="translate(368 50)"><circle class="moon" r="46" fill="#ffeeb0" opacity=".28"/><circle r="29" fill="#ffeeb0"/><g fill="#f3cf7e"><circle cx="-11" cy="-9" r="5.5"/><circle cx="12" cy="6" r="4"/><circle cx="-6" cy="13" r="3"/></g></g>
    <use class="cloud" href="#puff" y="92" opacity=".3" style="animation-delay:-14s"/><use class="cloud" href="#puff" y="118" opacity=".22" style="animation-delay:-44s"/>

    <text x="20" y="45" font-size="{{fit(29, 306, $number, $caption)}}">{{$number}} {{$caption}}</text>
    <text x="21" y="69" font-size="{{fit(17, 290, $line)}}" style="fill:#e6d2ff">{{$line}}</text>

    <g fill="#6a2a9c">{{#repeat 17}}<rect x="{{i * 26 - 8}}" y="{{130 + i * 43 % 58}}" width="23" height="150" rx="6"/>{{/repeat}}</g>
    <g fill="#43197a">{{#repeat 13}}<rect x="{{i * 34 - 14}}" y="{{164 + i * 29 % 40}}" width="30" height="120" rx="7"/>{{/repeat}}</g>

    <g class="plane" style="animation-delay:-11s"><g transform="translate(92 108)"><g class="shake">
      <path d="M46 0H66" stroke="#fff" stroke-width="2.5"/>
      <g transform="translate(64 0)"><g class="banner"><rect y="-13" width="196" height="26" rx="8" fill="#ffd23f"/><path d="M196-13l12 13l-12 13Z" fill="#ffd23f"/><text x="98" y="5" font-size="{{fit(13, 184, $banner)}}" text-anchor="middle" style="fill:#3a1470">{{$banner}}</text></g></g>
      <path d="M44-3L52-17H40L30-6Z" fill="#ff6f9c"/><path d="M-2 0A22 12 0 0 1 20-12Q44-10 50 0Q44 9 20 10A22 11 0 0 1 -2 0Z" fill="#fff"/><path d="M12-9A14 9 0 0 1 24-12V-3H6Z" fill="#7fdcf2"/><path d="M16 2H36L30 15H22Z" fill="#ff6f9c"/>
      <g transform="translate(-4 0)"><ellipse class="propeller" rx="2.5" ry="14" fill="#ffd23f"/></g>
    </g></g></g>

    {{#months 12}}
    <g transform="translate({{i * 32.6 + 28}} {{214 - sqrt(percent) * 9.6}})">
      <g fill="hsl({{i * 47 % 200 + 168}} 82% 62%)"><use href="#roof{{i % 3}}" transform="scale(.7)"/><rect x="-13.5" width="27" height="190" rx="6"/></g>
      <rect x="-13.5" y="7" width="27" height="180" fill="url(#windows)" transform="translate(0 0)"/>
      <rect x="-13.5" width="27" height="190" rx="6" fill="url(#shade)"/>
      <g transform="translate(0 -20)" opacity="{{max(0, percent - 99)}}"><g class="twinkle"><use href="#spark" transform="scale(1.5)"/></g></g>
    </g>
    {{/months}}

    <rect y="224" width="415" height="300" fill="#38196b"/>
    {{#repeat 13}}<g transform="translate({{i * 32.6 + 11.7}} 226)"><circle cx="-5" cy="-4" r="6" fill="#1f9d7c"/><circle cx="4" cy="-3" r="5" fill="#33c795"/></g>{{/repeat}}
    <rect y="226" width="415" height="4" fill="#ffb36b"/>
    {{#months 12}}
    <text x="{{i * 32.6 + 28}}" y="248" font-size="15" text-anchor="middle">{{letter}}</text>
    {{/months}}
    <rect y="256" width="415" height="60" fill="#190c3d"/>
    {{#repeat 9}}<rect x="{{i * 50 + 6}}" y="277" width="26" height="4" rx="2" fill="#ffc61f" opacity=".75"/>{{/repeat}}

    <g class="bus" style="animation-delay:-2.2s"><g transform="translate(0 248) scale(.8)"><g class="shake"><rect width="78" height="30" rx="9" fill="#2fc7c9"/><rect y="17" width="78" height="13" rx="6" fill="#1a9aa6"/><g fill="#e8fdff"><rect x="7" y="6" width="15" height="10" rx="3"/><rect x="26" y="6" width="15" height="10" rx="3"/><rect x="45" y="6" width="15" height="10" rx="3"/></g><circle cx="3" cy="22" r="3.5" fill="#fff3a8"/></g><g fill="#17132b" stroke="#fff" stroke-width="3"><circle cx="18" cy="31" r="7"/><circle cx="60" cy="31" r="7"/></g></g></g>
    <g class="car" style="animation-delay:-4s"><g transform="translate(0 250) scale(.8)">
      <path d="M100 22L210 6V46L100 30Z" fill="url(#beam)"/>
      <g class="shake"><g transform="translate(26 -30) scale(1.5)" stroke-linecap="round" stroke-linejoin="round">
        <path d="M7 20C2 20 1.5 14 5.5 13M25 20C30 20 30.5 14 26.5 13" fill="none" stroke="#e8559b" stroke-width="3.4"/><path d="M16 4C23.5 4 27.5 9 27.5 16C27.5 20 26 22.5 25 26H7C6 22.5 4.5 20 4.5 16C4.5 9 8.5 4 16 4Z" fill="#ff7ab8"/><circle cx="21.5" cy="8.6" r="1.7" fill="#ffb0d6"/><circle cx="24" cy="12" r="1.1" fill="#ffb0d6"/><circle cx="11.8" cy="17" r="3.7" fill="#fff"/><circle cx="20.2" cy="17" r="3.7" fill="#fff"/><circle cx="12.6" cy="17.2" r="2.3" fill="#2a1430"/><circle cx="21" cy="17.2" r="2.3" fill="#2a1430"/><path d="M14.2 21.8Q16 23.5 17.8 21.8" fill="none" stroke="#2a1430" stroke-width="1.5"/>
      </g></g>
      <path d="M4 38V20A8 8 0 0 1 12 12H24L30 6H34V12H78A20 20 0 0 1 98 28V38Z" fill="{{$car}}"/><rect y="28" width="102" height="13" rx="6.5" fill="#ff9d2e"/><circle cx="97" cy="24" r="4.5" fill="#fff"/>
      <g fill="#17132b" stroke="#fff" stroke-width="4"><circle cx="24" cy="41" r="9"/><circle cx="78" cy="41" r="9"/></g>
    </g></g>
  </g>
</svg>`,
  full: `<svg viewBox="0 0 830 350">
  <!-- Settings:
    {{$sky "Sky" = #1d1160}}
    {{$car "Car" = #ffc61f}}
    {{$number "Big number" = @contributions}}
    {{$caption "Caption" = contributions}}
    {{$line "Second line" = in the last year}}
    {{$banner "Plane banner" = one building per month}}
  -->
  <style>
    text { font-family: Poppins, sans-serif; font-weight: 700; fill: #fff }
    .twinkle { animation: twinkle 2.4s ease-in-out infinite alternate }
    .cloud { animation: drift 60s linear infinite }
    .plane { animation: fly 26s linear infinite }
    .banner { animation: wave 1.2s ease-in-out infinite alternate }
    .propeller { animation: propeller .12s linear infinite alternate }
    .shooting { animation: shooting 9s ease-in infinite }
    .car { animation: drive 16s linear infinite }
    .bus { animation: bus 21s linear infinite }
    .shake { animation: shake .45s ease-in-out infinite alternate }
    .moon { animation: moon 5s ease-in-out infinite alternate }
    @keyframes twinkle { to { opacity: .15 } }
    @keyframes drift { from { transform: translateX(-330px) } to { transform: translateX(830px) } }
    @keyframes fly { from { transform: translateX(620px) } to { transform: translateX(-760px) } }
    @keyframes wave { from { transform: skewY(-1.6deg) } to { transform: skewY(1.6deg) } }
    @keyframes propeller { to { transform: scaleY(.15) } }
    @keyframes shooting { 0%, 86% { transform: translate(0, 0); opacity: 0 } 88% { opacity: 1 } 100% { transform: translate(-230px, 96px); opacity: 0 } }
    @keyframes drive { from { transform: translateX(-140px) } to { transform: translateX(860px) } }
    @keyframes bus { from { transform: translateX(860px) } to { transform: translateX(-120px) } }
    @keyframes shake { to { transform: translateY(-2px) } }
    @keyframes moon { to { opacity: .55 } }
  </style>
  <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="{{$sky}}"/><stop offset=".42" stop-color="#5a24b0"/><stop offset=".68" stop-color="#c04aa4"/><stop offset=".84" stop-color="#ff9a7d"/></linearGradient>
    <linearGradient id="shade"><stop stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#12083a" stop-opacity="0"/><stop offset="1" stop-color="#12083a" stop-opacity=".34"/></linearGradient>
    <linearGradient id="beam"><stop stop-color="#fff3a8" stop-opacity=".75"/><stop offset="1" stop-color="#fff3a8" stop-opacity="0"/></linearGradient>
    <clipPath id="card"><rect width="830" height="340" rx="30"/></clipPath>
    <pattern id="windows" x="-18" y="9" width="36" height="42" patternUnits="userSpaceOnUse"><g fill="#ffe98a"><rect x="4.75" y="0" width="8.5" height="12" rx="3"/><rect x="22.75" y="21" width="8.5" height="12" rx="3"/></g><g fill="#fff" opacity=".34"><rect x="22.75" y="0" width="8.5" height="12" rx="3"/><rect x="4.75" y="21" width="8.5" height="12" rx="3"/></g></pattern>
    <path id="roof0" d="M-16 1A16 15 0 0 1 16 1Z"/>
    <g id="roof1"><rect x="-12" y="-7" width="24" height="9" rx="4"/><rect x="-2" y="-24" width="4" height="20" rx="2"/><circle cy="-25" r="3.5" fill="#ff5d6c"/></g>
    <path id="roof2" d="M-20 2L-14-10H14L20 2Z"/>
    <path id="puff" d="M20 34A15 15 0 0 1 22 4A22 22 0 0 1 62-4A18 18 0 0 1 92 8A13 13 0 0 1 92 34Z" fill="#fff"/>
    <path id="spark" d="M0-7Q1-1 7 0Q1 1 0 7Q-1 1-7 0Q-1-1 0-7Z" fill="#fff"/>
  </defs>
  <g clip-path="url(#card)">
    <rect width="830" height="340" fill="url(#sky)"/>
    {{#repeat 30}}
    <circle class="twinkle" cx="{{i * 173 % 816 + 7}}" cy="{{i * 47 % 78 + 112}}" r="{{i % 3 * 0.6 + 1}}" fill="#fff" style="animation-delay:-{{i * 0.7}}s"/>
    {{/repeat}}
    <g transform="translate(566 40) scale(1.3)"><use class="twinkle" href="#spark" style="animation-delay:-0s"/></g><g transform="translate(640 96) scale(1)"><use class="twinkle" href="#spark" style="animation-delay:-0.8s"/></g><g transform="translate(690 30) scale(0.8)"><use class="twinkle" href="#spark" style="animation-delay:-1.6s"/></g><g transform="translate(480 92) scale(0.8)"><use class="twinkle" href="#spark" style="animation-delay:-2.4000000000000004s"/></g>
    <path class="shooting" d="M700 24l46 -19" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0"/>
    <g transform="translate(758 62)"><circle class="moon" r="62" fill="#ffeeb0" opacity=".28"/><circle r="40" fill="#ffeeb0"/><g fill="#f3cf7e"><circle cx="-11" cy="-9" r="8"/><circle cx="12" cy="6" r="6"/><circle cx="-6" cy="17" r="4.5"/></g></g>
    <use class="cloud" href="#puff" y="112" opacity=".3" style="animation-delay:-14s"/><use class="cloud" href="#puff" y="138" opacity=".22" style="animation-delay:-44s"/>

    <text x="30" y="66" font-size="{{fit(52, 650, $number, $caption)}}">{{$number}} {{$caption}}</text>
    <text x="32" y="100" font-size="{{fit(27, 640, $line)}}" style="fill:#e6d2ff">{{$line}}</text>

    <g fill="#6a2a9c">{{#repeat 26}}<rect x="{{i * 33 - 8}}" y="{{156 + i * 43 % 58}}" width="29" height="150" rx="6"/>{{/repeat}}</g>
    <g fill="#43197a">{{#repeat 19}}<rect x="{{i * 45 - 14}}" y="{{190 + i * 29 % 40}}" width="39" height="120" rx="7"/>{{/repeat}}</g>

    <g class="plane" style="animation-delay:-10s"><g transform="translate(330 136)"><g class="shake">
      <path d="M46 0H66" stroke="#fff" stroke-width="2.5"/>
      <g transform="translate(64 0)"><g class="banner"><rect y="-13" width="238" height="26" rx="8" fill="#ffd23f"/><path d="M238-13l12 13l-12 13Z" fill="#ffd23f"/><text x="119" y="5.6" font-size="{{fit(16, 224, $banner)}}" text-anchor="middle" style="fill:#3a1470">{{$banner}}</text></g></g>
      <path d="M44-3L52-17H40L30-6Z" fill="#ff6f9c"/><path d="M-2 0A22 12 0 0 1 20-12Q44-10 50 0Q44 9 20 10A22 11 0 0 1 -2 0Z" fill="#fff"/><path d="M12-9A14 9 0 0 1 24-12V-3H6Z" fill="#7fdcf2"/><path d="M16 2H36L30 15H22Z" fill="#ff6f9c"/>
      <g transform="translate(-4 0)"><ellipse class="propeller" rx="2.5" ry="14" fill="#ffd23f"/></g>
    </g></g></g>

    {{#months 12}}
    <g transform="translate({{i * 66 + 52}} {{240 - sqrt(percent) * 12.2}})">
      <g fill="hsl({{i * 47 % 200 + 168}} 82% 62%)"><use href="#roof{{i % 3}}"/><rect x="-27" width="54" height="190" rx="9"/></g>
      <rect x="-18" y="9" width="36" height="180" fill="url(#windows)" transform="translate(0 0)"/>
      <rect x="-27" width="54" height="190" rx="9" fill="url(#shade)"/>
      <g transform="translate(0 -30)" opacity="{{max(0, percent - 99)}}"><g class="twinkle"><use href="#spark" transform="scale(2.3)"/></g></g>
    </g>
    {{/months}}

    <rect y="250" width="830" height="340" fill="#38196b"/>
    {{#repeat 13}}<g transform="translate({{i * 66 + 19}} 252)"><circle cx="-5" cy="-4" r="9" fill="#1f9d7c"/><circle cx="7" cy="-3" r="8" fill="#33c795"/></g>{{/repeat}}
    <rect y="252" width="830" height="5" fill="#ffb36b"/>
    {{#months 12}}
    <text x="{{i * 66 + 52}}" y="283" font-size="22" text-anchor="middle">{{letter}}</text>
    {{/months}}
    <rect y="293" width="830" height="60" fill="#190c3d"/>
    {{#repeat 12}}<rect x="{{i * 74 + 6}}" y="317" width="38" height="4" rx="2" fill="#ffc61f" opacity=".75"/>{{/repeat}}

    <g class="bus" style="animation-delay:-5s"><g transform="translate(0 282)"><g class="shake"><rect width="78" height="30" rx="9" fill="#2fc7c9"/><rect y="17" width="78" height="13" rx="6" fill="#1a9aa6"/><g fill="#e8fdff"><rect x="7" y="6" width="15" height="10" rx="3"/><rect x="26" y="6" width="15" height="10" rx="3"/><rect x="45" y="6" width="15" height="10" rx="3"/></g><circle cx="3" cy="22" r="3.5" fill="#fff3a8"/></g><g fill="#17132b" stroke="#fff" stroke-width="3"><circle cx="18" cy="31" r="7"/><circle cx="60" cy="31" r="7"/></g></g></g>
    <g class="car" style="animation-delay:-6s"><g transform="translate(0 283)">
      <path d="M100 22L210 6V46L100 30Z" fill="url(#beam)"/>
      <g class="shake"><g transform="translate(26 -30) scale(1.5)" stroke-linecap="round" stroke-linejoin="round">
        <path d="M7 20C2 20 1.5 14 5.5 13M25 20C30 20 30.5 14 26.5 13" fill="none" stroke="#e8559b" stroke-width="3.4"/><path d="M16 4C23.5 4 27.5 9 27.5 16C27.5 20 26 22.5 25 26H7C6 22.5 4.5 20 4.5 16C4.5 9 8.5 4 16 4Z" fill="#ff7ab8"/><circle cx="21.5" cy="8.6" r="1.7" fill="#ffb0d6"/><circle cx="24" cy="12" r="1.1" fill="#ffb0d6"/><circle cx="11.8" cy="17" r="3.7" fill="#fff"/><circle cx="20.2" cy="17" r="3.7" fill="#fff"/><circle cx="12.6" cy="17.2" r="2.3" fill="#2a1430"/><circle cx="21" cy="17.2" r="2.3" fill="#2a1430"/><path d="M14.2 21.8Q16 23.5 17.8 21.8" fill="none" stroke="#2a1430" stroke-width="1.5"/>
      </g></g>
      <path d="M4 38V20A8 8 0 0 1 12 12H24L30 6H34V12H78A20 20 0 0 1 98 28V38Z" fill="{{$car}}"/><rect y="28" width="102" height="13" rx="6.5" fill="#ff9d2e"/><circle cx="97" cy="24" r="4.5" fill="#fff"/>
      <g fill="#17132b" stroke="#fff" stroke-width="4"><circle cx="24" cy="41" r="9"/><circle cx="78" cy="41" r="9"/></g>
    </g></g>
  </g>
</svg>`,
}
