"""Programs used to check the engine. DISCRIMINATING: each exposes exactly one belief."""

DISCRIMINATING = {
    "copy_assign": [
        "a = [1]\nb = a\nb.append(2)\nprint(a)",
        "a = [3, 1]\nb = a\nb.sort()\nprint(a, b)",
        "d = {'k': 1}\ne = d\ne['k'] = 2\nprint(d)",
        "s = {1}\nt = s\nt.add(2)\nprint(len(s))",
        "def f(x):\n    y = x\n    y.append(0)\nz = []\nf(z)\nprint(z)",
        "a = [1]\nb = a\nprint(a is b)",
    ],
    "string_mutates": [
        "s = 'hi'\ns.upper()\nprint(s)",
        "s = 'a-b'\nt = s.replace('-', '+')\nprint(s, t)",
        "s = ' x '\nprint(s.strip())\nprint(len(s))",
        "s = 'abc'\nfor i in [1, 2]:\n    s.capitalize()\nprint(s)",
        "def shout(w):\n    w.upper()\n    return w\nprint(shout('no'))",
        "s = 'Yes'\nif s.lower() == 'yes':\n    print(s)",
    ],
    "range_inclusive": [
        "for i in range(1, 4):\n    print(i)",
        "print(list(range(3)))",
        "print(sum(range(5)))",
        "print(list(range(5, 0, -1)))",
        "print(len(range(10)))",
        "print([i * i for i in range(4)])",
    ],
    "loop_var_writes": [
        "a = [1, 2]\nfor x in a:\n    x = x * 2\nprint(a)",
        "a = [1, 2]\nfor x in a:\n    x += 1\nprint(sum(a))",
        "w = ['a', 'b']\nfor s in w:\n    s = s.upper()\nprint(w)",
        "a = [1, 5]\nfor x in a:\n    if x > 3:\n        x = 0\nprint(a)",
        "a = [1, 2, 3]\nfor x in a:\n    x = 0\n    break\nprint(a)",
        "def z(v):\n    for x in v:\n        x = 0\n    return v\nprint(z([4]))",
    ],
    "default_fresh": [
        "def f(x, a=[]):\n    a.append(x)\n    return a\nprint(f(1))\nprint(f(2))",
        "def f(a=[]):\n    a.append(0)\n    return len(a)\nf()\nf()\nprint(f())",
        "def f(k, d={}):\n    d[k] = 1\n    return d\nf('a')\nprint(f('b'))",
        "n = 1\ndef f(x=n):\n    return x\nn = 2\nprint(f())",
        "def f(s=set()):\n    s.add(len(s))\n    return len(s)\nf()\nprint(f())",
        "def f(x, a=[]):\n    a.append(x)\n    return sum(a)\nfor i in [1, 2, 3]:\n    print(f(i))",
    ],
    "or_distributes": [
        "x = 5\nif x == 1 or 2:\n    print('a')\nelse:\n    print('b')",
        "d = 'mon'\nprint(d == 'sat' or 'sun')",
        "x = 9\nprint(bool(x == 1 or 2 or 3))",
        "x = 0\nwhile x == 0 or 1:\n    x += 1\n    if x > 3:\n        break\nprint(x)",
        "c = 'z'\nprint('vowel' if c == 'a' or 'e' or 'i' else 'other')",
        "def ok(n):\n    return n == 7 or 8\nprint(ok(3))",
    ],
    "one_indexed": [
        "a = [10, 20, 30]\nprint(a[1])", "print('cat'[2])", "a = [1, 2]\na[1] = 9\nprint(a)",
        "a = [1]\nprint(a[0])", "t = (4, 5)\nprint(t[1])", "a = [[1, 2], [3, 4]]\nprint(a[1][1])",
    ],
    "sort_returns": [
        "a = [2, 1]\na = a.sort()\nprint(a)", "print([1].append(2))", "a = [1, 2]\nprint(a.reverse())",
        "b = [3, 1]\nc = b.sort()\nprint(c)", "x = [1]\ny = x.extend([2])\nprint(y)", "print([5, 6].remove(5))",
    ],
    "digits_add": [
        "print('2' + '3')", "a = '10'\nb = '5'\nprint(a + b)", "x = '1'\nx += '1'\nprint(x)",
        "print('4' + 1)", "age = '9'\nprint(age + '0')", "t = '0'\nfor d in ['1', '2']:\n    t = t + d\nprint(t)",
    ],
    "div_whole": [
        "print(7 / 2)", "print(10 / 4)", "print(1 / 2 + 1 / 2)", "x = 9\nx /= 2\nprint(x)",
        "a = [1, 2]\nprint(sum(a) / len(a))", "print(6 / 3)",
    ],
}

PROGRAMS = [
    "print(1, 'a', sep='-', end='!')\nprint()", "print(7 // 2, 7 / 2, 7 % 3, 2 ** 5, -3 // 2)",
    "x = 3\nwhile x:\n    x -= 1\nelse:\n    print('done')", "for i in range(3):\n    if i == 1:\n        continue\n    print(i)\nelse:\n    print('e')",
    "a, b = 1, 2\na, b = b, a\nprint(a, b)", "print(1 < 2 < 3, 3 > 2 > 2, not 0)", "print(0 or [] or 'z', 1 and 0 and 2)",
    "print(1 / 0)", "print('a' + 1)", "print(zz)", "[][1]", "{}['a']", "int('x')", "a, b = [1]",
    "def f():\n    x += 1\nx = 1\nf()", "def f(n):\n    return 1 if n < 2 else n * f(n - 1)\nprint(f(6))",
    "def o():\n    k = 2\n    def i(x):\n        return x * k\n    return i\nprint(o()(5))", "f = lambda x, y=2: x + y\nprint(f(1), f(1, 1), f(y=0, x=4))",
    "print(sorted([3, 1, 2], key=lambda x: -x), sorted('bca', reverse=True))", "print([x for x in [1, 2, 3, 4] if x % 2 == 0])",
    "d = {'a': 1}\nfor k, v in d.items():\n    print(k, v)\nprint(d.get('q', 0), 'a' in d)", "print(f'{3.14159:.2f} {1 + 1} {\"q\"!r}')",
    "a = [1, 2, 3, 4]\nprint(a[1:3], a[::-1], a[-1], a[:2])", "a = [1]\na += [2]\nprint(a)", "a = [1]\nb = a\nb = b + [2]\nprint(a, b)",
    "a = [1]\nb = a\nb += [2]\nprint(a, b)", "print(max(1, 5), min([4, 2]), abs(-3), round(2.5), sum([1, 2]))", "print(' a b '.split(), '-'.join(['x', 'y']))",
    "print(True + True, None, 1.0, 1e3)", "for i, c in enumerate('ab'):\n    print(i, c)", "for a, b in zip([1, 2], 'xy'):\n    print(a, b)",
    "a = [3, 1]\nprint(a.pop(), a, a.index(3), a.count(9))", "def f():\n    pass\nprint(f())", "def f(a):\n    return a\nf()", "def f(a):\n    return a\nf(1, 2)",
    "'abc'.nope()", "x = 5\nx()", "a = [1, 2, 3]\nfor x in a:\n    a.remove(x)\nprint(a)", "print(list(reversed([1, 2])), any([0, 1]), all([]))",
    "s = 'hey'\ns[0] = 'j'", "print(1 is None, [] is not None, 2 not in [1])", "x = 5\ndef f():\n    x = 1\nf()\nprint(x)",
]
