// Original 5x7 bitmap glyphs shared with Meow Pixel. Native pixels, no font fallback.
const PIXEL_GLYPHS: Record<string, string> = {
  A: '0E11111F111111',
  B: '1E11111E11111E',
  C: '0F10101010100F',
  D: '1E11111111111E',
  E: '1F10101E10101F',
  F: '1F10101E101010',
  G: '0F10101711110F',
  H: '1111111F111111',
  I: '1F04040404041F',
  J: '0702020212120C',
  K: '11121418141211',
  L: '1010101010101F',
  M: '111B1515111111',
  N: '11191513111111',
  O: '0E11111111110E',
  P: '1E11111E101010',
  Q: '0E11111115120D',
  R: '1E11111E141211',
  S: '0F10100E01011E',
  T: '1F040404040404',
  U: '1111111111110E',
  V: '11111111110A04',
  W: '11111115151B11',
  X: '11110A040A1111',
  Y: '11110A04040404',
  Z: '1F01020408101F',
  0: '0E11131519110E',
  1: '040C040404040E',
  2: '0E11010204081F',
  3: '1E01010E01011E',
  4: '02060A121F0202',
  5: '1F10101E01011E',
  6: '0E10101E11110E',
  7: '1F010204080808',
  8: '0E11110E11110E',
  9: '0E11110F01010E',
  '!': '04040404040004',
  '?': '0E110102040004',
  ':': '00040400040400',
  '.': '00000000000C0C',
  ',': '00000000000408',
  '-': '0000001F000000',
  '+': '0004041F040400',
  '/': '01010204081010',
  '&': '0C12140A15120D',
  '(': '02040808080402',
  ')': '08040202020408',
  '=': '00001F001F0000',
  '%': '19190204081313',
  '*': '00150E1F0E1500',
  '|': '04040404040404',
  _: '0000000000001F',
  ' ': '00000000000000',
  '♥': '001B1F1F0E0400',
  '♡': '001B15110A0400',
  '·': '00000004000000',
  Ä: '0A000E111F1111',
  Ö: '0A000E1111110E',
  Ü: '0A00111111110E',
  ß: '0C12141A11111E',
  '↔': '00040A1F0A0400',
  '▶': '10181C1E1C1810',
  Ⅱ: '0A0A0A0A0A0A0A',
  '♪': '040604040C1C18',
  '↻': '0E11010213010E',
  '←': '0004081F080400',
  '→': '0004021F020400',
  '↑': '040E1504040400',
  '↓': '00040404150E04',
  '○': '000E1111110E00',
  '●': '000E1F1F1F0E00',
  '’': '04040800000000',
  '•': '00000E0E0E0000',
  a: '0E11111F111111',
  b: '1E11111E11111E',
  c: '0F10101010100F',
  d: '1E11111111111E',
  e: '1F10101E10101F',
  f: '1F10101E101010',
  g: '0F10101711110F',
  h: '1111111F111111',
  i: '1F04040404041F',
  j: '0702020212120C',
  k: '11121418141211',
  l: '1010101010101F',
  m: '111B1515111111',
  n: '11191513111111',
  o: '0E11111111110E',
  p: '1E11111E101010',
  q: '0E11111115120D',
  r: '1E11111E141211',
  s: '0F10100E01011E',
  t: '1F040404040404',
  u: '1111111111110E',
  v: '11111111110A04',
  w: '11111115151B11',
  x: '11110A040A1111',
  y: '11110A04040404',
  z: '1F01020408101F',
  ä: '0A000E111F1111',
  ö: '0A000E1111110E',
  ü: '0A00111111110E',
};
function installPixelUI() {
  if (!window.MutationObserver) return;
  const shell = document.querySelector('.shell')!;
  const cache = new Map<string, HTMLCanvasElement>();
  const bitmap = (label: string, color: string) => {
    const key = color + '|' + label;
    let src = cache.get(key);
    if (!src) {
      src = document.createElement('canvas');
      src.width = Array.from(label).length * 6 - 1;
      src.height = 7;
      const gc = src.getContext('2d')!;
      gc.imageSmoothingEnabled = false;
      gc.fillStyle = color;
      Array.from(label).forEach((ch, i) => {
        const bits = PIXEL_GLYPHS[ch];
        for (let y = 0; y < 7; y++) {
          const mask = parseInt(bits.slice(y * 2, y * 2 + 2), 16);
          for (let x = 0; x < 5; x++) if (mask & (1 << (4 - x))) gc.fillRect(i * 6 + x, y, 1, 1);
        }
      });
      if (cache.size >= 400) cache.delete(cache.keys().next().value!);
      cache.set(key, src);
    }
    const image = document.createElement('canvas');
    image.width = src.width;
    image.height = src.height;
    image.setAttribute('aria-hidden', 'true');
    image.getContext('2d')!.drawImage(src, 0, 0);
    image.style.setProperty('--glyph-width', String(image.width));
    return image;
  };
  const paint = (host: Element) => {
    for (const node of Array.from(host.childNodes)) {
      if (node.nodeType !== 3 || !node.textContent!.trim()) continue;
      const original = node.textContent!,
        label = original.trim();
      if (Array.from(label).some((ch) => !PIXEL_GLYPHS[ch])) continue;
      const wrap = document.createElement('span');
      wrap.className = 'pixel-label';
      const text = document.createElement('span');
      text.className = 'pixel-sr';
      text.textContent = original;
      const visual = document.createElement('span');
      visual.className = 'pixel-visual';
      visual.setAttribute('aria-hidden', 'true');
      const color = getComputedStyle(host).color;
      const wrapWords = host.matches('.panel h1,.panel p,.toast');
      if (wrapWords) {
        wrap.classList.add('pixel-wrap');
        for (const word of label.split(/\s+/)) visual.append(bitmap(word, color));
      } else visual.append(bitmap(label, color));
      wrap.append(text, visual);
      node.replaceWith(wrap);
    }
  };
  const paintSelect = (select: HTMLSelectElement) => {
    let wrapper = select.parentElement!;
    if (!wrapper.classList.contains('pixel-select')) {
      wrapper = document.createElement('span');
      wrapper.className = 'pixel-select';
      const focus = document.activeElement === select;
      select.before(wrapper);
      wrapper.append(select);
      if (focus) select.focus({ preventScroll: true });
      const preview = document.createElement('span');
      preview.className = 'pixel-select-preview';
      preview.setAttribute('aria-hidden', 'true');
      wrapper.append(preview);
      select.addEventListener('change', () => paintSelect(select));
    }
    const preview = wrapper.querySelector<HTMLElement>('.pixel-select-preview')!,
      label = select.selectedOptions[0]?.textContent?.trim() || '';
    if (preview.dataset.value === label) return;
    preview.dataset.value = label;
    preview.replaceChildren();
    if (label && Array.from(label).every((ch) => PIXEL_GLYPHS[ch])) {
      const holder = document.createElement('span');
      holder.className = 'pixel-label';
      holder.append(bitmap(label, getComputedStyle(preview).color));
      preview.append(holder);
      wrapper.classList.add('pixel-selected');
    } else wrapper.classList.remove('pixel-selected');
  };
  const targets =
    'button,button small,.clock>span:not(.pixel-label),.clock>small,.logo strong,.logo small,.pname,.ptag,.team-tag,.pstats,.pstats>span:not(.pixel-label),.hearts,.panel .eyebrow,.panel h1,.panel p,.settings label,.world-card>span:not(.pixel-label),.world-label,.key,.help-grid>strong,.help-item strong,.help-text,.toast,.rank-summary>span,.rank-caption,.rank-num,.rank-name,.rank-name small,.rank-wins,.lobby-slot>span,.set-row>span,.set-player strong,.key-row>span,.name-label';
  const config = { childList: true, subtree: true, characterData: true };
  const scan = () => {
    mo.disconnect();
    try {
      shell.querySelectorAll(targets).forEach(paint);
      shell.querySelectorAll<HTMLSelectElement>('.settings select,.world-label select').forEach(paintSelect);
    } finally {
      mo.observe(shell, config);
    }
  };
  const mo = new MutationObserver(scan);
  scan();
}
installPixelUI();
