export interface ParsedJetBrainsMcpConfig {
  mcpServers: Record<string, Record<string, unknown>>;
}

interface XmlNode {
  tag: string;
  attrs: Record<string, string>;
  children: XmlNode[];
  text: string;
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function decodeXmlEntities(input: string): string {
  return input.replace(/&([^;\s]*)(;?)/g, (_match, entity: string, semi: string) => {
    if (!semi) {
      throw new Error(`Unterminated XML entity reference: &${entity}`);
    }
    switch (entity) {
      case 'amp':
        return '&';
      case 'lt':
        return '<';
      case 'gt':
        return '>';
      case 'quot':
        return '"';
      case 'apos':
        return "'";
      default: {
        if (!/^#(?:x[0-9a-fA-F]+|[0-9]+)$/.test(entity)) {
          throw new Error(`Invalid or undeclared XML entity: &${entity};`);
        }
        const isHex = entity.startsWith('#x');
        const codePoint = Number.parseInt(isHex ? entity.slice(2) : entity.slice(1), isHex ? 16 : 10);
        const isValidXmlChar =
          codePoint === 0x09 ||
          codePoint === 0x0a ||
          codePoint === 0x0d ||
          (codePoint >= 0x20 && codePoint <= 0xd7ff) ||
          (codePoint >= 0xe000 && codePoint <= 0xfffd) ||
          (codePoint >= 0x10000 && codePoint <= 0x10ffff);
        if (!Number.isFinite(codePoint) || !isValidXmlChar) {
          throw new Error(`Invalid XML character entity: &${entity};`);
        }
        return String.fromCodePoint(codePoint);
      }
    }
  });
}

function isWhitespace(ch: string): boolean {
  return ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n';
}

function isNameChar(ch: string): boolean {
  return /[A-Za-z0-9_.:-]/.test(ch);
}

function parseXmlDocument(xml: string): XmlNode {
  let pos = 0;
  const len = xml.length;

  function skipWhitespace(): void {
    while (pos < len && isWhitespace(xml[pos] ?? '')) pos++;
  }

  function skipComment(): void {
    const end = xml.indexOf('-->', pos + 4);
    if (end === -1) throw new Error('Unclosed XML comment');
    pos = end + 3;
  }

  function skipProcessingInstruction(): void {
    const end = xml.indexOf('?>', pos + 2);
    if (end === -1) throw new Error('Unclosed XML processing instruction');
    pos = end + 2;
  }

  function readName(): string {
    const start = pos;
    while (pos < len && isNameChar(xml[pos] ?? '')) pos++;
    if (pos === start) throw new Error(`Expected XML name at position ${pos}`);
    return xml.slice(start, pos);
  }

  function readQuotedValue(): string {
    const quote = xml[pos];
    if (quote !== '"' && quote !== "'") {
      throw new Error(`Expected quoted attribute value at position ${pos}`);
    }
    pos++;
    const start = pos;
    const end = xml.indexOf(quote, start);
    if (end === -1) throw new Error(`Unclosed attribute value at position ${start}`);
    const rawValue = xml.slice(start, end);
    if (rawValue.includes('<')) {
      throw new Error(`Unescaped '<' in attribute value at position ${start}`);
    }
    pos = end + 1;
    return decodeXmlEntities(rawValue);
  }

  function parseAttributes(): { attrs: Record<string, string>; selfClosing: boolean } {
    const attrs: Record<string, string> = Object.create(null);
    const seenNames = new Set<string>();
    let selfClosing = false;

    while (pos < len) {
      skipWhitespace();
      if (pos >= len) throw new Error('Unexpected end of XML inside tag');
      if (xml.startsWith('/>', pos)) {
        selfClosing = true;
        pos += 2;
        return { attrs, selfClosing };
      }
      if (xml[pos] === '>') {
        pos++;
        return { attrs, selfClosing };
      }

      const name = readName();
      if (seenNames.has(name)) {
        throw new Error(`Duplicate XML attribute '${name}'`);
      }
      seenNames.add(name);
      skipWhitespace();
      if (xml[pos] !== '=') {
        throw new Error(`Expected '=' after attribute '${name}' at position ${pos}`);
      }
      pos++;
      skipWhitespace();
      const value = readQuotedValue();
      if (!UNSAFE_KEYS.has(name)) {
        attrs[name] = value;
      }
    }

    throw new Error('Unexpected end of XML while parsing attributes');
  }

  function parseElement(): XmlNode {
    if (xml[pos] !== '<') throw new Error(`Expected '<' at position ${pos}`);
    pos++;
    const tag = readName();
    const { attrs, selfClosing } = parseAttributes();
    const children: XmlNode[] = [];
    const textParts: string[] = [];

    if (selfClosing) {
      return { tag, attrs, children, text: '' };
    }

    while (pos < len) {
      const nextLt = xml.indexOf('<', pos);
      if (nextLt === -1) throw new Error(`Unclosed XML tag <${tag}>`);

      if (nextLt > pos) {
        textParts.push(decodeXmlEntities(xml.slice(pos, nextLt)));
        pos = nextLt;
      }

      if (xml.startsWith('<!--', pos)) {
        skipComment();
      } else if (xml.startsWith('<![CDATA[', pos)) {
        const end = xml.indexOf(']]>', pos + 9);
        if (end === -1) throw new Error('Unclosed CDATA section');
        textParts.push(xml.slice(pos + 9, end));
        pos = end + 3;
      } else if (xml.startsWith('<?', pos)) {
        skipProcessingInstruction();
      } else if (xml.startsWith('</', pos)) {
        pos += 2;
        const closeTag = readName();
        skipWhitespace();
        if (xml[pos] !== '>') {
          throw new Error(`Expected '>' in closing tag </${closeTag}>`);
        }
        pos++;
        if (closeTag !== tag) {
          throw new Error(`Mismatched XML closing tag </${closeTag}> for <${tag}>`);
        }
        return { tag, attrs, children, text: textParts.join('') };
      } else if (xml.startsWith('<!', pos)) {
        throw new Error('Unsupported XML declaration inside element');
      } else {
        children.push(parseElement());
      }
    }

    throw new Error(`Unclosed XML tag <${tag}>`);
  }

  let root: XmlNode | null = null;
  while (pos < len) {
    skipWhitespace();
    if (pos >= len) break;
    if (xml.startsWith('<!--', pos)) {
      skipComment();
    } else if (xml.startsWith('<?', pos)) {
      skipProcessingInstruction();
    } else if (xml.startsWith('<!', pos)) {
      throw new Error('DOCTYPE and DTD declarations are not allowed in XML');
    } else if (xml[pos] === '<') {
      if (root !== null) {
        throw new Error('Multiple root XML elements are not allowed');
      }
      root = parseElement();
    } else {
      throw new Error(`Unexpected text outside root XML element at position ${pos}`);
    }
  }

  if (!root) {
    throw new Error('Empty XML document');
  }
  return root;
}

function findChild(node: XmlNode, tag: string): XmlNode | undefined {
  return node.children.find((child) => child.tag === tag);
}

function extractList(listNode: XmlNode): string[] {
  const out: string[] = [];
  for (const child of listNode.children) {
    if (child.tag === 'option' && typeof child.attrs.value === 'string') {
      out.push(child.attrs.value);
    } else if (child.tag === 'item' || child.tag === 'value') {
      if (typeof child.attrs.value === 'string') {
        out.push(child.attrs.value);
      } else {
        const text = child.text.trim();
        if (text) out.push(text);
      }
    }
  }
  return out;
}

function extractStringMap(mapNode: XmlNode): Record<string, string> {
  const out: Record<string, string> = Object.create(null);
  for (const entry of mapNode.children) {
    if (entry.tag !== 'entry') continue;
    const key = entry.attrs.key;
    if (!key || UNSAFE_KEYS.has(key)) continue;
    if (typeof entry.attrs.value === 'string') {
      out[key] = entry.attrs.value;
    } else {
      const valueNode = findChild(entry, 'value');
      if (valueNode) {
        out[key] = typeof valueNode.attrs.value === 'string' ? valueNode.attrs.value : valueNode.text;
      }
    }
  }
  return out;
}

function parseServerNode(container: XmlNode): { name?: string; entry: Record<string, unknown> } {
  const entry: Record<string, unknown> = Object.create(null);
  let name = container.attrs.name;

  for (const opt of container.children) {
    if (opt.tag !== 'option') continue;
    const optName = opt.attrs.name;
    if (!optName || UNSAFE_KEYS.has(optName)) continue;

    if (optName === 'name' && typeof opt.attrs.value === 'string') {
      name = opt.attrs.value;
      continue;
    }

    const listChild = findChild(opt, 'list');
    const mapChild = findChild(opt, 'map');

    if (listChild) {
      entry[optName] = extractList(listChild);
    } else if (mapChild) {
      entry[optName] = extractStringMap(mapChild);
    } else if (typeof opt.attrs.value === 'string') {
      if (optName === 'enabled' || optName === 'disabled') {
        entry[optName] = opt.attrs.value.toLowerCase() === 'true';
      } else {
        entry[optName] = opt.attrs.value;
      }
    } else if (opt.text.trim()) {
      entry[optName] = opt.text.trim();
    }
  }

  return { name, entry };
}

function unwrapServerContainer(valueNode: XmlNode): XmlNode {
  const first = valueNode.children[0];
  if (valueNode.children.length === 1 && first && first.tag !== 'option') {
    return first;
  }
  return valueNode;
}

function extractServersFromOption(optNode: XmlNode, out: Record<string, Record<string, unknown>>): void {
  const mapNode = findChild(optNode, 'map');
  if (mapNode) {
    for (const entryNode of mapNode.children) {
      if (entryNode.tag !== 'entry') continue;
      const key = entryNode.attrs.key;
      if (!key || UNSAFE_KEYS.has(key)) continue;
      const valueNode = findChild(entryNode, 'value');
      if (!valueNode) continue;
      const container = unwrapServerContainer(valueNode);
      const { entry } = parseServerNode(container);
      out[key] = entry;
    }
  }

  const listNode = findChild(optNode, 'list');
  if (listNode) {
    for (const itemNode of listNode.children) {
      const container = itemNode.tag === 'value' ? unwrapServerContainer(itemNode) : itemNode;
      const { name, entry } = parseServerNode(container);
      if (name && !UNSAFE_KEYS.has(name)) {
        out[name] = entry;
      }
    }
  }
}

export function parseJetBrainsMcpXml(xml: string): ParsedJetBrainsMcpConfig {
  const root = parseXmlDocument(xml);
  const mcpServers: Record<string, Record<string, unknown>> = Object.create(null);

  const components =
    root.tag === 'component'
      ? [root]
      : root.children.filter((child) => child.tag === 'component');

  const mcpComponents = components.filter((c) => /mcp/i.test(c.attrs.name ?? ''));
  const targetComponents = mcpComponents.length > 0 ? mcpComponents : components;

  for (const component of targetComponents) {
    for (const opt of component.children) {
      if (opt.tag !== 'option') continue;
      const optName = (opt.attrs.name ?? '').toLowerCase();
      if (optName === 'servers' || optName === 'mcpservers') {
        extractServersFromOption(opt, mcpServers);
      }
    }
  }

  return { mcpServers };
}
