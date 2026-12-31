import type { CustomDesign } from "../../shared/custom/source"

/** A white pill with the site's color around it and an arrow that nudges. */
export const arrow: CustomDesign = {
  id: "arrow",
  name: "Arrow",
  half: `<svg viewBox="0 0 {{round(min(width(title, 14), 300) + 92)}} 46">
  <!-- Settings:
    {{$color "Color" = @color}}
    {{$icon "Icon" = @icon}}
  -->
  <style>
    .go { animation: go 6s ease-in-out infinite }
    @keyframes go { 0%, 16%, 100% { transform: translateX(0px) } 8% { transform: translateX(2.5px) } }
  </style>
  <rect x="1.500" y="1.500" width="{{round(min(width(title, 14), 300) + 89)}}" height="37" rx="18.500" fill="#fff" stroke="{{$color}}" stroke-width="3"/>
  <text x="23" y="25.500" text-anchor="middle" font-size="15" font-weight="700" fill="#1d2433" style="font-family:Poppins,sans-serif">{{letter}}</text>
  <image href="{{$icon}}" x="15" y="12" width="16" height="16" preserveAspectRatio="xMidYMid meet"/>
  <text x="41" y="25" font-size="{{fit(14, 300, title)}}" font-weight="600" fill="#1d2433" style="font-family:Poppins,sans-serif">{{title}}</text>
  <g transform="translate({{round(min(width(title, 14), 300) + 71)}} 20)">
    <circle r="13.500" fill="{{$color}}"/>
    <g class="go"><path d="M-5.500 0 H5 M1 -4.500 L5.500 0 L1 4.500" fill="none" stroke="{{ink($color)}}" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/></g>
  </g>
</svg>
`,
}
