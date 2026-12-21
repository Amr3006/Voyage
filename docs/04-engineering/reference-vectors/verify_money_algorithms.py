#!/usr/bin/env python3
"""Design-verification script for Voyage's money algorithms (Phase 1 artifact).
NOT product code: it checks that the algorithms specified in Expense_Settlement_Algorithm.md satisfy their
stated properties and emits golden vectors (golden_vectors.json) that the TypeScript implementation must reproduce.
Run: python3 verify_money_algorithms.py"""
import json, random, itertools

EXP = {'USD':2,'EUR':2,'JPY':0,'KWD':3,'EGP':2,'GBP':2}

def allocate(amount, weights, ids):
    """Largest-remainder allocation of `amount` (minor units) proportionally to integer `weights`.
    Ties on remainder are broken by ascending id. Returns {id: share}."""
    assert amount >= 0 and all(w >= 0 for w in weights) and sum(weights) > 0
    W = sum(weights)
    base = [amount * w // W for w in weights]
    rem = [amount * w % W for w in weights]
    left = amount - sum(base)
    order = sorted(range(len(ids)), key=lambda i: (-rem[i], ids[i]))
    for i in order[:left]:
        base[i] += 1
    return dict(zip(ids, base))

def round_half_even_div(num, den):
    q, r = divmod(num, den)
    twice = 2 * r
    if twice > den or (twice == den and q % 2 == 1):
        q += 1
    return q

def to_base(amount, cur, rate_scaled, base_cur):
    """rate_scaled = integer rate x 10^8 (numeric(18,8) as integer)."""
    e, be = EXP[cur], EXP[base_cur]
    num = amount * rate_scaled * 10 ** max(0, be - e)
    den = 10 ** 8 * 10 ** max(0, e - be)
    return round_half_even_div(num, den)

def split_expense(amount, cur, rate_scaled, base_cur, method, inputs, ids_order=None):
    """inputs: {memberId: weight-or-amount}. Returns (shares, base_amount, base_shares)."""
    ids = sorted(inputs)
    if method == 'equal': shares = allocate(amount, [1]*len(ids), ids)
    elif method == 'shares': shares = allocate(amount, [inputs[i] for i in ids], ids)
    elif method == 'percent':
        assert sum(inputs.values()) == 10000
        shares = allocate(amount, [inputs[i] for i in ids], ids)
    elif method == 'exact':
        assert sum(inputs.values()) == amount
        shares = dict(inputs)
    base_amount = amount if cur == base_cur and rate_scaled == 10**8 else to_base(amount, cur, rate_scaled, base_cur)
    bw = [shares[i] for i in ids]
    base_shares = allocate(base_amount, bw, ids) if sum(bw) > 0 else {i: 0 for i in ids}
    assert sum(shares.values()) == amount and sum(base_shares.values()) == base_amount
    return shares, base_amount, base_shares

def balances(members, expenses, settlements):
    net = {m: 0 for m in members}
    for e in expenses:
        net[e['payer']] += e['base_amount']
        for m, s in e['base_shares'].items(): net[m] -= s
    for s in settlements:
        if s['status'] == 'confirmed':
            net[s['from']] += s['amount']; net[s['to']] -= s['amount']
    return net

def greedy(net):
    cred = sorted([(v, m) for m, v in net.items() if v > 0], key=lambda x: (-x[0], x[1]))
    debt = sorted([(-v, m) for m, v in net.items() if v < 0], key=lambda x: (-x[0], x[1]))
    cred = [list(c) for c in cred]; debt = [list(d) for d in debt]
    out = []
    while cred and debt:
        cred.sort(key=lambda x: (-x[0], x[1])); debt.sort(key=lambda x: (-x[0], x[1]))
        c, d = cred[0], debt[0]; t = min(c[0], d[0])
        out.append((d[1], c[1], t)); c[0] -= t; d[0] -= t
        if c[0] == 0: cred.pop(0)
        if d[0] == 0: debt.pop(0)
    return out

def optimal(net, limit=12):
    nz = sorted([(m, v) for m, v in net.items() if v != 0])
    n = len(nz)
    if n > limit: return greedy(net)
    s = [0] * (1 << n)
    for mask in range(1, 1 << n):
        low = (mask & -mask).bit_length() - 1
        s[mask] = s[mask & (mask - 1)] + nz[low][1]
    f = [-1] * (1 << n); choice = [0] * (1 << n); f[0] = 0
    for mask in range(1, 1 << n):
        lowbit = mask & -mask; rest = mask ^ lowbit; sub = rest
        best, bc = -1, 0
        while True:
            cand = sub | lowbit
            if s[cand] == 0 and f[mask ^ cand] >= 0 and 1 + f[mask ^ cand] > best:
                best, bc = 1 + f[mask ^ cand], cand
            if sub == 0: break
            sub = (sub - 1) & rest
        f[mask], choice[mask] = best, bc
    out = []; mask = (1 << n) - 1
    while mask:
        g = choice[mask]; grp = {nz[i][0]: nz[i][1] for i in range(n) if g >> i & 1}
        out += greedy(grp); mask ^= g
    return out

def check_plan(net, plan):
    after = dict(net)
    for f, t, a in plan:
        assert a > 0; after[f] += a; after[t] -= a
    assert all(v == 0 for v in after.values()), after

if __name__ == '__main__':
    rnd = random.Random(20270412)
    trials = 20000
    for _ in range(trials):                      # property: allocation
        n = rnd.randint(1, 9); ids = [f'm{i:02d}' for i in range(n)]
        amount = rnd.randint(1, 10**9)
        w = [rnd.randint(1, 50) for _ in ids]
        a = allocate(amount, w, ids)
        assert sum(a.values()) == amount
        exact = [amount * wi / sum(w) for wi in w]
        assert all(abs(a[i] - e) < 1 for i, e in zip(ids, exact))      # within one minor unit
        perm = list(range(n)); rnd.shuffle(perm)
        assert allocate(amount, [w[i] for i in perm], [ids[i] for i in perm]) == a   # order independent
    for _ in range(trials):                      # property: settlement
        n = rnd.randint(2, 10); ids = [f'm{i:02d}' for i in range(n)]
        net = {i: rnd.randint(-5000, 5000) for i in ids[:-1]}; net[ids[-1]] = -sum(net.values())
        g, o = greedy(net), optimal(net)
        check_plan(net, g); check_plan(net, o)
        nzn = sum(1 for v in net.values() if v)
        assert len(g) <= max(nzn - 1, 0) and len(o) <= len(g)
        sh = list(net.items()); rnd.shuffle(sh)
        assert optimal(dict(sh)) == o and greedy(dict(sh)) == g          # deterministic, input-order independent
    for _ in range(2000):                        # property: full expense pipeline
        n = rnd.randint(1, 6); ids = [f'm{i:02d}' for i in range(n)]
        cur = rnd.choice(['USD','JPY','KWD','EGP']); amount = rnd.randint(1, 10**7)
        rate = rnd.randint(10**5, 10**10)
        method = rnd.choice(['equal','shares','percent'])
        if method == 'equal': inp = {i: 1 for i in ids}
        elif method == 'shares': inp = {i: rnd.randint(1, 5) for i in ids}
        else:
            cuts = sorted(rnd.sample(range(1, 10000), n - 1)) if n > 1 else []
            parts = [b - a for a, b in zip([0] + cuts, cuts + [10000])]; inp = dict(zip(ids, parts))
        split_expense(amount, cur, rate, 'USD', method, inp)
    print(f'PASS: {trials} allocation, {trials} settlement, 2000 pipeline randomised cases')
    # ---- golden vectors ----
    V = {'allocate': [], 'fx': [], 'settle': [], 'scenario': {}}
    for amt, w, ids in [(10000,[1,1,1],['a','b','c']),(10001,[1,1,1],['a','b','c']),(100,[1,1,1],['a','b','c']),(10000,[3333,3333,3334],['a','b','c']),(1,[1,1],['a','b']),(0,[1,1],['a','b']),(10000,[1,2,3],['a','b','c']),(999,[1,1,1,1],['a','b','c','d'])]:
        V['allocate'].append({'amount':amt,'weights':w,'ids':ids,'expected':allocate(amt,w,ids)})
    for amt, cur, rate, base in [(12000,'JPY',670000,'USD'),(1005,'USD',50000000,'USD'),(1007,'USD',50000000,'USD'),(1000,'USD',15500000000,'JPY'),(10000,'KWD',325000000,'USD'),(1,'JPY',670000,'USD')]:
        V['fx'].append({'amountMinor':amt,'currency':cur,'rateScaled1e8':rate,'baseCurrency':base,'expectedBaseMinor':to_base(amt,cur,rate,base)})
    kyoto_members = ['c1','c2','c3']   # Amr, Sara, Lee
    e1 = split_expense(10000,'USD',10**8,'USD','equal',{'c1':1,'c2':1,'c3':1})
    e2 = split_expense(12000,'JPY',670000,'USD','equal',{'c1':1,'c2':1})
    exps = [{'payer':'c1','base_amount':e1[1],'base_shares':e1[2]},{'payer':'c2','base_amount':e2[1],'base_shares':e2[2]}]
    net = balances(kyoto_members, exps, [])
    V['scenario'] = {'expense1':{'shares':e1[0],'baseAmount':e1[1],'baseShares':e1[2]},'expense2':{'shares':e2[0],'baseAmount':e2[1],'baseShares':e2[2]},'net':net,'greedy':greedy(net),'optimal':optimal(net),
                     'afterSettlement':balances(kyoto_members, exps, [{'status':'confirmed','from':'c3','to':'c1','amount':2646}])}
    for net_in in [{'a':500,'b':-500},{'a':300,'b':200,'c':-250,'d':-250},{'a':100,'b':-30,'c':-70,'d':60,'e':-60},{'a':1,'b':1,'c':-2}]:
        V['settle'].append({'net':net_in,'greedy':greedy(net_in),'optimal':optimal(net_in)})
    json.dump(V, open('golden_vectors.json','w'), indent=1)
    print(json.dumps(V['scenario'], indent=1))
