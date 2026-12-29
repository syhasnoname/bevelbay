// BevelBay · CobaltXP. Original, self-contained drawings on a 32-unit grid.
(() => {
  'use strict';
  const ui = window.BevelBay ||= window.RetroUI || {};
  window.RetroUI ||= ui;
  const ns = 'http://www.w3.org/2000/svg';
  const templates = new Map();

  function draw(name, small) {
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 32 32');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('pointer-events', 'none');
    // Layered highlights keep the artwork independent of document paint-server IDs.
    const edge = small ? 1.8 : 1.3;
    function paint(fill, d, stroke, width = edge) {
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', d);
      path.setAttribute('fill', fill);
      if (stroke) {
        path.setAttribute('stroke', stroke);
        path.setAttribute('stroke-width', width);
        path.setAttribute('stroke-linejoin', 'round');
        path.setAttribute('stroke-linecap', 'round');
      }
      svg.append(path);
      return path;
    }
    function line(color, width, d) { paint('none', d, color, width); }
    function dot(color, x, y, r) {
      paint(color, `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`);
    }
    const white = '#fff', blue = '#073c8e', ink = '#253d62', gold = '#995109';
    const icons = {
      folder() {
        paint('#f5a020', 'M2 25V7Q2 4 5 4H11L15 7H25Q27 7 27 9V26H3Z', gold);
        paint('#ffda58', 'M3 19V7Q3 5 5 5H11L15 8H25V10H7Z');
        line('#fff6bb', 1.4, 'M4 10V7Q4 6 6 6H10');
        paint('#fff', 'M4 22L5 10L25 9V19Z', '#927637', 1);
        paint('#ffc438', 'M2 26L6 14Q6.5 12 9 12H29Q31 12 30 15L26 26Q25.5 27 24 27H4Q2 27 2 26Z', gold);
        paint('#ffe57c', 'M4 23L7 14Q7 13 9 13H29L28 16Q16 16 4 23Z');
        paint('#f69918', 'M4 26Q18 25 28 18L25 26Z');
        line('#fff8c6', 1.5, 'M4 24L7.5 14H28');
        if (!small) line('#ffea7c', 1, 'M9 25H24L26 20');
      },
      album() {
        paint('#fff7e4', 'M2 8L23 2L29 22L8 28Z', ink);
        paint('#ea603b', 'M4 9L22 4L26 18L8 23Z');
        paint('#ffb433', 'M5 12L23 7L25 15L8 18Z');
        dot('#fff691', 17, 9, 3);
        paint(white, 'M8 10L30 12L28 30L6 28Z', ink);
        paint('#3693e2', 'M10 12L28 14L26.5 27L8.5 25Z');
        paint('#88d4ff', 'M9 20Q16 15 27.5 17L26.5 27L8.5 25Z');
        dot('#fff48b', 23, 17.5, 2.5);
        paint('#238344', 'M9.5 20Q16 15 23 23L27 21L26.5 27L8.5 25Z');
        paint('#aad83c', 'M9 23Q16 22 20 24Q24 20 27 20L26.5 24L17 26L8.5 25Z');
        paint('#077ec1', 'M12 25Q21 22 26.8 24L26.5 27Z');
        if (!small) line('#e4faff', 1, 'M18 25H22M12 15H15');
      },
      inbox() {
        paint('#7192ad', 'M14 19H20V31H14Z', ink);
        paint('#d6edff', 'M15 22H17V30H15Z');
        paint('#2477ce', 'M4 21V14Q4 6 11 6H23Q30 6 30 14V22L16 24Z', ink);
        paint('#62b9ff', 'M11 7H23Q28 7 29 12L16 13Z');
        line('#c5f5ff', 1.6, 'M13 8H23Q25 8 26 9');
        paint('#0a4f9c', 'M14 21L29 17V21L16 23Z');
        paint('#82d2ff', 'M3 21V14C3 4 17 4 17 14V22Z', ink);
        paint('#122b63', 'M5 20V14C5 7 15 7 15 14V20Z');
        paint('#ee3c21', 'M20 15V2H30V8H23V15Z', '#8d201d');
        line('#ffb89a', 1.3, 'M21.5 6V3.5H28');
        dot('#ffca41', 21.5, 15, 2);
        paint('#ffe7a0', 'M1.5 16H18.5V27H1.5Z', gold);
        if (!small) line('#d4963d', 1, 'M3 26L10 20L17 26');
        paint(white, 'M2 16.5H18L10 23Z', '#af6b1e', 1.3);
      },
      about() {
        // The personal page's cat peeks over the bottom of a silver monitor.
        paint('#91a8bf', 'M12 21H21L22 26L27 28V30H5V28L11 26Z', ink);
        line('#ebf6ff', 1.4, 'M8 28H23');
        paint('#b8c9dd', 'M2 6Q2 3 5 3H27Q30 3 30 6V21Q30 24 27 24H5Q2 24 2 21Z', ink);
        paint('#f5faff', 'M3 20V6Q3 4 5 4H27L29 6H5V20Z');
        paint('#187bc4', 'M5 6H27V20H5Z', ink, 1.4);
        paint('#55c8fa', 'M6 7H26V10Q13 10 6 16Z');
        paint(white, 'M9 19L10 10L14 13Q16 12 18 13L22 10L23 19Z');
        dot(ink, 13, 16.5, 1.1);
        dot(ink, 19, 16.5, 1.1);
        if (!small) paint('#ef756d', 'M15 17H17L16 18.5Z');
        line('#14823a', 2, 'M24 22H26');
      },
      notes() {
        paint('#4281c5', 'M3 4H24V30H3Z', ink);
        paint('#fffef0', 'M3 4H23V25L19 28H3Z', '#6a7791', 1.2);
        paint('#9bdcff', 'M4 5H22V9H4Z');
        line('#31537b', 2.4, 'M7 2V6M13 2V6M19 2V6');
        line('#7aaad5', small ? 2 : 1.3, 'M7 13H18M7 17H15M7 21H11');
        paint('#ffbf25', 'M11 27L13 20L26 6L31 10L18 25Z', gold);
        paint('#ffeb9c', 'M14 20L24 9L26 10L16 22Z');
        paint('#e68011', 'M16 23L26 11L28 12L18 24Z');
        paint('#fff2c6', 'M12 26L13.5 21L17 24.5Z');
        paint(ink, 'M10 28L12.5 24L14 26Z');
        paint('#f6594c', 'M22 10L26 5Q27 4 29 6L30 7Q32 9 30 11L27 14Z', '#99342e', 1.2);
        line('#c5e2ff', 2.5, 'M22 11L26 14.5');
        if (!small) line('#ffbbb8', 1.2, 'M25 9L27 6');
      },
      help() {
        dot(blue, 16, 16, 15);
        dot('#c0eeff', 16, 15.6, 13.7);
        dot('#0956c0', 16, 16, 12.7);
        paint('#167ce5', 'M4 16A12 12 0 1 1 28 16Q13 28 4 16Z');
        paint('#55b5ff', 'M4 15C6 1 23 0 27 11Q12 9 4 15Z');
        line('#b1eeff', 1.4, 'M8 9Q11 5 16 5');
        line(blue, 4.5, 'M12 13C12 6 23 7 21 14C20 17 16 16 16 20');
        line(white, small ? 4.2 : 3.7, 'M11 12C11 5 23 6 20 13C19 15 16 15 16 19');
        dot(white, 16, 24, small ? 2.45 : 2.2);
      },
      speaker() {
        const waves = 'M20 11Q24 16 20 21M25 6Q34 16 25 26';
        line('#e4faff', 4.3, waves);
        line('#125cba', small ? 2.8 : 2.4, waves);
        paint('#f6af22', 'M2 11H8L16 4V28L8 21H2Z', gold);
        paint('#ffe767', 'M3 12H8L15 6V14L8 16H3Z');
        paint('#dc7610', 'M3 18H8L15 16V26L8 20H3Z');
        line('#fff4bb', 1.5, 'M4 13H8L14 8');
        line('#ad5b0b', 1.2, 'M8 13V19');
        if (!small) line('#ffda6e', 1.2, 'M10 13V20');
      },
      code() {
        paint('#0561d9', 'M2 7Q2 4 5 4H27Q30 4 30 7V27H2Z', '#062d7c');
        line('#7fccff', 1.6, 'M3 8Q3 5.5 6 5.5H26');
        paint('#ff7345', 'M24 6H28V10H24Z');
        paint('#0d2034', 'M4 11H28V25H4Z', '#e3f5ff', 1);
        paint('#25455e', 'M5 12H27V15Q13 15 5 20Z');
        line('#86ff77', small ? 3 : 2.5, 'M9 15L13 18L9 21');
        line(white, 2.3, 'M16 21H22');
      },
      start() {
        // Four curved paper sails on a spindle. No lettering or platform logo.
        line(ink, 3.5, 'M16 14L9 30');
        line('#fff5cb', 1.6, 'M15 15L8.5 29');
        for (const [angle, face, fold, light] of [
          [0, '#fa472d', '#b92029', '#ffb16d'], [90, '#85d836', '#167a39', '#dcff86'],
          [180, '#ffd034', '#ef7f05', '#fff9ad'], [270, '#3baeff', '#125ac6', '#b8f7ff']
        ]) {
          const turn = 'rotate(' + angle + ' 16 14)';
          paint(face, 'M16 14Q4 11 9 4Q12 1 23 2Q18 5 16 14Z', white, 1.3).setAttribute('transform', turn);
          paint(fold, 'M16 14Q6 10 10 4Q16 6 16 14Z').setAttribute('transform', turn);
          if (!small) paint(light, 'M10 4Q14 2 20 3L18 5Q14 4 10 4Z').setAttribute('transform', turn);
        }
        dot(ink, 16, 14, 3.4);
        dot('#ffe362', 16, 13.5, 2.3);
      }
    };
    icons[name]();
    return svg;
  }

  ui.xpIcon = function xpIcon(name, size = 16) {
    if (!Number.isFinite(size) || size <= 0) size = 16;
    if (!['folder', 'album', 'inbox', 'about', 'notes', 'help', 'speaker', 'code', 'start'].includes(name)) name = 'help';
    const small = size < 24;
    const key = name + (small ? '-small' : '');
    if (!templates.has(key)) templates.set(key, draw(name, small));
    const svg = templates.get(key).cloneNode(true);
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    return svg;
  };
})();
