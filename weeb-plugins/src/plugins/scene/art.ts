/**
 * Drawings of the beach, from the author's own site (lucashdo.com). Static markup: nothing here
 * comes from a user, which is what makes it safe to insert as it is (components/Art.tsx).
 */

export interface Drawing {
  viewBox: [x: number, y: number, width: number, height: number]
  markup: string
}

export const ART = {
  crab: {
    viewBox: [-26, -12, 292, 226],
    markup:
      '<g><g class="sc-leg" style="transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:60px 134px"><path d="M60 134L24 131" style="fill:none;stroke:#ed5433;stroke-width:14px;stroke-linecap:round;stroke-linejoin:round"/><path d="M17.6 128.1Q8.4 145 5.6 164.9A2.6 2.6 0 0 0 10.4 167.1Q16.3 148.6 30.4 133.9A7 7 0 0 0 17.6 128.1Z" style="fill:#ed5433;transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:24px 131px"/></g><g class="sc-leg" style="transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:66px 150px"><path d="M66 150L33 155" style="fill:none;stroke:#ed5433;stroke-width:14px;stroke-linecap:round;stroke-linejoin:round"/><path d="M26.3 153.1Q20 170.2 20.5 189.3A2.6 2.6 0 0 0 25.5 190.7Q28.3 172.6 39.7 156.9A7 7 0 0 0 26.3 153.1Z" style="fill:#ed5433;transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:33px 155px"/></g><g class="sc-leg" style="transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:82px 163px"><path d="M82 163L60 177" style="fill:none;stroke:#ed5433;stroke-width:14px;stroke-linecap:round;stroke-linejoin:round"/><path d="M53 176.3Q52.2 190.8 54.4 205.7A2.6 2.6 0 0 0 59.6 206.3Q60.8 191.7 67 177.7A7 7 0 0 0 53 176.3Z" style="fill:#ed5433;transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:60px 177px"/></g></g><g transform="translate(240 0) scale(-1 1)"><g class="sc-leg" style="transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:60px 134px"><path d="M60 134L24 131" style="fill:none;stroke:#ed5433;stroke-width:14px;stroke-linecap:round;stroke-linejoin:round"/><path d="M17.6 128.1Q8.4 145 5.6 164.9A2.6 2.6 0 0 0 10.4 167.1Q16.3 148.6 30.4 133.9A7 7 0 0 0 17.6 128.1Z" style="fill:#ed5433;transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:24px 131px"/></g><g class="sc-leg" style="transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:66px 150px"><path d="M66 150L33 155" style="fill:none;stroke:#ed5433;stroke-width:14px;stroke-linecap:round;stroke-linejoin:round"/><path d="M26.3 153.1Q20 170.2 20.5 189.3A2.6 2.6 0 0 0 25.5 190.7Q28.3 172.6 39.7 156.9A7 7 0 0 0 26.3 153.1Z" style="fill:#ed5433;transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:33px 155px"/></g><g class="sc-leg" style="transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:82px 163px"><path d="M82 163L60 177" style="fill:none;stroke:#ed5433;stroke-width:14px;stroke-linecap:round;stroke-linejoin:round"/><path d="M53 176.3Q52.2 190.8 54.4 205.7A2.6 2.6 0 0 0 59.6 206.3Q60.8 191.7 67 177.7A7 7 0 0 0 53 176.3Z" style="fill:#ed5433;transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:60px 177px"/></g></g><g style="transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:120px 170px"><g style="transform:matrix(1, 0, 0, 0.982341, 0, 1.47161);transform-origin:120px 172px"><g><g class="sc-arm"><path d="M68 118C48 124 24 122 22 108C21 101 23 97 24 92" style="fill:none;stroke:#ed5433;stroke-width:15px;stroke-linecap:round;stroke-linejoin:round"/><g transform="translate(24 90) rotate(-3) scale(.96)"><g><path d="M-2 -28C10 -36 22 -47 28 -61C30 -67 37 -66 38 -60C43 -38 36 -13 15 -4C2 0 -8 -18 -2 -28Z" style="fill:#e2492a;transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:6px -20px"/><path d="M-3 6C-28 1 -45 -22 -42 -48C-39 -74 -17 -92 7 -95C15 -96 18 -89 12.5 -83.5C3 -74 -3 -62 -4 -49.5C-4 -43 1 -39 7 -37C18 -33 23 -25 21 -14.5C19 -2 8 8 -3 6Z" style="fill:#ff6542"/><path d="M-31.5 -46C-29 -61 -20 -72 -8 -79" style="fill:none;stroke:#ff9478;stroke-width:5.5px;stroke-linecap:round;stroke-linejoin:round"/></g></g></g></g><g transform="translate(240 0) scale(-1 1)"><g class="sc-arm" style="transform:matrix(0.966373, -0.257146, 0.257146, 0.966373, 0, 0);transform-origin:68px 118px"><path d="M68 118C48 124 24 122 22 108C21 101 23 97 24 92" style="fill:none;stroke:#ed5433;stroke-width:15px;stroke-linecap:round;stroke-linejoin:round"/><g transform="translate(24 90) rotate(-3) scale(.96)"><g><path d="M-2 -28C10 -36 22 -47 28 -61C30 -67 37 -66 38 -60C43 -38 36 -13 15 -4C2 0 -8 -18 -2 -28Z" style="fill:#e2492a;transform:matrix(0.997551, -0.0699423, 0.0699423, 0.997551, 0, 0);transform-origin:6px -20px"/><path d="M-3 6C-28 1 -45 -22 -42 -48C-39 -74 -17 -92 7 -95C15 -96 18 -89 12.5 -83.5C3 -74 -3 -62 -4 -49.5C-4 -43 1 -39 7 -37C18 -33 23 -25 21 -14.5C19 -2 8 8 -3 6Z" style="fill:#ff6542"/><path d="M-31.5 -46C-29 -61 -20 -72 -8 -79" style="fill:none;stroke:#ff9478;stroke-width:5.5px;stroke-linecap:round;stroke-linejoin:round"/></g></g></g></g><path d="M120 72C166 72 199 91 199 124C199 156 165 173 120 173C75 173 41 156 41 124C41 91 74 72 120 72Z" style="fill:#e2492a"/><path d="M120 72C166 72 199 90 199 120C199 147 165 161 120 161C75 161 41 147 41 120C41 90 74 72 120 72Z" style="fill:#ff6542"/><path d="M61 103C69 91 84 84 101 81.5M114 80.5h.01" style="fill:none;stroke:#ff9478;stroke-width:6.5px;stroke-linecap:round;stroke-linejoin:round"/><path d="M150 86h.01M163 93h.01M160.5 83h.01" style="fill:none;stroke:#e2492a;stroke-width:6px;stroke-linecap:round;stroke-linejoin:round;opacity:0.55"/><g style="transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:0px 0px"><g style="opacity:0.45"><ellipse cx="66" cy="139" rx="9.5" ry="6" style="fill:#ff3b5c"/><ellipse cx="174" cy="139" rx="9.5" ry="6" style="fill:#ff3b5c"/></g><g style="transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:87px 119px"><circle cx="87" cy="118" r="17" style="fill:#ffffff"/><g style="transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:0px 0px"><circle cx="87" cy="119" r="11.4" style="fill:#2a1430"/><circle cx="91" cy="114" r="4.1" style="fill:#ffffff"/><circle cx="83" cy="124" r="2" style="fill:#ffffff"/></g></g><g style="transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:153px 119px"><circle cx="153" cy="118" r="17" style="fill:#ffffff"/><g style="transform:matrix(1, 0, 0, 1, 0, 0);transform-origin:0px 0px"><circle cx="153" cy="119" r="11.4" style="fill:#2a1430"/><circle cx="157" cy="114" r="4.1" style="fill:#ffffff"/><circle cx="149" cy="124" r="2" style="fill:#ffffff"/></g></g><g><path d="M106 129.5Q120 133 134 129.5Q133 149 120 149Q107 149 106 129.5Z" style="fill:#2a1430"/><path d="M111.5 144Q120 136 128.5 144Q125 149 120 149Q115 149 111.5 144Z" style="fill:#ff3b5c"/></g></g></g></g>',
  },
  palm: {
    viewBox: [0, 0, 300, 420],
    markup:
      '<path d="M150 118c-6 96-2 196-30 302h44c14-104 6-206 8-300z" style="fill:#b0713d"/><path transform="translate(160 116) rotate(-164) scale(1)" d="M0 0C38-44 96-44 148 4 98-10 44-8 0 14Z" style="fill:#2f8f5b"/><path transform="translate(160 116) rotate(-128) scale(0.86)" d="M0 0C38-44 96-44 148 4 98-10 44-8 0 14Z" style="fill:#2f8f5b"/><path transform="translate(160 116) rotate(-88) scale(0.8)" d="M0 0C38-44 96-44 148 4 98-10 44-8 0 14Z" style="fill:#2f8f5b"/><path transform="translate(160 116) rotate(-46) scale(0.92)" d="M0 0C38-44 96-44 148 4 98-10 44-8 0 14Z" style="fill:#2f8f5b"/><path transform="translate(160 116) rotate(-8) scale(1.04)" d="M0 0C38-44 96-44 148 4 98-10 44-8 0 14Z" style="fill:#2f8f5b"/><path transform="translate(160 116) rotate(28) scale(0.84)" d="M0 0C38-44 96-44 148 4 98-10 44-8 0 14Z" style="fill:#2f8f5b"/><path transform="translate(160 116) rotate(168) scale(0.84)" d="M0 0C38-44 96-44 148 4 98-10 44-8 0 14Z" style="fill:#2f8f5b"/><circle cx="146" cy="128" r="15" style="fill:#a3643a"/><circle cx="176" cy="132" r="15" style="fill:#a3643a"/>',
  },
  parasol: {
    viewBox: [0, 0, 200, 270],
    markup:
      '<path d="M97 40h6v230h-6z" style="fill:#b0713d"/><path d="M100 14C37.0 24 10 62 10 104q18-15 36 0C46 62 62.2 24 100 14Z" style="fill:#ff6542"/><path d="M100 14C62.2 24 46 62 46 104q18-15 36 0C82 62 87.4 24 100 14Z" style="fill:#fffaf0"/><path d="M100 14C87.4 24 82 62 82 104q18-15 36 0C118 62 112.6 24 100 14Z" style="fill:#ff6542"/><path d="M100 14C112.6 24 118 62 118 104q18-15 36 0C154 62 137.8 24 100 14Z" style="fill:#fffaf0"/><path d="M100 14C137.8 24 154 62 154 104q18-15 36 0C190 62 163.0 24 100 14Z" style="fill:#ff6542"/><circle cx="100" cy="13" r="6" style="fill:#ff6542"/>',
  },
  castle: {
    viewBox: [0, 0, 200, 200],
    markup:
      '<path d="M97 4h6v64h-6z" style="fill:#b0713d"/><path d="M103 6l44 15-44 15z" style="fill:#ff6542"/><path d="M58 200V64h16v14h16V64h20v14h16V64h16v136zM0 200v-92h14v13h15v-13h16v13h15v-13h14v92zM126 200v-92h14v13h15v-13h16v13h15v-13h14v92z" style="fill:#e6b870"/><path d="M82 200v-34a18 18 0 0 1 36 0v34z" style="fill:#ff6542"/>',
  },
  ball: {
    viewBox: [0, 0, 100, 100],
    markup:
      '<circle cx="50" cy="50" r="50" style="fill:#fffaf0"/><path transform="rotate(0 50 50)" d="M50 50C42 30 42 14 50 0A50 50 0 0 1 93.3 25C76 28 62 36 50 50Z" style="fill:#1f9fb4"/><path transform="rotate(120 50 50)" d="M50 50C42 30 42 14 50 0A50 50 0 0 1 93.3 25C76 28 62 36 50 50Z" style="fill:#1f9fb4"/><path transform="rotate(240 50 50)" d="M50 50C42 30 42 14 50 0A50 50 0 0 1 93.3 25C76 28 62 36 50 50Z" style="fill:#1f9fb4"/><circle cx="50" cy="50" r="8" style="fill:#fffaf0"/>',
  },
  bucket: {
    viewBox: [0, 0, 160, 170],
    markup:
      '<path d="M30 56C30 2 130 2 130 56" style="fill:none;stroke:#fffaf0;stroke-width:8px;stroke-linecap:round"/><path d="M18 54h124l-16 104c-1 7-6 12-13 12H47c-7 0-12-5-13-12z" style="fill:#1f9fb4"/><path d="M24 92h112l-5 30H29z" style="fill:#fffaf0"/><rect x="10" y="46" width="140" height="18" rx="9" style="fill:#1f9fb4"/>',
  },
  board: {
    viewBox: [0, 0, 90, 300],
    markup:
      '<path d="M45 0c30 40 44 96 44 158 0 54-10 104-22 142H23C11 262 1 212 1 158 1 96 15 40 45 0z" style="fill:#1f9fb4"/><path d="M41 12h8v288h-8zM4 190h82l-3 24H7z" style="fill:#ffd45e"/>',
  },
  star: {
    viewBox: [0, 0, 120, 116],
    markup:
      '<path d="M60 8q7 0 9 8l7 22q1 3 4 3l23 1q9 1 11 7t-5 12L91 76q-3 2-2 5l7 22q2 8-3 12t-13-1L62 101q-2-2-5 0l-18 13q-8 5-13 1t-3-12l7-22q1-3-2-5L10 61q-7-6-5-12t11-7l23-1q3 0 4-3l7-22q2-8 10-8z" style="fill:#ff6542"/><path d="M60 32v.01M60 46v.01M38 54h.01M82 54h.01M46 84h.01M74 84h.01M60 66h.01" style="fill:#000000;stroke:#ffd9c2;stroke-width:7px;stroke-linecap:round"/>',
  },
  boat: {
    viewBox: [0, 0, 60, 56],
    markup:
      '<path d="M29 2v38h3V2z" style="fill:#8a5a34;transform:matrix(0.99863, -0.052336, 0.052336, 0.99863, 0, 0);transform-origin:30px 50px"/><path d="M34 6c10 9 15 20 16 31H34z" style="fill:#fffaf0;transform:matrix(0.99863, -0.052336, 0.052336, 0.99863, 0, 0);transform-origin:30px 50px"/><path d="M27 11C19 19 14 28 12 37h15z" style="fill:#ff6542;transform:matrix(0.99863, -0.052336, 0.052336, 0.99863, 0, 0);transform-origin:30px 50px"/><path d="M5 42h50c-2 8-7 12-13 12H18c-6 0-11-4-13-12z" style="fill:#8a5a34;transform:matrix(0.99863, -0.052336, 0.052336, 0.99863, 0, 0);transform-origin:30px 50px"/>',
  },
  ring: {
    viewBox: [0, 0, 140, 140],
    markup:
      '<circle cx="70" cy="70" r="50" style="fill:none;stroke:#fffaf0;stroke-width:38px"/><circle cx="70" cy="70" r="50" stroke-dasharray="39.27 39.27" transform="rotate(-22 70 70)" style="fill:none;stroke:#ff6542;stroke-width:38px"/>',
  },
} satisfies Record<string, Drawing>
