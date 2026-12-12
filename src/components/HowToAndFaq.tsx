import { ChevronDown } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { FaqItem, HowToStep } from '../data/tools';
import { ScrollReveal } from './MotionPrimitives';

export function HowToSection({
  title,
  steps,
}: {
  title: string;
  steps: [HowToStep, HowToStep, HowToStep];
}) {
  return (
    <ScrollReveal>
      <section aria-labelledby="howto-heading" className="mt-14">
        <h2
          id="howto-heading"
          className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-100"
        >
          {title}
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-xl border border-slate-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                0{index + 1}. Step
              </div>
              <h3 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-zinc-100">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                {step.description}
              </p>
            </motion.div>
          ))}
        </div>
      </section>
    </ScrollReveal>
  );
}

export function FaqSection({
  title = 'Frequently Asked Questions',
  faqs,
}: {
  title?: string;
  faqs: FaqItem[];
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <ScrollReveal>
      <section aria-labelledby="faq-heading" className="mt-14">
        <h2
          id="faq-heading"
          className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-100"
        >
          {title}
        </h2>
        <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:hover:bg-zinc-800/50"
                >
                  <span className="font-display text-base font-semibold text-slate-900 dark:text-zinc-100">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 dark:text-zinc-400 ${
                      isOpen ? 'rotate-180 text-indigo-600 dark:text-indigo-400' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </ScrollReveal>
  );
}
