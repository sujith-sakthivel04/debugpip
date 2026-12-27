"""A small Python interpreter whose rules can be swapped for wrong ones.

run(source)                    behaves like real Python (checked against CPython in tests/)
run(source, "copy_assign")     behaves like someone who holds that misconception
run(source, ("copy_assign", "div_whole"))   holds both at once
trace(source, belief)          the same run, with a snapshot of memory before every line

Each belief changes one rule of the language and nothing else, so a student
holding it is wrong in a consistent, discoverable way. No language model is used.
"""
import ast
import functools
import operator

MAX_STEPS = 20_000
MAX_SIZE = 20_000
MAX_DEPTH = 40
MAX_FRAMES = 150

BIN = {
    ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul,
    ast.Div: operator.truediv, ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod, ast.Pow: operator.pow,
}
IBIN = {ast.Add: operator.iadd}
CMP = {
    ast.Eq: operator.eq, ast.NotEq: operator.ne, ast.Lt: operator.lt,
    ast.LtE: operator.le, ast.Gt: operator.gt, ast.GtE: operator.ge,
    ast.Is: operator.is_, ast.IsNot: operator.is_not,
    ast.In: lambda a, b: a in b, ast.NotIn: lambda a, b: a not in b,
}
UNARY = {ast.USub: operator.neg, ast.UAdd: operator.pos, ast.Not: operator.not_}

METHODS = {
    str: {"upper", "lower", "strip", "lstrip", "rstrip", "replace", "split", "join",
          "title", "capitalize", "startswith", "endswith", "find", "index", "count",
          "isdigit", "isalpha", "swapcase"},
    list: {"append", "extend", "insert", "remove", "pop", "sort", "reverse",
           "index", "count", "copy", "clear"},
    dict: {"get", "keys", "values", "items", "pop", "update", "copy", "clear", "setdefault"},
    set: {"add", "remove", "discard", "copy", "clear", "union", "intersection", "difference"},
    tuple: {"index", "count"},
}
BUILTINS = {
    "len": len, "str": str, "int": int, "float": float, "bool": bool, "list": list,
    "tuple": tuple, "set": set, "dict": dict, "sum": sum, "max": max, "min": min,
    "sorted": sorted, "abs": abs, "round": round, "enumerate": enumerate, "zip": zip,
    "reversed": reversed, "any": any, "all": all,
}


class Unsupported(Exception):
    """The code is outside what Pip can read. Never confused with a Python error."""


class _Break(Exception):
    pass


class _Continue(Exception):
    pass


class _Return(Exception):
    def __init__(self, value):
        self.value = value


class Scope:
    def __init__(self, parent=None, local_names=(), name=""):
        self.name = name
        self.vars, self.parent, self.local_names = {}, parent, set(local_names)

    def get(self, name):
        if name in self.vars:
            return self.vars[name]
        if name in self.local_names:
            raise UnboundLocalError(name)
        if self.parent:
            return self.parent.get(name)
        raise NameError(name)


def _stored_names(body):
    """Names assigned directly in a function body (not in nested functions)."""
    found, todo = set(), list(body)
    while todo:
        node = todo.pop()
        if isinstance(node, ast.FunctionDef):
            found.add(node.name)
            continue
        if isinstance(node, (ast.Lambda, ast.ListComp)):
            continue
        if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Store):
            found.add(node.id)
        todo.extend(ast.iter_child_nodes(node))
    return found


class Function:
    def __init__(self, interp, name, args, body, scope):
        if args.vararg or args.kwarg or args.kwonlyargs or args.posonlyargs:
            raise Unsupported("Pip can only read functions with ordinary parameters.")
        self.interp, self.name, self.body, self.scope = interp, name, body, scope
        self.params = [a.arg for a in args.args]
        self.default_nodes = args.defaults
        self.defaults = [interp.eval(d, scope) for d in args.defaults]
        self.local_names = set() if isinstance(body, ast.expr) else _stored_names(body)

    def __repr__(self):
        return f"<function {self.name}>"

    def __call__(self, *args, **kwargs):
        it = self.interp
        if len(args) > len(self.params):
            raise TypeError("too many arguments")
        scope = Scope(self.scope, self.local_names, self.name)
        scope.vars.update(zip(self.params, args))
        for key, value in kwargs.items():
            if key not in self.params or key in scope.vars:
                raise TypeError("bad keyword argument")
            scope.vars[key] = value
        defaults = self.defaults
        if "default_fresh" in it.beliefs:
            # Wrong rule: the default is worked out again on every call.
            defaults = [it.eval(d, self.scope) for d in self.default_nodes]
        for key, value in zip(self.params[len(self.params) - len(defaults):], defaults):
            scope.vars.setdefault(key, value)
        if any(p not in scope.vars for p in self.params):
            raise TypeError("missing argument")
        it.depth += 1
        if it.depth > MAX_DEPTH:
            raise Unsupported("That goes too many function calls deep for Pip.")
        try:
            if isinstance(self.body, ast.expr):
                return it.eval(self.body, scope)
            it.block(self.body, scope)
        except _Return as r:
            return r.value
        finally:
            it.depth -= 1


class Interpreter:
    def __init__(self, belief=None):
        self.beliefs = frozenset([belief] if isinstance(belief, str) else belief or ())
        self.out, self.steps, self.depth = [], 0, 0
        self.frames, self.boxes = None, []  # filled in only by trace()

    # ---- limits -------------------------------------------------------
    def tick(self):
        self.steps += 1
        if self.steps > MAX_STEPS:
            raise Unsupported("That runs for too long. Is there an endless loop?")

    @staticmethod
    def sized(value):
        if isinstance(value, (str, list, tuple, dict, set, range)) and len(value) > MAX_SIZE:
            raise Unsupported("That makes something too big for Pip. Try smaller values.")
        if isinstance(value, int) and value.bit_length() > 4000:
            raise Unsupported("That number is too big for Pip.")
        return value

    def binop(self, op, a, b, inplace=False):
        kind = type(op)
        if kind not in BIN:
            raise Unsupported("Pip hasn't learned that operator.")
        if "digits_add" in self.beliefs and kind is ast.Add and (isinstance(a, str) or isinstance(b, str)) \
                and all(type(v) is int or isinstance(v, str) and v.isdecimal() for v in (a, b)):
            return self.sized(int(a) + int(b))  # Wrong rule: "2" + "3" is a sum.
        if "div_whole" in self.beliefs and kind is ast.Div and type(a) is int and type(b) is int:
            return a // b  # Wrong rule: / drops the decimal part.
        if kind is ast.Mult:
            for seq, n in ((a, b), (b, a)):
                if isinstance(seq, (str, list, tuple)) and isinstance(n, int) and len(seq) * n > MAX_SIZE:
                    raise Unsupported("That makes something too big for Pip. Try smaller values.")
        if kind is ast.Pow and isinstance(a, int) and isinstance(b, int) and a.bit_length() * abs(b) > 4000:
            raise Unsupported("That number is too big for Pip.")
        if kind is ast.Mod and isinstance(a, str):
            raise Unsupported("Pip uses f-strings instead of % formatting.")
        return self.sized((IBIN if inplace and kind in IBIN else BIN)[kind](a, b))

    # ---- memory snapshots ---------------------------------------------
    def box(self, value):
        """Number each list, dict or set, so two names for one object show the same number."""
        if not isinstance(value, (list, dict, set)):
            return None
        for i, known in enumerate(self.boxes):
            if known is value:
                return i + 1
        self.boxes.append(value)  # Keeping a reference stops Python reusing its identity.
        return len(self.boxes)

    def snapshot(self, line, scope):
        if len(self.frames) >= MAX_FRAMES:
            raise Unsupported("That takes too many steps to walk through. Try a shorter program.")
        groups = []
        while scope:
            shown = []
            for name, value in scope.vars.items():
                if isinstance(value, Function):
                    first = len(value.params) - len(value.defaults)
                    shown += [self.variable(f"{name}'s default {p}", d)
                              for p, d in zip(value.params[first:], value.defaults)]
                elif not callable(value):
                    shown.append(self.variable(name, value))
            groups.append({"where": scope.name, "vars": shown})
            scope = scope.parent
        self.frames.append({"line": line, "scopes": groups, "out": "".join(self.out).rstrip("\n")})

    def variable(self, name, value):
        text = repr(value)
        if " object at 0x" in text:
            text = type(value).__name__
        return {"name": name, "value": text if len(text) <= 90 else text[:87] + "...", "box": self.box(value)}

    # ---- statements ---------------------------------------------------
    def block(self, body, scope):
        for node in body:
            self.stmt(node, scope)

    def stmt(self, node, scope):
        self.tick()
        if self.frames is not None:
            self.snapshot(node.lineno, scope)
        method = getattr(self, "do_" + type(node).__name__, None)
        if method is None:
            raise Unsupported(f"Pip hasn't learned this yet: {type(node).__name__.lower()} (line {node.lineno}).")
        method(node, scope)

    def do_Pass(self, node, scope):
        pass

    def do_Expr(self, node, scope):
        self.eval(node.value, scope)

    def do_Assign(self, node, scope):
        value = self.eval(node.value, scope)
        if "copy_assign" in self.beliefs and isinstance(node.value, ast.Name) \
                and isinstance(value, (list, dict, set)):
            value = value.copy()  # Wrong rule: b = a makes a second list.
        for target in node.targets:
            self.assign(target, value, scope)

    def do_AugAssign(self, node, scope):
        old = self.eval(node.target, scope)
        self.assign(node.target, self.binop(node.op, old, self.eval(node.value, scope), True), scope)

    def assign(self, target, value, scope):
        if isinstance(target, ast.Name):
            scope.vars[target.id] = value
        elif isinstance(target, ast.Subscript):
            box = self.eval(target.value, scope)
            box[self.index(box, target.slice, scope)] = value
        elif isinstance(target, (ast.Tuple, ast.List)):
            if any(isinstance(t, ast.Starred) for t in target.elts):
                raise Unsupported("Pip hasn't learned * in assignments.")
            values = list(value)
            if len(values) != len(target.elts):
                raise ValueError("wrong number of values to unpack")
            for t, v in zip(target.elts, values):
                self.assign(t, v, scope)
        else:
            raise Unsupported("Pip can't assign to that.")

    def do_If(self, node, scope):
        self.block(node.body if self.eval(node.test, scope) else node.orelse, scope)

    def do_While(self, node, scope):
        while self.eval(node.test, scope):
            self.tick()
            try:
                self.block(node.body, scope)
            except _Break:
                return
            except _Continue:
                continue
        self.block(node.orelse, scope)

    def do_For(self, node, scope):
        seq = self.eval(node.iter, scope)
        writes_back = ("loop_var_writes" in self.beliefs and isinstance(seq, list)
                       and isinstance(node.target, ast.Name))
        for i, item in enumerate(seq):
            self.tick()
            self.assign(node.target, item, scope)
            stop = False
            try:
                self.block(node.body, scope)
            except _Break:
                stop = True
            except _Continue:
                pass
            if writes_back and i < len(seq) and scope.vars[node.target.id] is not item:
                seq[i] = scope.vars[node.target.id]  # Wrong rule: the loop variable is the slot.
            if stop:
                return
        self.block(node.orelse, scope)

    def do_FunctionDef(self, node, scope):
        if node.decorator_list:
            raise Unsupported("Pip hasn't learned decorators.")
        scope.vars[node.name] = Function(self, node.name, node.args, node.body, scope)

    def do_Return(self, node, scope):
        raise _Return(self.eval(node.value, scope) if node.value else None)

    def do_Break(self, node, scope):
        raise _Break

    def do_Continue(self, node, scope):
        raise _Continue

    # ---- expressions --------------------------------------------------
    def eval(self, node, scope):
        self.tick()
        method = getattr(self, "ev_" + type(node).__name__, None)
        if method is None:
            raise Unsupported(f"Pip hasn't learned this yet: {type(node).__name__} (line {node.lineno}).")
        return method(node, scope)

    def ev_Constant(self, node, scope):
        return node.value

    def ev_Name(self, node, scope):
        try:
            return scope.get(node.id)
        except UnboundLocalError:
            raise
        except NameError:
            if node.id in BUILTINS:
                return BUILTINS[node.id]
            if node.id in ("print", "range"):
                return getattr(self, "bi_" + node.id)
            if node.id == "input":
                raise Unsupported("Pip can't type. Put the value in a variable instead of input().")
            raise

    def ev_List(self, node, scope):
        return [self.eval(e, scope) for e in node.elts]

    def ev_Tuple(self, node, scope):
        return tuple(self.eval(e, scope) for e in node.elts)

    def ev_Set(self, node, scope):
        return {self.eval(e, scope) for e in node.elts}

    def ev_Dict(self, node, scope):
        if None in node.keys:
            raise Unsupported("Pip hasn't learned ** in dictionaries.")
        return {self.eval(k, scope): self.eval(v, scope) for k, v in zip(node.keys, node.values)}

    def ev_BinOp(self, node, scope):
        return self.binop(node.op, self.eval(node.left, scope), self.eval(node.right, scope))

    def ev_UnaryOp(self, node, scope):
        if type(node.op) not in UNARY:
            raise Unsupported("Pip hasn't learned that operator.")
        return UNARY[type(node.op)](self.eval(node.operand, scope))

    def ev_BoolOp(self, node, scope):
        is_or = isinstance(node.op, ast.Or)
        first = node.values[0]
        if "or_distributes" in self.beliefs and is_or and isinstance(first, ast.Compare) \
                and len(first.ops) == 1 and isinstance(first.ops[0], ast.Eq):
            # Wrong rule: x == 1 or 2 means "x is 1 or x is 2".
            left = self.eval(first.left, scope)
            if left == self.eval(first.comparators[0], scope):
                return True
            for part in node.values[1:]:
                value = self.eval(part, scope)
                if isinstance(part, ast.Constant) and not isinstance(value, bool):
                    value = left == value
                if value:
                    return value
            return False
        for part in node.values:
            value = self.eval(part, scope)
            if bool(value) == is_or:
                return value
        return value

    def ev_Compare(self, node, scope):
        left = self.eval(node.left, scope)
        result = True
        for op, right in zip(node.ops, node.comparators):
            right = self.eval(right, scope)
            result = CMP[type(op)](left, right)
            if not result:
                return result
            left = right
        return result

    def ev_IfExp(self, node, scope):
        return self.eval(node.body if self.eval(node.test, scope) else node.orelse, scope)

    def ev_Lambda(self, node, scope):
        return Function(self, "<lambda>", node.args, node.body, scope)

    def ev_ListComp(self, node, scope):
        if len(node.generators) != 1:
            raise Unsupported("Pip can only read list comprehensions with one for.")
        gen, out = node.generators[0], []
        inner = Scope(scope)
        for item in self.eval(gen.iter, scope):
            self.tick()
            self.assign(gen.target, item, inner)
            if all(self.eval(c, inner) for c in gen.ifs):
                out.append(self.eval(node.elt, inner))
        return out

    def ev_JoinedStr(self, node, scope):
        return self.sized("".join(self.eval(v, scope) for v in node.values))

    def ev_FormattedValue(self, node, scope):
        value = self.eval(node.value, scope)
        if node.conversion == 114:
            value = repr(value)
        spec = self.eval(node.format_spec, scope) if node.format_spec else ""
        if sum(c.isdigit() for c in spec) > 3:
            raise Unsupported("That format is too wide for Pip.")
        return format(value, spec)

    def index(self, box, node, scope):
        if isinstance(node, ast.Slice):
            return slice(*(self.eval(p, scope) if p else None for p in (node.lower, node.upper, node.step)))
        i = self.eval(node, scope)
        if "one_indexed" in self.beliefs and isinstance(box, (list, str, tuple)) \
                and type(i) is int and i >= 0:
            if i == 0:
                raise IndexError("index out of range")
            return i - 1  # Wrong rule: the first item is number 1.
        return i

    def ev_Subscript(self, node, scope):
        box = self.eval(node.value, scope)
        return box[self.index(box, node.slice, scope)]

    def ev_Call(self, node, scope):
        if any(isinstance(a, ast.Starred) for a in node.args) or any(k.arg is None for k in node.keywords):
            raise Unsupported("Pip hasn't learned * or ** in calls.")
        target = None
        if isinstance(node.func, ast.Attribute):
            target = self.eval(node.func.value, scope)
            name = node.func.attr
            allowed = METHODS.get(type(target))
            if allowed is None or name not in allowed:
                if hasattr(target, name) and not isinstance(target, Function):
                    raise Unsupported(f"Pip hasn't learned .{name}() yet.")
                raise AttributeError(name)
            func = getattr(target, name)
        else:
            func = self.eval(node.func, scope)
        args = [self.eval(a, scope) for a in node.args]
        kwargs = {k.arg: self.eval(k.value, scope) for k in node.keywords}
        result = self.sized(func(*args, **kwargs))
        if target is not None:
            self.sized(target)
            if "string_mutates" in self.beliefs and isinstance(target, str) \
                    and isinstance(result, str) and isinstance(node.func.value, ast.Name):
                # Wrong rule: name.upper() changes name itself.
                scope.vars[node.func.value.id] = result
            if "sort_returns" in self.beliefs and isinstance(target, list) \
                    and name in ("sort", "append", "reverse", "extend", "insert", "remove"):
                return target  # Wrong rule: list methods hand the list back.
        return result

    def ev_Attribute(self, node, scope):
        raise Unsupported("Pip can only read methods that are called, like name.upper().")

    # ---- builtins with their own rules -------------------------------
    def bi_print(self, *args, sep=" ", end="\n"):
        self.out.append((" " if sep is None else sep).join(str(a) for a in args)
                        + ("\n" if end is None else end))
        if sum(map(len, self.out[-200:])) > MAX_SIZE:
            raise Unsupported("That prints too much for Pip.")

    def bi_range(self, *args):
        r = range(*args)
        if "range_inclusive" in self.beliefs:
            r = range(r.start, r.stop + (1 if r.step > 0 else -1), r.step)  # Wrong rule: stop is included.
        return self.sized(r)


def _execute(source, belief, tracing):
    try:
        tree = ast.parse(source)
    except SyntaxError as e:
        return {"ok": False, "message": f"Python can't read line {e.lineno}: {e.msg}."}
    interp, scope = Interpreter(belief), Scope()
    if tracing:
        interp.frames = []
    try:
        interp.block(tree.body, scope)
    except Unsupported as e:
        return {"ok": False, "message": str(e)}
    except (_Break, _Continue, _Return):
        return {"ok": False, "message": "There's a break, continue or return outside where it belongs."}
    except RecursionError:
        return {"ok": False, "message": "That is nested too deeply for Pip."}
    except Exception as e:
        interp.out.append(type(e).__name__)
    result = {"ok": True, "output": "".join(interp.out).rstrip("\n")}
    if tracing:
        try:
            interp.snapshot(0, scope)
        except Unsupported as e:
            return {"ok": False, "message": str(e)}
        result["frames"] = interp.frames
    return result


@functools.lru_cache(maxsize=4096)
def _remembered(source, belief):
    return _execute(source, belief, False)


def run(source, belief=None):
    """Return {"ok": True, "output": str} or {"ok": False, "message": str}."""
    return dict(_remembered(source, tuple(belief) if isinstance(belief, list) else belief))


def trace(source, belief=None):
    """Like run(), plus "frames": the memory and output before each line, then at the end (line 0)."""
    return _execute(source, belief, True)
