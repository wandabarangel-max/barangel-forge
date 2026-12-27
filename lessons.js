export default [
 {
  "track": "1. Python basics",
  "id": "py-var",
  "title": "Variables and maths",
  "task": "Set area to the area of a circular piston with a bore of 80 mm, in mm².",
  "start": "import math\nbore = 80\narea = 0\nprint(area)\n",
  "hint": "Area is pi times radius squared.",
  "check": "assert abs(area - 5026.55) < 0.1, \"area should be about 5026.55\""
 },
 {
  "track": "1. Python basics",
  "id": "py-loop",
  "title": "Loops and lists",
  "task": "Make squares a list of the squares of 1 to 10.",
  "start": "squares = []\n# write a loop\nprint(squares)\n",
  "hint": "Use for n in range(1, 11) and squares.append.",
  "check": "assert squares == [n*n for n in range(1,11)], \"expected 1, 4, 9 ... 100\""
 },
 {
  "track": "1. Python basics",
  "id": "py-fn",
  "title": "Functions",
  "task": "Write gear_ratio(driver, driven) that returns driven teeth divided by driver teeth.",
  "start": "def gear_ratio(driver, driven):\n    pass\n\nprint(gear_ratio(12, 36))\n",
  "hint": "Return, do not only print.",
  "check": "assert gear_ratio(12,36) == 3 and gear_ratio(40,20) == 0.5, \"check the division order\""
 },
 {
  "track": "2. CAD by code",
  "id": "cad-row",
  "title": "Build a row of gears",
  "task": "Use forge.add in a loop to build 3 gears named g0, g1 and g2, spaced along x. Run it, then open the Studio.",
  "start": "import forge\n# forge.add(\"gear\", \"g0\", position=[0, 0.3, 0], params={\"teeth\": 20, \"module\": 0.2})\n",
  "hint": "range(3) gives 0, 1, 2. Use f\"g{i}\".",
  "check": "import forge, sys\nfrom __main__ import _cmds\nassert {c[\"id\"] for c in _cmds if c.get(\"type\")==\"gear\"} >= {\"g0\",\"g1\",\"g2\"}, \"build gears g0, g1 and g2\"\n"
 },
 {
  "track": "3. AI from scratch",
  "id": "ai-neuron",
  "title": "A single neuron",
  "task": "Write neuron(inputs, weights, bias) returning the weighted sum plus bias, passed through the step function: 1 if above 0, else 0.",
  "start": "def neuron(inputs, weights, bias):\n    pass\n\nprint(neuron([1, 1], [1, 1], -1.5))\n",
  "hint": "zip(inputs, weights) pairs each input with its weight.",
  "check": "assert [neuron([a,b],[1,1],-1.5) for a in (0,1) for b in (0,1)] == [0,0,0,1], \"with these weights it should act as AND\""
 },
 {
  "track": "3. AI from scratch",
  "id": "ai-learn",
  "title": "Teach it: the perceptron",
  "task": "Train w and bias so the neuron learns OR. For each example: error = target - output, then add rate*error*input to each weight and rate*error to bias.",
  "start": "data = [([0,0],0), ([0,1],1), ([1,0],1), ([1,1],1)]\nw, bias, rate = [0, 0], 0, 0.1\n\ndef predict(x):\n    return 1 if x[0]*w[0] + x[1]*w[1] + bias > 0 else 0\n\nfor epoch in range(20):\n    for x, target in data:\n        pass  # update w and bias\n\nprint([predict(x) for x, _ in data])\n",
  "hint": "error = target - predict(x); w[0] += rate*error*x[0]",
  "check": "assert [predict(x) for x,_ in data] == [0,1,1,1], \"it has not learned OR yet\""
 },
 {
  "track": "3. AI from scratch",
  "id": "ai-gd",
  "title": "Gradient descent",
  "task": "Find w so that w*x fits the data (the true value is 3). Each step, compute the gradient of the mean squared error and subtract rate*gradient.",
  "start": "data = [(1,3), (2,6), (3,9)]\nw, rate = 0.0, 0.05\nfor step in range(100):\n    grad = 0  # mean of 2*(w*x - y)*x\n    w -= rate * grad\nprint(w)\n",
  "hint": "grad = sum(2*(w*x-y)*x for x,y in data)/len(data)",
  "check": "assert abs(w-3) < 0.01, \"w should reach 3\""
 },
 {
  "track": "3. AI from scratch",
  "id": "ai-net",
  "title": "A neural network learns XOR",
  "task": "This network has a hidden layer. Fill in the two weight updates marked TODO, then check.",
  "start": "import math, random\nrandom.seed(1)\nsig = lambda z: 1/(1+math.exp(-z))\nH = 4\nh = [[random.uniform(-1,1) for _ in range(3)] for _ in range(H)]  # w1, w2, bias\no = [random.uniform(-1,1) for _ in range(H+1)]\ndata = [([0,0],0), ([0,1],1), ([1,0],1), ([1,1],0)]\n\ndef forward(x):\n    a = [sig(n[0]*x[0] + n[1]*x[1] + n[2]) for n in h]\n    return a, sig(sum(w*v for w, v in zip(o, a + [1])))\n\nfor epoch in range(5000):\n    for x, t in data:\n        a, y = forward(x)\n        dy = (y - t) * y * (1 - y)\n        dh = [dy * o[i] * a[i] * (1 - a[i]) for i in range(H)]\n        for i, v in enumerate(a + [1]):\n            pass  # TODO: o[i] -= 0.5 * dy * v\n        for i in range(H):\n            for j, v in enumerate(x + [1]):\n                pass  # TODO: h[i][j] -= 0.5 * dh[i] * v\n\nprint([round(forward(x)[1], 2) for x, _ in data])\n",
  "hint": "Replace each pass with the line in its comment.",
  "check": "assert [round(forward(x)[1]) for x,_ in data] == [0,1,1,0], \"XOR not learned yet\""
 },
 {
  "track": "3. AI from scratch",
  "id": "ai-lm",
  "title": "A tiny language model",
  "task": "Build a bigram model: counts[a][b] is how often character b follows a. Then predict(a) returns the most common next character.",
  "start": "text = \"the engine turns the gear and the gear turns the shaft\"\ncounts = {}\n# fill counts\n\ndef predict(a):\n    pass\n\nprint(predict(\"t\"))\n",
  "hint": "Loop over zip(text, text[1:]). Use counts.setdefault(a, {}).",
  "check": "assert predict(\"t\") == \"h\" and predict(\"h\") == \"e\", \"most common follower is wrong\""
 },
 {
  "track": "4. Make your own language",
  "id": "lang-lex",
  "title": "Step 1: tokens",
  "task": "Write tokens(src) that splits \"12+3*(4-1)\" into numbers (as int) and symbols.",
  "start": "import re\n\ndef tokens(src):\n    pass\n\nprint(tokens(\"12+3*(4-1)\"))\n",
  "hint": "re.findall(r\"\\d+|\\S\", src) finds numbers or single symbols.",
  "check": "assert tokens(\"12+3*(4-1)\") == [12,\"+\",3,\"*\",\"(\",4,\"-\",1,\")\"], \"check numbers are int\""
 },
 {
  "track": "4. Make your own language",
  "id": "lang-eval",
  "title": "Step 2: an interpreter",
  "task": "Finish evaluate(src) so that * binds tighter than + and -, and brackets work. Write three functions: expr, term, factor.",
  "start": "import re\n\ndef evaluate(src):\n    t = re.findall(r\"\\d+|\\S\", src)\n    def factor():\n        x = t.pop(0)\n        # handle \"(\"\n        return int(x)\n    def term():\n        v = factor()\n        # handle \"*\"\n        return v\n    def expr():\n        v = term()\n        # handle \"+\" and \"-\"\n        return v\n    return expr()\n\nprint(evaluate(\"2+3*4\"))\n",
  "hint": "Use while t and t[0] == \"*\": t.pop(0); v *= factor()",
  "check": "assert evaluate(\"2+3*4\") == 14 and evaluate(\"(2+3)*4-5\") == 15, \"precedence or brackets are wrong\""
 },
 {
  "track": "4. Make your own language",
  "id": "lang-ai",
  "title": "Step 3: a language that trains AI",
  "task": "Your language has two commands: \"data X Y\" stores an example, and \"train N\" fits w in y = w*x with N gradient steps. Finish run(program) so it returns w.",
  "start": "def run(program):\n    data, w = [], 0.0\n    for line in program.strip().split(\"\\n\"):\n        cmd, *args = line.split()\n        # handle \"data\" and \"train\"\n    return w\n\nprint(run(\"data 1 2\\ndata 2 4\\ntrain 200\"))\n",
  "hint": "For train, repeat: w -= 0.05 * mean(2*(w*x-y)*x)",
  "check": "assert abs(run(\"data 1 2\\ndata 2 4\\ntrain 200\")-2) < 0.01 and abs(run(\"data 1 5\\ntrain 300\")-5) < 0.01, \"w is not fitted\""
 }
];
