"""Beliefs, cases, and the before/after check. All content lives here."""

# Ten beliefs a learner can accuse Pip of. Eight have a case; the last two are decoys
# in the cases and turn up as the hidden belief in mystery mode.
BELIEFS = {
    "copy_assign": "b = a makes a separate copy of a list",
    "string_mutates": "Calling a method on a string changes that string",
    "range_inclusive": "range(1, 5) includes 5",
    "loop_var_writes": "Changing the loop variable changes the list",
    "default_fresh": "A default value is made fresh on every call",
    "or_distributes": "x == 1 or 2 checks x against both numbers",
    "one_indexed": "The first item of a list is item 1",
    "sort_returns": "List methods like .sort() give the list back",
    "digits_add": '"2" + "3" adds up to 5',
    "div_whole": "10 / 4 gives a whole number",
}

# What is really true, and a line or two to remember it by.
RULES = {
    "copy_assign": ("b = a gives the same list a second name. Use a.copy() for a separate one.", "b = a.copy()"),
    "string_mutates": ("Strings never change. A method hands back a new string, so save it.", "name = name.upper()"),
    "range_inclusive": ("range(1, 5) stops before 5.", "list(range(1, 5))  # [1, 2, 3, 4]"),
    "loop_var_writes": ("The loop variable is only a name for the value. Assign to the list's slot to change it.",
                        "for i in range(len(prices)):\n    prices[i] *= 2"),
    "default_fresh": ("A default value is made once, when the function is defined, and every call shares it.",
                      "def pack(item, basket=None):\n    if basket is None:\n        basket = []"),
    "or_distributes": ("or joins two whole conditions. A non-empty string or non-zero number alone counts as true.",
                       'day == "sat" or day == "sun"'),
    "one_indexed": ("Counting starts at 0, so a[1] is the second item.", "first = a[0]"),
    "sort_returns": (".sort(), .append() and .reverse() change the list itself and return None.",
                     "nums.sort()\nbest = sorted(nums)"),
    "digits_add": ("Quotes make it text, and + joins text. Convert with int() to add.", 'int("2") + int("3")  # 5'),
    "div_whole": ("/ always gives a decimal number. Use // for whole-number division.", "10 / 4   # 2.5\n10 // 4  # 2"),
}

# concepts: (regex the explanation must match, nudge if it doesn't)
# wrong: (regex that shows the misconception is being repeated, nudge)
CASES = [
    {
        "belief": "range_inclusive", "title": "The countdown",
        "intro": "Pip is writing loops for a rocket launch. The launch keeps going at the wrong time.",
        "starter": 'for word in ["ready", "steady", "go"]:\n    print(word)',
        "hints": ["This program has a loop, but Pip gets it right. What other ways are there to loop?",
                  "Try a loop that counts with numbers.",
                  "Run: for i in range(1, 4): print(i)"],
        "concepts": [
            (r"\b(stop|end|last|second|upper|final|limit|number|n|\d+)\b", "Which number in range() are you talking about?"),
            (r"(not|n't|never|without) (be )?(includ|reach|count|print|get|have)|exclu|before|short|less than|one less|up to but|minus|left out|leaves? out|- ?1",
             "What does Python do when it gets to that number?")],
        "wrong": (r"(?<!not )(?<!never )(?<!n't )\bincludes? (the )?(stop|end|last|second|5)", "That says the last number is included. Is it?"),
        "transfer": ["total = 0\nfor n in range(3):\n    total += n\nprint(total)",
                     "print(list(range(2, 10, 4)))"],
        "pre": "for i in range(2, 5):\n    print(i)",
        "post": "for n in range(4, 7):\n    print(n)",
    },
    {
        "belief": "string_mutates", "title": "The name badge",
        "intro": "Pip prints badges for a school event. The names never look the way Pip expects.",
        "starter": 'name = "asha"\nprint("Hello " + name)',
        "hints": ["Joining strings works. What else can you do to a string?",
                  "Try a method such as .upper(), then print the variable afterwards.",
                  'Run: name = "asha", then name.upper(), then print(name)'],
        "concepts": [
            (r"immutable|(not|n't|never|cannot|can not) (be |actually |itself |really )*(chang|modif|alter|updat)|unchanged|stays? the same|original", "What happens to the original string?"),
            (r"return|new (string|one|value|copy)|gives? (you )?back|(makes?|creates?|gives?) (you )?a(nother)? (\w+ )?(copy|string)|assign|store|save|= ?\w+\.", "So where does the result go, and how do you keep it?")],
        "wrong": (r"(?<!not )(?<!never )(?<!n't )\b(chang|modifi|alter|mutat|updat)e?s? the (original|string|variable)", "That says the string itself changes. Does it?"),
        "transfer": ['word = "  hi  "\nword.strip()\nprint(len(word))',
                     'a = "cat"\nb = a.replace("c", "b")\nprint(a, b)'],
        "pre": 'city = "delhi"\ncity.upper()\nprint(city)',
        "post": 'pet = "Milo"\npet.lower()\nprint(pet)',
    },
    {
        "belief": "copy_assign", "title": "The two shopping lists",
        "intro": "Pip keeps one list for home and one for a friend. Things turn up in the wrong basket.",
        "starter": 'home = ["milk"]\nhome.append("rice")\nprint(home)',
        "hints": ["One list works. The story has two.",
                  "Make a second name with friend = home, then change one of them.",
                  "Run: a = [1], then b = a, then b.append(2), then print(a)"],
        "concepts": [
            (r"same (list|object|thing|one)|one list|single list|both names|two names|(another|other|second|different|extra) name|nickname|alias|refer|point|share|(not|n't|never) (make |create |a |real |actually )*(copy|copied|new|separate)", "How many lists are there really, and what are a and b?"),
            (r"chang|modif|mutat|append|add|affect|updat|appear|show|see|\.copy|list\(|\[:\]", "What does that mean when you change the list through one of the names?")],
        "wrong": (r"(?<!not )(?<!n't )(?<!never )\b(makes?|creates?) (a |another )?(new |separate |second )?(copy|list)", "That says b = a makes another list. Does it?"),
        "transfer": ["x = [1, 2]\ny = x\nx[0] = 9\nprint(y)",
                     'team = {"lead": "Ravi"}\nbackup = team\nbackup["lead"] = "Meena"\nprint(team["lead"])'],
        "pre": "a = [1, 2]\nb = a\nb.append(3)\nprint(a)",
        "post": "p = [5]\nq = p\nq.append(6)\nprint(p)",
    },
    {
        "belief": "loop_var_writes", "title": "The discount",
        "intro": "Pip is putting a whole shop on sale, but the prices on the shelf won't budge.",
        "starter": "prices = [10, 20]\nfor p in prices:\n    print(p)",
        "hints": ["Reading each price works. What does a sale do to them?",
                  "Change p inside the loop, then print the whole list after it.",
                  "Run: for p in prices: p = p * 2, then print(prices)"],
        "concepts": [
            (r"variable|name|label|temporary|\bp\b|\bx\b|holds|copy of", "What is p, exactly?"),
            (r"(not|n't|never) (be |actually |really )*(chang|affect|modif|updat|touch|alter|write)|unchanged|stays? the same|index|enumerate|\[i\]|only (chang|updat|affect)|reassign|rebind|new list",
             "What happens to the list, and how would you really change it?")],
        "wrong": (r"(?<!not )(?<!never )(?<!n't )\bchanges? (the |every |each )?(list|item|price)s? (in|too|as well)", "That says the list changes too. Does it?"),
        "transfer": ['names = ["a", "b"]\nfor n in names:\n    n = n + "!"\nprint(names)',
                     "nums = [1, 2]\nfor i in range(len(nums)):\n    nums[i] += 5\nprint(nums)"],
        "pre": "nums = [1, 2, 3]\nfor n in nums:\n    n = n * 10\nprint(nums)",
        "post": "ages = [7, 8]\nfor a in ages:\n    a = a + 1\nprint(ages)",
    },
    {
        "belief": "or_distributes", "title": "The weekend alarm",
        "intro": "Pip's alarm should stay silent on weekends. It has stayed silent all week.",
        "starter": 'day = "sat"\nif day == "sat":\n    print("sleep in")\nelse:\n    print("wake up")',
        "hints": ["One day works. A weekend has two.",
                  "Put or in the condition, and test it on a weekday.",
                  'Run it with day = "mon" and if day == "sat" or "sun":'],
        "concepts": [
            (r"truthy|always (be )?true|non-?empty|counts? as true|is true|are true|on its own|by itself|alone", "What does Python make of the part after or?"),
            (r"separate|each side|both sides|full|whole|compar|repeat|again|twice|\bin [\(\[]|\b(use|using|with|write) .{0,3}\bin\b|== ?\S+ or \w+ ?==", "How should the condition be written instead?")],
        "wrong": (r"(checks?|compares?) (it |day |x )?(against|to|with) both", "That says Python compares with both values. Does it?"),
        "transfer": ['n = 7\nif n == 1 or 2:\n    print("yes")\nelse:\n    print("no")',
                     'c = "red"\nprint(c == "blue" or c == "green")'],
        "pre": 'x = 5\nif x == 1 or 2:\n    print("match")\nelse:\n    print("no match")',
        "post": 'pet = "fish"\nif pet == "cat" or "dog":\n    print("furry")\nelse:\n    print("not furry")',
    },
    {
        "belief": "default_fresh", "title": "The haunted basket",
        "intro": "Pip wrote a function that packs a basket. New customers keep finding old items inside.",
        "starter": 'def pack(item, basket):\n    basket.append(item)\n    return basket\n\nprint(pack("tea", []))',
        "hints": ["Here you hand over the basket yourself. What if the function supplied one?",
                  "Give basket a default value of [], and call pack more than once.",
                  'Run: def pack(item, basket=[]), then print(pack("tea")) and print(pack("jam"))'],
        "concepts": [
            (r"\bonce\b|one time|single time|when .{0,30}(defined|def\b|created|made)|definition|(not|n't|never) .{0,20}(every|each) (call|time)|first time", "When does Python make that default list?"),
            (r"same (list|object|basket|one)|shar|reus|keeps?|\bstays?\b|still|\bold\b|previous|earlier|accumulat|remember|persist|between calls|across calls|carr(y|ies)|\bnone\b", "So what do later calls get?")],
        "wrong": (r"(?<!not )(?<!n't )(?<!never )\b(makes?|creates?|gets?) (a )?(new|fresh|empty) (list|basket|one)? ?(every|each|on every)|\bonce (per|every|each|for (every|each)) call", "That says every call gets a new list. Does it?"),
        "transfer": ["def add(x, seen=[]):\n    seen.append(x)\n    return len(seen)\n\nadd(1)\nprint(add(2))",
                     "def add(x, seen=None):\n    if seen is None:\n        seen = []\n    seen.append(x)\n    return seen\n\nadd(1)\nprint(add(2))"],
        "pre": "def f(x, items=[]):\n    items.append(x)\n    return items\n\nf(1)\nprint(f(2))",
        "post": 'def log(m, notes=[]):\n    notes.append(m)\n    return notes\n\nlog("a")\nprint(log("b"))',
    },
    {
        "belief": "one_indexed", "title": "The seating plan",
        "intro": "Pip hands out seats from a list. Everyone ends up beside the chair they were meant to have.",
        "starter": 'guests = ["Asha", "Ben"]\nguests.append("Chen")\nprint(guests)',
        "hints": ["Printing everyone works. What if you want one guest?",
                  "Pick a single item out of a list with square brackets.",
                  'Run: guests = ["Asha", "Ben"], then print(guests[1])'],
        "concepts": [
            (r"\b(0|zero|0th|zeroth)\b|offset|one less", "Which number does Python give the very first item?"),
            (r"first|second|start|begin|count|one less|minus|- ?1|position|index", "So which item does guests[1] pick?")],
        "wrong": (r"(?<!not )(?<!n't )(?<!never )\b(starts?|begins?|counts?|counting) (at|from|with) (1|one)\b"
                  r"|first (item|element|one|guest) (is|has|gets) (item |index |number |position |at )*(1|one)\b",
                  "That says counting starts at 1. Does it?"),
        "transfer": ['word = "python"\nprint(word[1])',
                     "nums = [5, 6, 7]\nnums[0] = 9\nprint(nums)"],
        "pre": 'seats = ["A", "B", "C"]\nprint(seats[1])',
        "post": 'days = ["Mon", "Tue", "Wed"]\nprint(days[2])',
    },
    {
        "belief": "sort_returns", "title": "The vanishing scores",
        "intro": "Pip's game has a leaderboard. Every time Pip tidies it, the whole thing disappears.",
        "starter": "scores = [30, 10, 20]\nprint(max(scores))",
        "hints": ["Reading the scores works. What does tidying do?",
                  "Try a list method such as .sort(), and look at what the call itself gives you.",
                  "Run: scores = [30, 10], then print(scores.sort())"],
        "concepts": [
            (r"\bnone\b|nothing|(not|n't|never) (actually |really )?(return|give|hand)|no (return|result)", "What does scores.sort() give back?"),
            (r"in[- ]place|itself|original|directly|same list|sorted\(|own line|separate|sorts? the one|(not|n't|without|never) (re)?(assign|sav|stor)|already|(chang|sort|modif|updat|reorder|mutat|rearrang)\w* (the |your |that )?(list|scores)|overwr|replac|los(e|t)",
             "So where did the sorting happen?")],
        "wrong": (r"(?<!not )(?<!n't )(?<!never )(?<!sorted\(\) )(?<!sorted )\b(returns?|gives?( you)?( back)?|hands? back) (the |a )?(new |sorted |same )*(list|scores)",
                  "That says .sort() hands the list back. Does it?"),
        "transfer": ['todo = ["read"]\ntodo = todo.append("nap")\nprint(todo)',
                     "nums = [2, 1]\nbetter = sorted(nums)\nprint(nums, better)"],
        "pre": "marks = [4, 2, 9]\nmarks = marks.sort()\nprint(marks)",
        "post": 'queue = ["b", "a"]\nprint(queue.reverse())',
    },
]

# Teaching material for the two beliefs without a case, used when someone makes their own.
EXTRAS = [
    {
        "belief": "digits_add",
        "concepts": [
            (r"text|string|quot|\bstr\b|character|word|letter", "What do the quotes make those digits?"),
            (r"join|concat|glue|stick|together|side by side|next to|after|int\(|convert|combin|23", "So what does + do with two of them?")],
        "wrong": (r"(?<!not )(?<!n't )(?<!never )\b(adds?|sums?) (up )?(to 5|the numbers|them up)", "That says Python adds them as numbers. Does it?"),
        "transfer": ['a = "4"\nb = "1"\nprint(a + b)', 'print(int("4") + int("1"))'],
        "post": 'x = "10"\ny = "5"\nprint(x + y)',
    },
    {
        "belief": "div_whole",
        "concepts": [
            (r"decimal|float|fraction|point|exact|2\.5|3\.5|remainder|\.0", "What kind of number does / give?"),
            (r"//|always|keeps?|(not|n't|never) (\w+ )?(drop|round|cut|remov|throw|lose)|gives?|returns?|whole", "And what would you write to get a whole number?")],
        "wrong": (r"(?<!not )(?<!n't )(?<!never )\b(drops?|removes?|cuts? off|rounds?) (the |to )?(decimal|remainder|whole|down)", "That says / throws the decimal part away. Does it?"),
        "transfer": ["print(9 / 2)", "print(9 // 2)"],
        "post": "total = 5\nprint(total / 2)",
    },
]
