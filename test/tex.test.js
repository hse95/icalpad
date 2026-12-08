// Typesetting tests for LaTeX written to be read (notes): node test/tex.test.js
const Core = require('../dist/core.cjs');
let pass = 0, fail = 0;
const ok = (c, label, extra) => { if (c) pass++; else { fail++; console.log('FAIL ' + label + (extra !== undefined ? '\n   ' + String(extra).slice(0, 400) : '')); } };

const STATICS = String.raw`\begin{align*}
\text{Assume } F_{AB} &= 600^\# \text{ and } F_{AC} \le 600^\#. \\
+\uparrow \sum F_y = 0 &= \frac{4}{5}(600^\#) - F \sin 30^\circ \\
\therefore F &= 960^\# \\
\xrightarrow{+} \sum F_x = 0 &= \frac{3}{5}(600^\#) + F_{AC} - F \cos 30^\circ \\
\therefore F_{AC} &= 960^\# \cos 30^\circ - 360^\# \\
&= 471^\# \le T_{\max} = 600^\#
\end{align*}`;

// an align* block in a note becomes one aligned display
const h = Core.mdToHtml(STATICS);
ok(h.startsWith('<div class="dm">') && (h.match(/class="dm"/g) || []).length === 1, 'align* block renders as one display', h.slice(0, 120));
ok(h.includes('class="eqa"') && (h.match(/class="r"/g) || []).length === 6 && (h.match(/class="l"/g) || []).length === 6, 'six rows, aligned on &');
ok(!h.includes('\\') && !/begin|align|therefore|uparrow|xrightarrow|text\{/.test(h.replace(/class="[^"]*"/g, '')), 'no LaTeX commands left as text', h.replace(/<[^>]+>/g, ''));
ok(h.includes('∴') && h.includes('class="va"') && h.includes('<sup>#</sup>') && h.includes('≤') && h.includes('Σ') && h.includes('class="xa'), 'symbols: therefore, arrows, #, ≤, Σ, labelled arrow');
ok(/<span class="tx">Assume <\/span>/.test(h), '\\text keeps its words');

// other ways to write display math
const forms = {
  '$$ x^2 $$': 'x', '$$\n\\frac{1}{2}\n$$': 'fr', '\\[ a = b \\]': 'rel', '\\begin{equation}\nE = mc^2\n\\end{equation}': 'eqa',
  '\\begin{gather*} a = 1 \\\\ b = 2 \\end{gather*}': 'class="c"', '\\begin{aligned} a &= 1 \\\\ b &= 2 \\end{aligned}': 'class="l"',
};
for (const [src, want] of Object.entries(forms)) { const o = Core.mdToHtml(src); ok(o.includes('class="dm"') && o.includes(want), 'display form: ' + JSON.stringify(src), o); }
ok(Core.mdToHtml('Text before\n$$\nx = 1\n$$\nText after').match(/<p>Text before<\/p><div class="dm">.*<\/div><p>Text after<\/p>/), 'display math between paragraphs');
ok(Core.mdToHtml('$$ never closed').startsWith('<p>'), 'an unclosed $$ stays as text');
ok(Core.mdToHtml('inline $x^2$ still works').includes('<sup>2</sup>'), 'inline math unchanged');

// things that are ignored or spaced, and no crashes on odd input
ok(!Core.texToHtml('a = b \\label{eq1} \\tag{3} \\nonumber').includes('eq1'), 'label, tag and nonumber are dropped');
ok(Core.texToHtml('\\begin{array}{cc} 1 & 2 \\\\ 3 & 4 \\end{array}').replace(/<[^>]+>/g, '').replace(/\s/g, '') === '1234', 'array column spec is not printed');
ok(Core.texToHtml('\\xleftarrow{-} x').includes('ah fl'), 'left labelled arrow');
// arrows are drawn as SVG, the same on every device, never taken from a font
for (const c of ['to', 'rightarrow', 'leftarrow', 'leftrightarrow', 'longrightarrow', 'Rightarrow', 'iff', 'Leftrightarrow', 'xrightarrow{+}', 'xrightarrow{\\text{simplify}}', 'uparrow', 'downarrow', 'updownarrow']) {
  const o = Core.texToHtml('a \\' + c + ' b'); ok(o.includes('<svg') && !/[→←↔⟶⇒⟺⇔↑↓↕]/.test(o), 'arrow drawn: \\' + c, o);
}
ok((Core.texToHtml('\\xrightarrow{+}').match(/class="xl"/g) || []).length === 1 && Core.texToHtml('\\xrightarrow{+}').includes('class="xa n lb"'), 'labelled arrow keeps its label');
ok(Core.texToHtml('\\overset{!}{=}').includes('class="bo"'), 'overset');
for (const s of ['\\begin{align*}', '\\end{align*}', '&&&', '\\\\\\\\', '\\begin{align*} a & \\end{cases}', '^\\#', '\\text{', '{{{', '\\left( x', '$$']) {
  let out = null; try { out = Core.mdToHtml(s) + Core.texToHtml(s); } catch (e) { out = null; }
  ok(typeof out === 'string', 'no crash on ' + JSON.stringify(s));
}
// still escaped
ok(!Core.mdToHtml('$$\\text{<img src=x onerror=1>}$$').includes('<img'), 'display math escapes text');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
