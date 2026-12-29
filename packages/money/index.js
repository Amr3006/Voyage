function check(ok) {
  if (!ok) throw new RangeError("Invalid split or amount");
}
function integer(n) {
  check(Number.isSafeInteger(n) && n >= 0);
  return BigInt(n);
}
function safe(n) {
  const v = Number(n);
  check(Number.isSafeInteger(v));
  return v;
}
function allocate(amount, weights, ids) {
  const total = integer(amount);
  check(weights.length === ids.length && new Set(ids).size === ids.length);
  const sum = weights.reduce((s, w) => s + integer(w), 0n);
  check(sum > 0n);
  const rows = weights.map((weight, i) => {
    const n = total * BigInt(weight);
    return { id: ids[i], share: n / sum, rem: n % sum };
  });
  const left = total - rows.reduce((s, r) => s + r.share, 0n);
  const ranked = [...rows].sort((a, b) =>
    a.rem === b.rem
      ? a.id < b.id
        ? -1
        : a.id > b.id
          ? 1
          : 0
      : a.rem > b.rem
        ? -1
        : 1,
  );
  for (let i = 0; i < Number(left); i++) ranked[i].share++;
  return rows.map((r) => safe(r.share));
}
function quotePath(form) {
  if (
    !/^[A-Z]{3}$/.test(form.unit) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(form.expenseDate) ||
    form.originalCurrency === form.unit
  )
    return "";
  return (
    "fx/rates?base=" +
    form.unit +
    "&quote=" +
    form.originalCurrency +
    "&date=" +
    form.expenseDate
  );
}
function exponent(currency) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).resolvedOptions().maximumFractionDigits;
}
function parseAmount(text, currency) {
  const digits = exponent(currency);
  const match = /^(\d{1,16})(?:\.(\d+))?$/.exec(text.trim());
  if (!match || (match[2]?.length ?? 0) > digits)
    throw new RangeError(
      "Use up to " + digits + " decimal places for " + currency,
    );
  return safe(BigInt(match[1] + (match[2] ?? "").padEnd(digits, "0")));
}
function decimal(value, currency) {
  const digits = exponent(currency);
  const s = integer(Math.abs(value))
    .toString()
    .padStart(digits + 1, "0");
  return (
    (value < 0 ? "-" : "") +
    (digits ? s.slice(0, -digits) + "." + s.slice(-digits) : s)
  );
}
function toBase(amount, rateScaled, currency, baseCurrency) {
  const n =
    integer(amount) *
    (typeof rateScaled === "bigint" ? rateScaled : integer(rateScaled)) *
    10n ** BigInt(exponent(baseCurrency));
  const d = 100000000n * 10n ** BigInt(exponent(currency));
  const q = n / d,
    r = (n % d) * 2n;
  return safe(q + (r > d || (r === d && q % 2n === 1n) ? 1n : 0n));
}
function split(amount, method, inputs) {
  check(integer(amount) > 0n && inputs.length > 0 && inputs.length <= 30);
  const ids = inputs.map((i) => i.memberId);
  check(new Set(ids).size === ids.length);
  const key = {
    equal: null,
    exact: "amountMinor",
    percent: "percentBps",
    shares: "shares",
  }[method];
  check(key !== undefined);
  const weights = inputs.map((i) => {
    check(Object.keys(i).every((k) => k === "memberId" || k === key));
    const w = key ? i[key] : 1;
    check(integer(w) > 0n || method === "exact" || method === "percent");
    return w;
  });
  const sum = weights.reduce((s, w) => s + BigInt(w), 0n);
  if (method === "exact") check(sum === BigInt(amount));
  if (method === "percent") check(sum === 10000n);
  const shares = method === "exact" ? weights : allocate(amount, weights, ids);
  return ids.map((memberId, i) => ({
    memberId,
    shareMinor: shares[i],
    baseShareMinor: shares[i],
    weight: method === "percent" || method === "shares" ? weights[i] : null,
  }));
}
function convert(draft, base) {
  const {
    amount: { amountMinor, currency },
    fxRate,
    expectedCurrency,
  } = draft;
  check(!expectedCurrency || base === expectedCurrency);
  const foreign = currency !== base;
  const raw = fxRate ?? (foreign ? "" : "1");
  check(/^[0-9]{1,10}(?:[.][0-9]{1,8})?$/.test(raw));
  const [whole, fraction = ""] = raw.split(".");
  const scaled = BigInt(whole + fraction.padEnd(8, "0"));
  check(foreign ? scaled > 0n : scaled === 100000000n);
  const total = toBase(amountMinor, scaled, currency, base);
  check(total > 0);
  const splits = split(amountMinor, draft.splitMethod, draft.splits);
  const converted = allocate(
    total,
    splits.map((s) => s.shareMinor),
    splits.map((s) => s.memberId),
  );
  splits.forEach((s, i) => (s.baseShareMinor = converted[i]));
  return { baseAmount: { amountMinor: total, currency: base }, splits };
}

function balances(currency, ids, expenses, payments = []) {
  const rows = new Map();
  function get(id) {
    if (!rows.has(id)) rows.set(id, { paid: 0n, owed: 0n, settled: 0n });
    return rows.get(id);
  }
  ids.forEach(get);
  for (const e of expenses) {
    if (e.deletedAt) continue;
    check(e.baseAmount.currency === currency);
    get(e.paidByMemberId).paid += integer(e.baseAmount.amountMinor);
    for (const part of e.splits)
      get(part.memberId).owed += integer(part.baseShareMinor);
  }
  for (const p of payments) {
    if (p.status !== "confirmed") continue;
    check(p.amount.currency === currency);
    const n = integer(p.amount.amountMinor);
    get(p.fromMemberId).settled += n;
    get(p.toMemberId).settled -= n;
  }
  const money = (n) => ({ amountMinor: safe(n), currency });
  return [...rows.keys()].sort().map((memberId) => {
    const { paid, owed, settled } = get(memberId);
    return {
      memberId,
      paid: money(paid),
      owed: money(owed),
      settled: money(settled),
      net: money(paid - owed + settled),
    };
  });
}
function splitInputs(method, rows, currency) {
  return rows.map(({ memberId, value }) => {
    if (method === "equal") return { memberId };
    if (method === "exact")
      return { memberId, amountMinor: parseAmount(value, currency) };
    if (method === "percent")
      return { memberId, percentBps: parseAmount(value, "USD") };
    check(/^\d+$/.test(value));
    return { memberId, shares: Number(value) };
  });
}
function inputsOf(expense) {
  return expense.splits.map(({ memberId, shareMinor, weight }) => ({
    memberId,
    ...(expense.splitMethod === "exact"
      ? { amountMinor: shareMinor }
      : expense.splitMethod === "shares"
        ? { shares: weight }
        : expense.splitMethod === "percent"
          ? { percentBps: weight }
          : {}),
  }));
}
module.exports = {
  quotePath,
  convert,
  allocate,
  split,
  balances,
  decimal,
  parseAmount,
  toBase,
  inputsOf,
  splitInputs,
};

const methods = ["equal", "exact", "percent", "shares"];
const categories = [
  "food",
  "transport",
  "lodging",
  "activities",
  "shopping",
  "fees",
  "other",
];
function expenseForm(ids, currency, date, old) {
  const unit = old?.amount.currency ?? currency;
  const values = Object.fromEntries(
    old
      ? old.splits.map((s) => [
          s.memberId,
          old.splitMethod === "percent"
            ? decimal(s.weight, "USD")
            : old.splitMethod === "exact"
              ? decimal(s.shareMinor, unit)
              : String(s.weight ?? 1),
        ])
      : ids.map((id) => [id, "1"]),
  );
  return {
    originalCurrency: currency,
    unit,
    rate: unit === currency ? "" : (old?.fxRate ?? ""),
    title: old?.title ?? "",
    amount: old ? decimal(old.amount.amountMinor, unit) : "",
    category: old?.category ?? "food",
    expenseDate: old?.expenseDate ?? date,
    notes: old?.notes ?? "",
    paidByMemberId: old?.paidByMemberId ?? ids[0],
    splitMethod: old?.splitMethod ?? "equal",
    values,
  };
}
function preview(
  {
    values,
    amount,
    originalCurrency,
    unit = originalCurrency,
    rate,
    ...fields
  },
  currency,
  activeIds,
) {
  if (originalCurrency !== currency)
    return {
      error:
        "Trip currency changed. Reopen the expense before entering an amount.",
    };
  if (activeIds) {
    const active = new Set(activeIds);
    const remaining = Object.entries(values).filter(
      ([id, v]) => v !== undefined && active.has(id),
    );
    if (
      Object.entries(values).some(
        ([id, v]) => v !== undefined && !active.has(id),
      )
    ) {
      return {
        error:
          "A participant left the trip. Remove former shares and review the new amounts.",
        activeValues: Object.fromEntries(remaining),
      };
    }
    if (!active.has(fields.paidByMemberId))
      return { error: "The payer left the trip. Select an active payer." };
  }
  const rows = Object.entries(values)
    .filter(([, v]) => v !== undefined)
    .map(([memberId, value]) => ({ memberId, value }));
  if (!rows.length) return { error: "Choose at least one participant." };
  try {
    const amountMinor = parseAmount(amount, unit);
    if (!amountMinor) return { error: "Enter a positive amount." };
    const splits = splitInputs(fields.splitMethod, rows, unit);
    const draft = {
      ...fields,
      amount: { currency: unit, amountMinor },
      splits,
      ...(unit !== currency
        ? { fxRate: rate, expectedCurrency: currency }
        : {}),
    };
    let parts;
    try {
      parts = convert(draft, currency).splits;
    } catch {
      if (unit !== currency)
        return {
          error:
            "Check currency, splits and rate (up to 8 decimals). Converted total must be positive.",
        };
      throw Error();
    }
    return {
      draft,
      parts,
    };
  } catch {
    return {
      error: {
        equal: "Check the amount.",
        exact: "Enter amounts that add up to the total.",
        percent: "Percentages must add up to 100%.",
        shares: "Use positive whole numbers for shares.",
      }[fields.splitMethod],
    };
  }
}
function expensePatch(old, draft) {
  const patch = {};
  for (const key of ["title", "expenseDate", "notes", "category"])
    if ((old[key] ?? "") !== (draft[key] ?? "")) patch[key] = draft[key];
  const { amount, paidByMemberId, splitMethod, splits } = draft;
  if (
    old.amount.currency !== amount.currency ||
    (amount.currency !== old.baseAmount.currency &&
      draft.fxRate !== old.fxRate) ||
    old.amount.amountMinor !== amount.amountMinor ||
    old.paidByMemberId !== paidByMemberId ||
    old.splitMethod !== splitMethod ||
    JSON.stringify(inputsOf(old)) !== JSON.stringify(splits)
  )
    Object.assign(patch, {
      ...(draft.fxRate
        ? { fxRate: draft.fxRate, expectedCurrency: draft.expectedCurrency }
        : old.amount.currency !== amount.currency
          ? { fxRate: "1" }
          : {}),
      amount,
      paidByMemberId,
      splitMethod,
      splits,
    });
  if (!Object.keys(patch).length) throw Error("No changes to save.");
  return patch;
}
module.exports.expenseForm = expenseForm;
module.exports.preview = preview;
module.exports.methods = methods;
module.exports.categories = categories;
module.exports.expensePatch = expensePatch;

// Partition into the maximum number of disjoint zero-sum groups. Descending
// submasks containing the lowest bit give the reference tie-break order.
function suggestions(rows, limit = 12) {
  const nz = rows
    .filter((r) => r.net.amountMinor !== 0)
    .sort((a, b) => (a.memberId < b.memberId ? -1 : 1));
  const n = nz.length,
    transfers = [],
    algorithm = n > Math.min(12, limit) ? "greedy" : "optimal";
  check(
    new Set(nz.map((r) => r.memberId)).size === n &&
      nz.every(
        (r) =>
          Number.isSafeInteger(r.net.amountMinor) &&
          r.net.currency === nz[0].net.currency,
      ) &&
      nz.reduce((s, r) => s + BigInt(r.net.amountMinor), 0n) === 0n,
  );
  function greedy(group) {
    const creditors = [],
      debtors = [];
    for (const { memberId, net } of group)
      (net.amountMinor > 0 ? creditors : debtors).push({
        id: memberId,
        left: Math.abs(net.amountMinor),
      });
    const rank = (a, b) => b.left - a.left || (a.id < b.id ? -1 : 1);
    while (debtors.length) {
      const d = debtors.sort(rank)[0],
        c = creditors.sort(rank)[0],
        amountMinor = Math.min(d.left, c.left);
      transfers.push({
        fromMemberId: d.id,
        toMemberId: c.id,
        amount: { amountMinor, currency: nz[0].net.currency },
      });
      d.left -= amountMinor;
      c.left -= amountMinor;
      if (!d.left) debtors.shift();
      if (!c.left) creditors.shift();
    }
  }
  if (algorithm === "greedy") greedy(nz);
  else {
    const size = 1 << n,
      sums = [0n],
      count = new Uint8Array(size),
      choice = new Uint16Array(size);
    for (let mask = 1; mask < size; mask++) {
      const bit = mask & -mask,
        rest = mask ^ bit;
      sums[mask] =
        sums[rest] + BigInt(nz[31 - Math.clz32(bit)].net.amountMinor);
      if (sums[mask] !== 0n) continue;
      for (let sub = rest; ; sub = (sub - 1) & rest) {
        const group = sub | bit;
        if (sums[group] === 0n && 1 + count[mask ^ group] > count[mask]) {
          count[mask] = 1 + count[mask ^ group];
          choice[mask] = group;
        }
        if (!sub) break;
      }
    }
    for (let mask = size - 1; mask; mask ^= choice[mask])
      greedy(nz.filter((_, i) => choice[mask] & (1 << i)));
  }
  return { algorithm, transfers };
}
module.exports.suggestions = suggestions;
