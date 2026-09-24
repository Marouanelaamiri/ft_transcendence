export function getCaretCoordinates(
  element: HTMLTextAreaElement,
  position: number
): { x: number; y: number } {
  const div = document.createElement('div');
  const computed = window.getComputedStyle(element);

  const properties = [
    'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 
    'letterSpacing', 'wordSpacing', 'padding', 'border', 
    'boxSizing', 'whiteSpace', 'wordBreak'
  ];
  
  properties.forEach(prop => {
    div.style[prop as any] = computed[prop as any];
  });

  const rect = element.getBoundingClientRect();
  div.style.width = `${rect.width}px`;

  div.style.position = 'absolute';
  div.style.visibility = 'hidden';
  div.style.pointerEvents = 'none';

  div.textContent = element.value.substring(0, position);

  const span = document.createElement('span');
  span.textContent = element.value.substring(position) || '.'; 
  div.appendChild(span);
  document.body.appendChild(div);

  // Apply the scroll offset fix here:
  const coordinates = { 
    x: span.offsetLeft - element.scrollLeft, 
    y: span.offsetTop - element.scrollTop 
  };
  
  document.body.removeChild(div);
  return coordinates;
}