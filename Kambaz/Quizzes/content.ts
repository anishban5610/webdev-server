// The editor only emits these formatting tags. Attributes and other markup are discarded.
export function richText(input: string) {
  return input.replace(/<!--[\s\S]*?-->|<[^>]*>|[<>]/g, (token) => {
    if (/^<\/?(?:b|strong|i|em|u|div|p|ul|ol|li|blockquote)>$/i.test(token)) return token;
    if (/^<br\s*\/?>$/i.test(token)) return "<br>";
    if (token === "<") return "&lt;";
    if (token === ">") return "&gt;";
    return "";
  });
}

export function shuffle<T>(values: T[]) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}
