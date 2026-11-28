/** Splits a TypeScript interface body into its depth-0 members: { name, optional, type, doc }. */
export function members(body) {
  const segments = [];
  let cur = '';
  let depth = 0;
  for (let i = 0; i < body.length; i += 1) {
    const c = body[i];
    if (body.startsWith('/*', i)) {
      const end = body.indexOf('*/', i + 2);
      cur += body.slice(i, end + 2);
      i = end + 1;
      continue;
    }
    if (body.startsWith('//', i)) {
      const end = body.indexOf('\n', i);
      i = end < 0 ? body.length : end - 1;
      continue;
    }
    if ('{([<'.includes(c)) depth += 1;
    else if ('})]'.includes(c) || (c === '>' && body[i - 1] !== '=')) depth -= 1;
    if (depth <= 0 && c === ';') {
      segments.push(cur);
      cur = '';
      depth = 0;
      continue;
    }
    if (depth <= 0 && c === '\n') {
      const before = cur.replace(/\/\*[\s\S]*?\*\//g, '').trim();
      const after = body.slice(i + 1).trimStart();
      const incomplete = before !== '' && /[|&,(<:?=]$/.test(before);
      const continues = /^[|&]/.test(after);
      if (before !== '' && !incomplete && !continues) {
        segments.push(cur);
        cur = '';
        continue;
      }
    }
    cur += c;
  }
  if (cur.trim()) segments.push(cur);

  const result = [];
  for (const segment of segments) {
    let doc = '';
    let rest = segment;
    for (;;) {
      rest = rest.trimStart();
      const jsdoc = /^\/\*\*([\s\S]*?)\*\//.exec(rest);
      const plain = /^\/\*[\s\S]*?\*\//.exec(rest);
      if (jsdoc) {
        doc = jsdoc[1].replace(/^\s*\* ?/gm, '').trim().replace(/\s+/g, ' ');
        rest = rest.slice(jsdoc[0].length);
      } else if (plain) rest = rest.slice(plain[0].length);
      else break;
    }
    const m = /^(?:readonly\s+)?(?:'([^']+)'|"([^"]+)"|([A-Za-z_$][\w$]*))(\?)?\s*:\s*([\s\S]*)$/.exec(rest.trim());
    if (!m) continue;
    result.push({
      name: m[1] ?? m[2] ?? m[3],
      optional: Boolean(m[4]),
      type: m[5].trim().replace(/\s+/g, ' '),
      doc
    });
  }
  return result;
}
