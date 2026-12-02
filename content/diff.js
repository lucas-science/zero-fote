(() => {
  if (globalThis.ZFDiff) return;

  const tokenize = (s) => s.match(/\s+|[^\s]+/g) || [];

  function rawDiff(x, y) {
    const n = x.length;
    const m = y.length;
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        dp[i][j] = x[i] === y[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const ops = [];
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (x[i] === y[j]) ops.push({ type: "eq", text: x[i++] }), j++;
      else if (dp[i + 1][j] >= dp[i][j + 1]) ops.push({ type: "del", text: x[i++] });
      else ops.push({ type: "ins", text: y[j++] });
    }
    while (i < n) ops.push({ type: "del", text: x[i++] });
    while (j < m) ops.push({ type: "ins", text: y[j++] });
    return ops;
  }

  function diff(a, b) {
    const ops = rawDiff(tokenize(a), tokenize(b));
    const out = [];
    let k = 0;
    while (k < ops.length) {
      if (ops[k].type === "eq") {
        const last = out[out.length - 1];
        if (last && last.type === "eq") last.text += ops[k].text;
        else out.push({ ...ops[k] });
        k++;
        continue;
      }
      let del = "";
      let ins = "";
      while (k < ops.length) {
        const op = ops[k];
        if (op.type === "del") del += op.text;
        else if (op.type === "ins") ins += op.text;
        else if (/^\s+$/.test(op.text) && ops[k + 1] && ops[k + 1].type !== "eq") {
          del += op.text;
          ins += op.text;
        } else break;
        k++;
      }
      if (del) out.push({ type: "del", text: del });
      if (ins) out.push({ type: "ins", text: ins });
    }
    return out;
  }

  function countChanges(ops) {
    const words = (s) => (s.match(/[^\s]+/g) || []).length;
    let count = 0;
    let del = 0;
    let ins = 0;
    const flush = () => {
      if (del || ins) count += Math.max(1, Math.max(del, ins));
      del = ins = 0;
    };
    for (const op of ops) {
      if (op.type === "eq") flush();
      else if (op.type === "del") del += Math.max(1, words(op.text));
      else ins += Math.max(1, words(op.text));
    }
    flush();
    return count;
  }

  globalThis.ZFDiff = { diff, countChanges };
})();
