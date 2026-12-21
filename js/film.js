export async function developPrint(url, label, stage, destination) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const print = document.createElement('div');
  print.className = 'ejected-print';
  print.setAttribute('aria-hidden', 'true');
  const frame = document.createElement('span');
  frame.className = 'ejected-print-frame';
  const image = document.createElement('img');
  image.alt = '';
  image.src = url;
  const caption = document.createElement('span');
  caption.className = 'ejected-print-caption';
  caption.textContent = label;
  frame.append(image);
  print.append(frame, caption);
  document.body.append(print);
  try {
    const source = stage.getBoundingClientRect();
    const left = source.left + scrollX + (source.width - print.offsetWidth) * .5;
    const top = source.top + scrollY + source.height * .58;
    print.style.left = `${left}px`;
    print.style.top = `${top}px`;
    image.animate([{filter:'brightness(.025) saturate(.12)'}, {filter:'brightness(.1) saturate(.30)',offset:.23}, {filter:'none'}],
      {duration:1200, fill:'both', easing:'ease-in'});
    await print.animate([
      {transform:'translate(0,30px) scale(.48) rotate(8deg)', opacity:0},
      {transform:'translate(7px,-34px) scale(1.04) rotate(-8deg)', opacity:1, offset:.40},
      {transform:'translate(0,-16px) scale(1) rotate(-5deg)', opacity:1},
    ], {duration:1260, easing:'ease-out', fill:'both'}).finished;
    const target = destination.getBoundingClientRect();
    const scale = Math.min(1, target.width / print.offsetWidth);
    await print.animate([
      {transform:'translate(0,-16px) rotate(-5deg)', opacity:1},
      {transform:`translate(${target.left + scrollX - left}px,${target.top + scrollY - top}px) scale(${scale}) rotate(0)`, opacity:.9},
    ], {duration:485, easing:'cubic-bezier(.36,.02,.48,1)', fill:'both'}).finished;
  } finally {
    print.remove();
  }
}
