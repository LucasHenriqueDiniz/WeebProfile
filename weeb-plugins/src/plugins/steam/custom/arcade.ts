import type { CustomDesign } from "../../shared/custom/source"

/** The five most played games as the high scores of an arcade cabinet. */
export const arcade: CustomDesign = {
  id: "arcade",
  name: "Arcade",
  half: `<svg viewBox="0 0 415 320">
  <!-- Settings:
    {{$cabinet "Cabinet" = #ff3d81}}
    {{$accent "Marquee" = #ffd23f}}
    {{$screen "Screen" = #23185c}}
    {{$title "Marquee text" = HIGH SCORES}}
    {{$extra "Third number" = @hours_recent}}
    {{$extralabel "Third caption" = recent hrs}}
  -->
<style>
text { font-family: Poppins, sans-serif; }
.blink { animation: blink 1.6s ease-in-out infinite; }
.late { animation-delay: -0.8s; }
.wig { animation: wig 3s ease-in-out infinite; transform-origin: 0px 0px; }
.press { animation: press 1.8s ease-in-out infinite; }
.glow { animation: glow 3s ease-in-out infinite; }
@keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@keyframes wig { 0%, 100% { transform: rotate(-12deg); } 50% { transform: rotate(12deg); } }
@keyframes press { 0%, 70%, 100% { transform: translateY(0px); } 80% { transform: translateY(3px); } }
@keyframes glow { 0%, 100% { opacity: 0.1; } 50% { opacity: 0.22; } }
</style>
<defs>
<clipPath id="cov" clipPathUnits="objectBoundingBox"><rect width="1" height="1" rx="0.12" ry="0.24"/></clipPath>
<clipPath id="ava"><circle cx="54" cy="37" r="18"/></clipPath>
</defs>

<rect width="415" height="320" rx="24" fill="#2a1a5e"/>
<circle cx="8" cy="120" r="30" fill="#4b2fa0"/>
<circle cx="408" cy="200" r="36" fill="#4b2fa0"/>

<rect x="14" y="8" width="387" height="304" rx="30" fill="{{$cabinet}}"/>

<rect x="24" y="12" width="367" height="52" rx="20" fill="{{$accent}}"/>
<circle cx="54" cy="37" r="21" fill="#ffffff"/>
<image href="{{avatar}}" x="36" y="19" width="36" height="36" preserveAspectRatio="xMidYMid slice" clip-path="url(#ava)"/>
<text x="207" y="38" text-anchor="middle" font-size="{{fit(21, 244, $title)}}" font-weight="700" fill="#241150">{{$title}}</text>
<text x="207" y="56" text-anchor="middle" font-size="{{fit(13, 244, name)}}" font-weight="600" fill="#241150">{{name}}</text>
<g fill="#ffffff">
<circle class="blink" cx="342" cy="30" r="7"/>
<circle class="blink late" cx="366" cy="30" r="7"/>
<circle class="blink late" cx="342" cy="50" r="7"/>
<circle class="blink" cx="366" cy="50" r="7"/>
</g>

<rect x="24" y="69" width="367" height="176" rx="22" fill="#140b33"/>
<rect x="32" y="76" width="351" height="162" rx="16" fill="{{$screen}}"/>
<rect class="glow" x="40" y="80" width="335" height="14" rx="7" fill="#ffffff" opacity="0.1"/>

{{#repeat 5}}
<g transform="translate(0 {{i * 31 + 80}})">
<rect x="38" y="0" width="339" height="29" rx="10" fill="#ffffff" fill-opacity="{{0.14 - i * 0.02}}"/>
<circle cx="53" cy="14.5" r="10" fill="{{$accent}}"/>
<text x="53" y="19" text-anchor="middle" font-size="13" font-weight="700" fill="#241150">{{n}}</text>
</g>
{{/repeat}}

{{#top 5}}
<g transform="translate(0 {{i * 31 + 80}})">
<image href="{{cover}}" x="69" y="2" width="54" height="25" preserveAspectRatio="xMidYMid slice" clip-path="url(#cov)"/>
<text x="131" y="19" font-size="13" font-weight="600" fill="#ffffff">{{name|19}}</text>
<text x="368" y="19" text-anchor="end" font-size="13" font-weight="700" fill="#6ff7e8">{{hours}} h</text>
</g>
{{/top}}

<rect x="20" y="251" width="375" height="55" rx="20" fill="#241150"/>

<ellipse cx="49" cy="292" rx="18" ry="8" fill="#6b52c8"/>
<g transform="translate(49 290)">
<g class="wig">
<rect x="-4" y="-22" width="8" height="24" rx="4" fill="#d9d4f5"/>
<circle cx="0" cy="-23" r="11" fill="#ff5252"/>
<circle cx="-4" cy="-27" r="3" fill="#ffffff"/>
</g>
</g>

<g text-anchor="middle">
<rect x="79" y="256" width="82" height="45" rx="14" fill="#6ff7e8"/>
<text x="120" y="276" font-size="{{fit(17, 72, games_total)}}" font-weight="700" fill="#241150">{{games_total}}</text>
<text x="120" y="293" font-size="13" font-weight="500" fill="#241150">{{games_total|game|games}}</text>
<rect x="166" y="256" width="82" height="45" rx="14" fill="{{$accent}}"/>
<text x="207" y="276" font-size="{{fit(17, 72, hours_total)}}" font-weight="700" fill="#241150">{{hours_total}}</text>
<text x="207" y="293" font-size="13" font-weight="500" fill="#241150">{{hours_total|hour|hours}}</text>
<rect x="253" y="256" width="82" height="45" rx="14" fill="#c9b6ff"/>
<text x="294" y="276" font-size="{{fit(17, 72, $extra)}}" font-weight="700" fill="#241150">{{$extra}}</text>
<text x="294" y="293" font-size="{{fit(13, 74, $extralabel)}}" font-weight="500" fill="#241150">{{$extralabel}}</text>
</g>

<g transform="translate(365 268)">
<ellipse cx="0" cy="4" rx="13" ry="9" fill="#0f7f9c"/>
<g class="press"><ellipse cx="0" cy="0" rx="13" ry="9" fill="#35d6f5"/></g>
</g>
<g transform="translate(359 290)">
<ellipse cx="0" cy="4" rx="13" ry="9" fill="#2c8a3e"/>
<g class="press late"><ellipse cx="0" cy="0" rx="13" ry="9" fill="#6ee66a"/></g>
</g>
</svg>`,
}
