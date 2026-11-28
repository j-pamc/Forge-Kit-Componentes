/**
 * A small, safe JSX subset parser for the documentation playground.
 * It understands elements, strings, numbers, booleans, null, arrays, objects,
 * and JSX inside braces. Identifiers and functions become `undefined`; nothing
 * is evaluated. Unknown tags and dangerouslySetInnerHTML are rejected.
 */

export interface MiniElement {
  type: 'element';
  tag: string;
  props: Record<string, MiniValue>;
  children: MiniNode[];
}

export interface MiniText {
  type: 'text';
  value: string;
}

export type MiniNode = MiniElement | MiniText;
export type MiniValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | MiniValue[]
  | { [key: string]: MiniValue }
  | MiniElement;

class Parser {
  private index = 0;

  constructor(private readonly source: string) {}

  parse(): MiniNode[] {
    const nodes: MiniNode[] = [];
    this.whitespace();
    while (this.index < this.source.length) {
      if (this.peek() === '<') nodes.push(this.element());
      else {
        const text = this.text();
        if (text.trim()) nodes.push({ type: 'text', value: text.trim() });
      }
      this.whitespace();
    }
    return nodes;
  }

  private fail(message: string): never {
    throw new Error(`${message} (at ${this.index})`);
  }

  private peek(): string {
    return this.source[this.index] ?? '';
  }

  private whitespace() {
    while (/\s/.test(this.peek())) this.index++;
  }

  private eat(char: string) {
    if (this.peek() !== char) this.fail(`Expected "${char}"`);
    this.index++;
  }

  private text(): string {
    const start = this.index;
    while (this.index < this.source.length && this.peek() !== '<') this.index++;
    return this.source.slice(start, this.index);
  }

  private name(): string {
    const match = /^[A-Za-z][A-Za-z0-9._-]*/.exec(this.source.slice(this.index));
    if (!match) this.fail('Expected a name');
    this.index += match[0].length;
    return match[0];
  }

  private element(): MiniElement {
    this.eat('<');
    if (this.peek() === '/') this.fail('Unexpected closing tag');
    const tag = this.name();
    const props: Record<string, MiniValue> = {};

    while (true) {
      this.whitespace();
      if (this.source.startsWith('/>', this.index)) {
        this.index += 2;
        return { type: 'element', tag, props, children: [] };
      }
      if (this.peek() === '>') {
        this.index++;
        break;
      }
      if (this.peek() === '{') {
        this.index++;
        this.skipBalanced('{', '}');
        continue;
      }
      const key = this.name();
      this.whitespace();
      let value: MiniValue = true;
      if (this.peek() === '=') {
        this.index++;
        this.whitespace();
        value = this.attributeValue();
      }
      if (key === 'dangerouslySetInnerHTML') this.fail('Not allowed');
      props[key] = value;
    }

    const children: MiniNode[] = [];
    while (true) {
      if (this.index >= this.source.length) this.fail(`Missing </${tag}>`);
      if (this.source.startsWith('</', this.index)) {
        this.index += 2;
        const closing = this.name();
        this.whitespace();
        this.eat('>');
        if (closing !== tag) this.fail(`Expected </${tag}>, found </${closing}>`);
        return { type: 'element', tag, props, children };
      }
      if (this.peek() === '<') children.push(this.element());
      else {
        const text = this.text();
        if (text.trim()) children.push({ type: 'text', value: text.trim() });
      }
      this.whitespace();
    }
  }

  private attributeValue(): MiniValue {
    const char = this.peek();
    if (char === '"' || char === "'") return this.string(char);
    if (char === '{') return this.braced();
    this.fail('Invalid attribute value');
  }

  private string(quote: string): string {
    this.index++;
    let value = '';
    while (this.index < this.source.length && this.peek() !== quote) {
      if (this.peek() === '\\') {
        this.index++;
        value += this.peek();
        this.index++;
      } else {
        value += this.peek();
        this.index++;
      }
    }
    this.eat(quote);
    return value;
  }

  private braced(): MiniValue {
    this.eat('{');
    this.whitespace();
    const value = this.value();
    this.whitespace();
    this.eat('}');
    return value;
  }

  private value(): MiniValue {
    this.whitespace();
    const char = this.peek();
    if (char === '<') return this.element();
    if (char === '[') return this.array();
    if (char === '{') return this.object();
    if (char === '"' || char === "'") return this.string(char);
    if (this.source.startsWith('true', this.index)) {
      this.index += 4;
      return true;
    }
    if (this.source.startsWith('false', this.index)) {
      this.index += 5;
      return false;
    }
    if (this.source.startsWith('null', this.index)) {
      this.index += 4;
      return null;
    }
    const number = /^-?\d+(\.\d+)?/.exec(this.source.slice(this.index));
    if (number) {
      this.index += number[0].length;
      return Number(number[0]);
    }
    return this.opaque();
  }

  private array(): MiniValue[] {
    this.eat('[');
    const values: MiniValue[] = [];
    this.whitespace();
    if (this.peek() === ']') {
      this.index++;
      return values;
    }
    while (true) {
      values.push(this.value());
      this.whitespace();
      if (this.peek() === ',') {
        this.index++;
        this.whitespace();
        if (this.peek() === ']') {
          this.index++;
          return values;
        }
        continue;
      }
      if (this.peek() === ']') {
        this.index++;
        return values;
      }
      this.fail('Expected "," or "]"');
    }
  }

  private object(): { [key: string]: MiniValue } {
    this.eat('{');
    const value: { [key: string]: MiniValue } = {};
    this.whitespace();
    if (this.peek() === '}') {
      this.index++;
      return value;
    }
    while (true) {
      this.whitespace();
      const key =
        this.peek() === '"' || this.peek() === "'" ? this.string(this.peek()) : this.name();
      this.whitespace();
      this.eat(':');
      const item = this.value();
      if (key !== 'dangerouslySetInnerHTML') value[key] = item;
      this.whitespace();
      if (this.peek() === ',') {
        this.index++;
        this.whitespace();
        if (this.peek() === '}') {
          this.index++;
          return value;
        }
        continue;
      }
      if (this.peek() === '}') {
        this.index++;
        return value;
      }
      this.fail('Expected "," or "}"');
    }
  }

  /** Consumes an expression we cannot represent (identifiers, arrows, calls). */
  private opaque(): undefined {
    let depth = 0;
    while (this.index < this.source.length) {
      const char = this.peek();
      if (char === '"' || char === "'") {
        this.string(char);
        continue;
      }
      if (char === '(' || char === '[' || char === '{') depth++;
      else if (char === ')' || char === ']' || char === '}') {
        if (depth === 0) return undefined;
        depth--;
      } else if (char === ',' && depth === 0) {
        return undefined;
      }
      this.index++;
    }
    return undefined;
  }

  private skipBalanced(open: string, close: string) {
    let depth = 1;
    while (this.index < this.source.length && depth > 0) {
      const char = this.peek();
      if (char === '"' || char === "'") {
        this.string(char);
        continue;
      }
      if (char === open) depth++;
      else if (char === close) depth--;
      this.index++;
    }
  }
}

export function parseMiniJSX(source: string): MiniNode[] {
  return new Parser(source).parse();
}
