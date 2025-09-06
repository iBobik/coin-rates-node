export default function formatText(text: string, data: { from: string; to: string; FROM: string; TO: string; }): string {
  const { from, to, FROM, TO } = data;
  text = text.replace(`{{from}}`, from);
  text = text.replace(`{{to}}`, to);
  text = text.replace(`{{FROM}}`, FROM);
  text = text.replace(`{{TO}}`, TO);
  return text;
}
