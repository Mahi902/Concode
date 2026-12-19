import type { PyError } from "./pyRunner";

export interface Friendly {
  title: string;
  body: string;
  tip?: string;
  line: number | null;
  lineText: string;
  raw: string;
}

const name = (m: string, re: RegExp) => m.match(re)?.[1];

/** Turns a Python error into a plain-words explanation a beginner can act on. */
export function explain(err: PyError, code: string): Friendly {
  const m = err.last;
  const lineText = err.line ? (code.split("\n")[err.line - 1] ?? "").trim() : "";
  let body = `Python stopped with a ${err.type}.`;
  let tip: string | undefined;

  switch (err.type) {
    case "SyntaxError":
      if (/was never closed/.test(m)) body = "A bracket or quote was opened but never closed.", tip = "Look for a ( [ { or quote mark that has no partner.";
      else if (/expected ':'/.test(m)) body = "Python expected a colon at the end of this line.", tip = "Lines that start with if, for, while, def or class end with a colon :";
      else if (/unterminated string/.test(m)) body = "A piece of text is missing its closing quote.", tip = "Text needs a quote at both ends, like \"hello\".";
      else if (/Missing parentheses in call to 'print'/.test(m)) body = "print needs brackets in Python 3.", tip = 'Write print("hello") instead of print "hello".';
      else if (/unmatched/.test(m)) body = "There is a closing bracket with no opening one.", tip = "Count your brackets. Each ) ] } needs a matching ( [ {.";
      else if (/'=' (?:instead of|here)|cannot assign|maybe you meant '=='/.test(m)) body = "Python found a single = where it expected a comparison.", tip = "Use == to compare two things, and = to store a value.";
      else body = "Python could not understand this line.", tip = "Check for a missing colon, bracket, quote or a misspelled word.";
      break;
    case "IndentationError":
      if (/expected an indented block/.test(m)) body = "Python expected this line to be pushed in.", tip = "After a line that ends with a colon, the next lines start with 4 spaces. The Tab key above the keyboard adds them.";
      else if (/unexpected indent/.test(m)) body = "This line is pushed in more than it should be.", tip = "Lines at the same level should start in the same column.";
      else body = "The spaces at the start of your lines do not line up.", tip = "Keep every line in the same block exactly the same distance from the left.";
      break;
    case "NameError": {
      const n = name(m, /name '(.+?)' is not defined/);
      body = n ? `Python does not know the name "${n}".` : "Python does not know that name.";
      tip = "Check the spelling and capital letters, and make sure you created it on an earlier line. Text needs quotes.";
      break;
    }
    case "TypeError":
      if (/can only concatenate str|must be str, not|unsupported operand type\(s\) for \+/.test(m)) body = "You tried to join text and a number with +.", tip = 'Turn the number into text with str(5), or use an f-string like f"Age: {age}".';
      else if (/unsupported operand/.test(m)) body = "Python cannot do that maths on these two kinds of values.", tip = "input() always gives text. Wrap it in int() or float() to get a number.";
      else if (/not callable/.test(m)) body = "You used ( ) after something that is not a function.", tip = "Check for a variable that has the same name as a function.";
      else if (/positional argument/.test(m)) body = "A function was given the wrong number of things.", tip = "Compare the call with the def line. Count the inputs each one expects.";
      else if (/not subscriptable/.test(m)) body = "You used [ ] on something that is not a list, text or dictionary.";
      else body = "Python cannot use these values together.";
      break;
    case "ValueError":
      if (/invalid literal for int|could not convert string to float/.test(m)) body = "You tried to turn text into a number, but it is not a number.", tip = "Check what was typed. int(\"hello\") fails, int(\"12\") works. The Input box is one answer per line.";
      else body = "The value is the right kind, but not an allowed one.";
      break;
    case "ZeroDivisionError":
      body = "You divided by zero, which is not allowed.";
      tip = "Check the number on the right side of / or %.";
      break;
    case "IndexError":
      body = "You asked for an item position that does not exist.";
      tip = "Lists start at 0, so a list of 3 items has positions 0, 1 and 2.";
      break;
    case "KeyError":
      body = `The dictionary has no key ${m.replace(/^KeyError:\s*/, "")}.`;
      tip = "Check the spelling of the key, or use .get(key) to avoid the error.";
      break;
    case "AttributeError":
      body = "That kind of value does not have that attribute or method.";
      tip = "Check the spelling, and what type the value is. Text and lists have different methods.";
      break;
    case "ModuleNotFoundError":
    case "ImportError":
      body = "The Playground cannot find that module.";
      tip = "Python's built-in modules work offline, like math, random, datetime and json. Extra packages are not included.";
      break;
    case "EOFError":
      body = "Your code asked for input(), but there was nothing left to read.";
      tip = "Open the Input box and type your answers, one per line, in the order they are asked.";
      break;
    case "RecursionError":
      body = "A function kept calling itself and never stopped.";
      tip = "Every function that calls itself needs a case where it stops.";
      break;
    case "Timeout":
      body = "Your program ran for 30 seconds, so I stopped it.";
      tip = "A loop might never end. A while loop needs something inside that eventually makes it stop, or a break.";
      break;
    case "BootError":
      body = "Python could not start on this device.";
      tip = "Close the app and open it again. If it keeps happening, tell Mahi902.";
      break;
  }

  const title = err.type === "Timeout" ? "Stopped" : err.line ? `Oops, line ${err.line}` : "Oops";
  return { title, body, tip, line: err.line, lineText, raw: err.last };
}
