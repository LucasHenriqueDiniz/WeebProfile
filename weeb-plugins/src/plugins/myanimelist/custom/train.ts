import type { CustomDesign } from "../../shared/custom/source"

/** The favorite anime in the windows of a train. */
export const train: CustomDesign = {
  id: "train",
  name: "Night train",
  half: `<svg viewBox="0 0 415 260" font-family="Poppins, sans-serif">
  <!-- Settings:
    {{$sky "Sky" = #2b2367}}
    {{$glow "Window light" = #ffd166}}
    {{$train "Train" = #ff5d73}}
    {{$title "Title" = Night Train}}
    {{$count "Big number" = @anime_completed}}
    {{$label "Caption" = anime completed}}
  -->
<style>
.star{animation:tw 3s ease-in-out infinite}
.b{animation-delay:-1s}
.c{animation-delay:-2s}
.train{animation:bob .9s ease-in-out infinite}
.wheel{animation:spin 1.6s linear infinite;transform-box:fill-box;transform-origin:center}
.ties{animation:run .5s linear infinite}
.beam{animation:tw 2.4s ease-in-out infinite}
@keyframes tw{50%{opacity:.35}}
@keyframes bob{50%{transform:translateY(-2px)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes run{to{transform:translateX(-36px)}}
</style>
<defs>
<clipPath id="card"><rect width="415" height="260" rx="24"/></clipPath>
<clipPath id="win"><rect width="62" height="90" rx="12"/></clipPath>
</defs>
<g clip-path="url(#card)">
<rect width="415" height="260" fill="{{$sky}}"/>
<circle cx="372" cy="40" r="30" fill="#fff3c4" opacity=".18"/>
<circle cx="372" cy="40" r="21" fill="#fff3c4"/>
<circle cx="381" cy="34" r="18" fill="{{$sky}}"/>
<g fill="#ffffff">
<circle class="star" cx="236" cy="22" r="2.5"/>
<circle class="star b" cx="283" cy="56" r="2"/>
<circle class="star c" cx="326" cy="20" r="3"/>
<circle class="star b" cx="398" cy="72" r="2"/>
<circle class="star c" cx="255" cy="68" r="2"/>
</g>
<path d="M0 138 Q70 66 160 120 T330 100 Q380 70 415 96 V260 H0 Z" fill="#6b46b8" opacity=".6"/>
<path d="M0 190 Q100 140 220 188 T415 172 V260 H0 Z" fill="#1d7f86"/>

<text x="22" y="38" font-size="{{fit(22, 310, $title)}}" font-weight="700" fill="#ffffff">{{$title}}</text>
<text x="22" y="62" font-size="{{fit(15, 310, $count, $label)}}" font-weight="600" fill="{{$glow}}">{{$count}} {{$label}}</text>

<rect y="217" width="415" height="43" fill="#171336"/>
<g class="ties" fill="#6d5a8c">
{{#repeat 14}}<g transform="translate({{i * 36}} 0)"><rect x="4" y="220" width="18" height="8" rx="3"/></g>{{/repeat}}
</g>
<rect x="-10" y="216" width="435" height="6" rx="3" fill="#c9c3e6"/>

<g class="train">
<path d="M-30 80 H362 Q404 84 411 150 V192 Q411 206 397 206 H-30 Z" fill="{{$train}}"/>
<rect x="-30" y="80" width="394" height="9" rx="4" fill="#ffffff" opacity=".35"/>
<rect x="-30" y="192" width="441" height="8" fill="#ffffff" opacity=".85"/>
<path d="M378 100 Q397 108 402 136 H378 Z" fill="{{$glow}}"/>
<circle class="beam" cx="403" cy="175" r="12" fill="#fff3c4" opacity=".4"/>
<circle cx="403" cy="175" r="7" fill="#fff3c4"/>
{{#repeat 5}}
<g transform="translate({{i * 71 + 15}} 96)">
<rect x="-4" y="-4" width="70" height="98" rx="15" fill="{{$glow}}"/>
<rect width="62" height="90" rx="12" fill="#3b2f6b"/>
</g>
{{/repeat}}
{{#favorites 5}}
<g transform="translate({{i * 71 + 15}} 96)">
<image href="{{cover}}" width="62" height="90" preserveAspectRatio="xMidYMid slice" clip-path="url(#win)"/>
</g>
{{/favorites}}
</g>

{{#repeat 5}}
<g transform="translate({{i * 86 + 34}} 208)">
<g class="wheel">
<circle r="12" fill="#2a2350" stroke="#c9c3e6" stroke-width="4"/>
<rect x="-9" y="-2.5" width="18" height="5" rx="2.5" fill="#c9c3e6"/>
</g>
</g>
{{/repeat}}

<g font-size="14" font-weight="600" fill="#ffffff">
<text x="22" y="248">{{episodes}} {{episodes|episode|episodes}}</text>
<text x="208" y="248" text-anchor="middle" fill="{{$glow}}">★ {{anime_score}} score</text>
<text x="393" y="248" text-anchor="end">{{manga_completed}} manga</text>
</g>
</g>
</svg>`,
}
