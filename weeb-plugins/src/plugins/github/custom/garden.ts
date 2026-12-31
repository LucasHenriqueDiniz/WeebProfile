import type { CustomDesign } from "../../shared/custom/source"

/** One flower per language, as tall as its share of the code. */
export const garden: CustomDesign = {
  id: "garden",
  name: "Garden",
  half: `<svg viewBox="0 0 415 320" font-family="Poppins, sans-serif">
  <!-- Settings:
    {{$sky "Sky" = #c9ecff}}
    {{$grass "Grass" = #27704a}}
    {{$bee "Bee" = #ffc31f}}
    {{$title "Title" = My code garden}}
    {{$stat "Big number" = @contributions}}
    {{$statLabel "Caption" = contributions}}
  -->
<style>
.sway{animation:sway 5s ease-in-out infinite alternate}
.fly{animation:fly 9s ease-in-out infinite}
.wing{animation:flap .25s ease-in-out infinite alternate}
.drift{animation:drift 12s ease-in-out infinite alternate}
@keyframes sway{from{transform:rotate(-2deg)}to{transform:rotate(2deg)}}
@keyframes fly{0%,100%{transform:translate(0px,0px)}25%{transform:translate(80px,22px)}50%{transform:translate(10px,44px)}75%{transform:translate(-105px,12px)}}
@keyframes flap{from{transform:scale(1,1)}to{transform:scale(1,.55)}}
@keyframes drift{from{transform:translate(-8px,0px)}to{transform:translate(10px,0px)}}
</style>

<rect width="415" height="320" rx="24" fill="{{$sky}}"/>

<g class="drift" fill="#ffffff" opacity="0.75">
<circle cx="206" cy="90" r="14"/><circle cx="224" cy="82" r="19"/><circle cx="244" cy="91" r="13"/><rect x="194" y="88" width="64" height="17" rx="8.5"/>
<circle cx="350" cy="118" r="11"/><circle cx="366" cy="112" r="15"/><rect x="338" y="115" width="50" height="14" rx="7"/>
</g>

<text x="22" y="38" font-size="{{fit(21, 236, $title)}}" font-weight="700" fill="#16324f">{{$title}}</text>
<text x="22" y="59" font-size="{{fit(13, 236, name)}}" font-weight="500" fill="#2c4a6b">{{name}}</text>

<rect x="270" y="17" width="127" height="50" rx="18" fill="#ffffff"/>
<text x="333.5" y="40" font-size="{{fit(20, 112, $stat)}}" font-weight="700" text-anchor="middle" fill="#16324f">{{$stat}}</text>
<text x="333.5" y="57" font-size="{{fit(13, 112, $statLabel)}}" font-weight="500" text-anchor="middle" fill="#4a617d">{{$statLabel}}</text>

{{#languages 5}}
<g transform="translate({{(i - (total - 1) / 2) * 78 + 207.5}} 262)">
<g class="sway" style="animation-delay:-{{i * 1.3}}s">
<rect x="-4" y="-{{min(154, 34 + sqrt(percent) * 12)}}" width="8" height="{{min(154, 34 + sqrt(percent) * 12)}}" rx="4" fill="#2f9e57"/>
<ellipse cx="-11" cy="-20" rx="12" ry="6" fill="#45b96b" transform="rotate(30 -11 -20)"/>
<ellipse cx="11" cy="-28" rx="12" ry="6" fill="#45b96b" transform="rotate(-30 11 -28)"/>
<g transform="translate(0 -{{min(154, 34 + sqrt(percent) * 12)}})">
<g fill="#ffffff"><circle cx="0" cy="-15" r="14"/><circle cx="14" cy="-5" r="14"/><circle cx="9" cy="12" r="14"/><circle cx="-9" cy="12" r="14"/><circle cx="-14" cy="-5" r="14"/></g>
<g fill="{{color}}"><circle cx="0" cy="-15" r="11"/><circle cx="14" cy="-5" r="11"/><circle cx="9" cy="12" r="11"/><circle cx="-9" cy="12" r="11"/><circle cx="-14" cy="-5" r="11"/></g>
<circle r="11" fill="#ffd43b"/>
<circle cx="-3" cy="-3" r="3.5" fill="#fff3bf"/>
</g>
</g>
</g>
{{/languages}}

<path d="M0 260 Q104 248 208 258 Q312 266 415 252 V296 Q415 320 391 320 H24 Q0 320 0 296 Z" fill="{{$grass}}"/>

{{#languages 5}}
<g text-anchor="middle" fill="#ffffff" font-size="13">
<text x="{{(i - (total - 1) / 2) * 78 + 207.5}}" y="286" font-weight="600">{{name|10}}</text>
<text x="{{(i - (total - 1) / 2) * 78 + 207.5}}" y="304" font-weight="400">{{round(percent * 10) / 10}}%</text>
</g>
{{/languages}}

<g transform="translate(232 99)">
<g class="fly">
<g transform="translate(-4 -9)"><g class="wing"><ellipse cx="-4" cy="-6" rx="7" ry="11" fill="#ffffff" transform="rotate(-25 -4 -6)"/><ellipse cx="9" cy="-6" rx="7" ry="11" fill="#ffffff" transform="rotate(25 9 -6)"/></g></g>
<path d="M-15 -3 L-25 1 L-15 5 Z" fill="#2b2b38"/>
<ellipse rx="17" ry="12" fill="{{$bee}}"/>
<rect x="-8" y="-10.5" width="6" height="21" rx="3" fill="#2b2b38"/>
<rect x="3" y="-10.5" width="6" height="21" rx="3" fill="#2b2b38"/>
<circle cx="17" cy="-1" r="8" fill="#2b2b38"/>
<circle cx="20" cy="-3" r="2.5" fill="#ffffff"/>
</g>
</g>
</svg>`,
}
