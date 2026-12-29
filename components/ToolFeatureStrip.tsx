import { CircleDollarSign, HardDrive, UserRound } from 'lucide-react';

/** Three short facts under the tool. Keep these true: tools work on files in the browser. */
export function ToolFeatureStrip({ route }: { route?: string }) {
  const speech = route === '/speech-to-text-document';
  const items = [
    speech
      ? { title: 'We never get your audio', detail: 'Your browser turns speech into text', Icon: HardDrive }
      : { title: 'Files stay on your device', detail: 'The work happens in your browser', Icon: HardDrive },
    { title: 'No account needed', detail: 'Open the page and start', Icon: UserRound },
    { title: 'Free, with no daily limit', detail: 'Use it as often as you like', Icon: CircleDollarSign },
  ];
  return (
    <ul className="tp-facts" aria-label="Good to know">
      {items.map(({ title, detail, Icon }) => (
        <li key={title}><Icon size={22} aria-hidden="true" /><span><strong>{title}</strong><small>{detail}</small></span></li>
      ))}
    </ul>
  );
}
