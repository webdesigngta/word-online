import { ChevronDown } from 'lucide-react';

/** Questions that open and close. The first one starts open. */
export function FaqList({ items }: { items: readonly { question: string; answer: string }[] }) {
  return (
    <div className="faq">
      {items.map((item, index) => (
        <details key={item.question} open={index === 0}>
          <summary><h3>{item.question}</h3><ChevronDown size={22} aria-hidden="true" /></summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
