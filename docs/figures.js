/*
 * The five suspects, drawn in two colours like an old poster.
 * The top of every hat is at y = 0, because the hat shows the chance. The coats go on below.
 */
const eyes = (y, gap = 18, size = 10) => `<g class="eyes" style="transform-origin: 100px ${y}px">${[100 - gap, 100 + gap].map(x =>
  `<ellipse cx="${x}" cy="${y}" rx="${size}" ry="${size * 1.15}" class="paper"/><circle class="pupil" cx="${x}" cy="${y}" r="${size * 0.52}"/>`).join("")}</g>`;
const face = (y, wide, high) => `<ellipse class="skin" cx="100" cy="${y}" rx="${wide}" ry="${high}"/>`;
const neck = (y, wide) => `<path class="skin" d="M${100 - wide} ${y}h${wide * 2}v50h${-wide * 2}z"/>`;
const coat = (wide, y) => `<path d="M${100 - wide * 0.4} ${y - 8}C${100 - wide * 0.8} ${y + 4} ${100 - wide} ${y + 18} ${100 - wide} ${y + 70}V1400H${100 + wide}V${y + 70}C${100 + wide} ${y + 18} ${100 + wide * 0.8} ${y + 4} ${100 + wide * 0.4} ${y - 8}L100 ${y + 34}Z"/>`;

const FIGURES = [
  // a deerstalker and a pipe
  `${neck(150, 20)}${coat(90, 188)}${face(122, 40, 52)}
   <path d="M50 92C48 40 74 12 100 12S152 40 150 92Z"/><path class="thick" d="M36 101C58 80 142 80 164 101C140 92 60 92 36 101Z"/>
   <path d="M100 13C90-2 76-2 72 7C80 15 92 15 100 13C110-2 124-2 128 7C120 15 108 15 100 13Z"/>
   <path class="thin" d="M100 16V84M76 24C68 44 66 64 66 84M124 24C132 44 134 64 134 84M54 62C80 54 120 54 146 62M62 38C84 32 116 32 138 38"/>
   ${eyes(119)}<path class="pen" d="M101 130l-7 14h9M110 158C132 160 146 162 156 172"/><path d="M145 162h30l-3 26q-12 9-24 0z"/>
   <g class="smoke"><circle cx="160" cy="150" r="5"/><circle cx="164" cy="150" r="7"/><circle cx="158" cy="150" r="6"/></g>
   <path class="thin" d="M66 200L100 268L134 200M100 268V1400M118 290v.1M118 340v.1M118 390v.1"/>`,

  // a bowler and a moustache
  `${neck(150, 24)}${coat(94, 188)}${face(121, 45, 54)}
   <path d="M54 78C52 22 72 0 100 0S148 22 146 78Z"/><path d="M28 73C36 90 164 90 172 73C174 93 150 99 100 99S26 93 28 73Z"/><path class="wall" d="M55 63C80 70 120 70 145 63L146 74C120 81 80 81 54 74Z"/>
   ${eyes(119)}<path d="M100 141C92 134 74 137 62 154C76 160 92 159 100 151C108 159 124 160 138 154C126 137 108 134 100 141Z"/>
   <path class="paper" d="M80 192L100 222L120 192L110 270H90Z"/><path d="M100 212l-17-11v22zM100 212l17-11v22z"/><path class="thin" d="M74 194L100 300L126 194M100 300V1400"/>`,

  // a top hat and a monocle
  `${neck(158, 19)}${coat(86, 196)}${face(130, 38, 53)}
   <path d="M60 3C80-1 120-1 140 3L134 84H66Z"/><path d="M34 80C44 94 156 94 166 80C168 99 146 104 100 104S32 99 34 80Z"/><path class="wall" d="M64.500 66H135.500L134 80H66Z"/>
   ${eyes(127, 17)}<circle class="pen" cx="117" cy="127" r="16"/><path class="pen" style="stroke-width:3" d="M132 134C142 166 136 190 130 206"/><path class="pen" d="M99 138l-6 13h8M88 166q12-5 24 0"/>
   <path class="paper" d="M80 199L100 230L120 199L113 330H87Z"/><path d="M100 220l-17-11v22zM100 220l17-11v22z"/><path class="thin" d="M70 204L90 330V1400M130 204L110 330V1400"/>`,

  // a flat cap and a scarf
  `${neck(136, 19)}${coat(76, 176)}<ellipse class="skin" cx="59" cy="104" rx="10" ry="14"/><ellipse class="skin" cx="141" cy="104" rx="10" ry="14"/>${face(99, 40, 47)}
   <path d="M44 66C36 24 84 0 122 0C160 1 172 30 158 62C140 52 62 54 44 66Z"/><path class="thick" d="M40 72C62 54 134 52 152 66C124 62 72 68 52 82C44 82 38 78 40 72Z"/>
   <path class="thin" d="M66 56C64 36 84 16 112 3M100 50C104 34 112 16 116 3M134 51C136 34 130 14 120 3"/>
   ${eyes(100, 18, 10.500)}<path class="pen" d="M101 110l-5 9h7M88 130q13 8 24-3"/><path class="pen" style="stroke-width:3" d="M70 122v.1M77 126v.1M123 126v.1M130 122v.1"/>
   <path class="paper" d="M64 154C84 170 116 170 136 154L143 178C118 196 82 196 57 178Z"/><path class="paper" d="M112 184l27 4 8 88-28 4z"/><path class="pen" d="M78 164l-4 22M100 168v22M122 164l4 22M116 206l27-3M118 228l27-3M119 250l27-3"/>`,

  // a big hat and a feather
  `${neck(152, 15)}${coat(72, 190)}<path d="M64 100C44 114 46 152 68 164L78 110ZM136 100C156 114 154 152 132 164L122 110Z"/>${face(127, 35, 47)}
   <path d="M64 82C62 50 80 40 104 40S140 52 138 82Z"/><path d="M4 92C20 64 180 60 198 82C190 104 24 110 4 92Z"/><path d="M128 66C150 58 172 40 168 14C164-4 142-4 132 10C120 26 108 34 84 30C96 48 112 58 128 66Z"/>
   <path class="thin" d="M130 62C146 46 156 32 152 10M120 54C130 46 140 34 140 14"/><path class="wall" d="M65 73C86 81 118 81 138 72L138 82C118 91 84 91 64 83Z"/>
   ${eyes(125, 15, 9)}<path class="pen" style="stroke-width:3.500" d="M76 117l-8-5M124 117l8-5M100 136l-4 9h6"/><path d="M90 157Q96 152 100 155Q104 152 110 157Q100 168 90 157Z"/><circle class="paper" cx="61" cy="170" r="5"/><circle class="paper" cx="139" cy="170" r="5"/>
   <path class="thin" d="M66 208C84 232 116 232 134 208M74 219V236M87 226V245M100 229V249M113 226V245M126 219V236"/>`,
];
