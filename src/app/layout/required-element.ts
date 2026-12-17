export function requiredElement<K extends keyof HTMLElementTagNameMap>(
  root: ParentNode,
  selector: K,
): HTMLElementTagNameMap[K];
export function requiredElement(root: ParentNode, selector: 'svg'): SVGSVGElement;
export function requiredElement(root: ParentNode, selector: string): HTMLElement;
export function requiredElement(root: ParentNode, selector: string): Element {
  const element = root.querySelector(selector);
  if (!element) throw new Error('Missing navigation element: ' + selector);
  return element;
}
