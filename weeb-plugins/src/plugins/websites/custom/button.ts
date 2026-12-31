import type { CustomDesign } from "../../shared/custom/source"

/** A pill in the site's color, with its icon and name. */
export const button: CustomDesign = {
  id: "button",
  name: "Button",
  half: `<svg viewBox="0 0 {{round(min(width(title, 14), 300) + 58)}} 46">
  <!-- Settings:
    {{$color "Color" = @color}}
    {{$icon "Icon" = @icon}}
  -->
  <style>
    .hop { animation: hop 6s ease-in-out infinite }
    @keyframes hop { 0%, 10%, 100% { transform: translateY(0px) } 5% { transform: translateY(-2px) } }
  </style>
  <defs>
    <clipPath id="pill"><rect width="{{round(min(width(title, 14), 300) + 58)}}" height="40" rx="20"/></clipPath>
    <linearGradient id="light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
  </defs>
  <g clip-path="url(#pill)">
    <rect width="{{round(min(width(title, 14), 300) + 58)}}" height="40" fill="{{$color}}"/>
    <rect width="{{round(min(width(title, 14), 300) + 58)}}" height="40" fill="url(#light)"/>
    <circle cx="{{round(min(width(title, 14), 300) + 52)}}" cy="2" r="28" fill="#fff" opacity=".1"/>
    <path d="M-4 34 C {{round(min(width(title, 14), 300) / 4)}} 26 {{round(min(width(title, 14), 300) / 2)}} 26 {{round(min(width(title, 14), 300) / 2 + 31)}} 33 S {{round(min(width(title, 14), 300) + 40)}} 38 {{round(min(width(title, 14), 300) + 68)}} 28 V44 H-4 Z" fill="#000" opacity=".09"/>
    <rect x="1" y="1" width="{{round(min(width(title, 14), 300) + 56)}}" height="38" rx="19" fill="none" stroke="#fff" stroke-width="2" opacity=".2"/>
  </g>
  <g class="hop">
    <circle cx="21" cy="20" r="12" fill="#fff"/>
    <text x="21" y="24.700" text-anchor="middle" font-size="13" font-weight="700" fill="#1d2433" style="font-family:Poppins,sans-serif">{{letter}}</text>
    <image href="{{$icon}}" x="13" y="12" width="16" height="16" preserveAspectRatio="xMidYMid meet"/>
  </g>
  <text x="40" y="25" font-size="{{fit(14, 300, title)}}" font-weight="600" fill="{{ink($color)}}" style="font-family:Poppins,sans-serif">{{title}}</text>
</svg>
`,
}
