'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import katex from 'katex';
import FunctionPlot from './FunctionPlot';

/**
 * @typedef {Object} TutorialStep
 * @property {string} id
 * @property {string} title
 * @property {string} badge
 * @property {string} latex
 * @property {string} explanation
 * @property {string} takeaway
 * @property {{ fn: string, x: number, h: number, methods: import('@/lib/contracts').MethodId[], height: number }} demoConfig
 */

/** @type {readonly TutorialStep[]} */
const TUTORIAL_STEPS = [
  {
    id: 'forward',
    title: '1. Forward Difference',
    badge: 'O(h)',
    latex:
      "f'(x_0) \\approx \\frac{f(x_0 + h) - f(x_0)}{h} \\quad \\text{with error } O(h)",
    explanation:
      'Uses the current point x0 and one step ahead (x0 + h) to form a secant line. Because it looks only forward, the truncation error shrinks linearly with h.',
    takeaway:
      'Halving h roughly cuts the error in half. Useful at left domain boundaries where x0 - h is unavailable.',
    demoConfig: {
      fn: 'sin(x)',
      x: 0.8,
      h: 0.6,
      methods: ['forward'],
      height: 300,
    },
  },
  {
    id: 'backward',
    title: '2. Backward Difference',
    badge: 'O(h)',
    latex:
      "f'(x_0) \\approx \\frac{f(x_0) - f(x_0 - h)}{h} \\quad \\text{with error } O(h)",
    explanation:
      'Uses x0 and one step behind (x0 - h). Like the forward difference, it is first-order accurate O(h), but its secant leans to the left of x0.',
    takeaway:
      'Ideal at right domain boundaries or in causal/real-time systems where future samples f(x0 + h) are not yet known.',
    demoConfig: {
      fn: '0.3 * x^2 + sin(x)',
      x: 1.0,
      h: 0.6,
      methods: ['backward'],
      height: 300,
    },
  },
  {
    id: 'central',
    title: '3. Central Difference',
    badge: 'O(h²)',
    latex:
      "f'(x_0) \\approx \\frac{f(x_0 + h) - f(x_0 - h)}{2h} \\quad \\text{with error } O(h^2)",
    explanation:
      'Samples symmetrically at x0 - h and x0 + h. By Taylor series symmetry, the O(h) error terms cancel out completely, leaving second-order O(h²) accuracy.',
    takeaway:
      'Halving h reduces the truncation error by a factor of 4. Usually the best two-point choice for interior points.',
    demoConfig: {
      fn: 'sin(x)',
      x: 1.0,
      h: 0.7,
      methods: ['central', 'forward'],
      height: 300,
    },
  },
  {
    id: 'divided',
    title: '4. Newton Divided Differences',
    badge: '1st & 2nd',
    latex:
      "P_2'(x_0) = f[x_0, x_1] + f[x_0, x_1, x_2](x_0 - x_1), \\quad x_k = x_0 + kh",
    explanation:
      '1st divided difference (div1) fits a secant line through two nodes, while 2nd divided difference (div2) fits a quadratic parabola P2(x) through three nodes (x0, x0 + h, x0 + 2h) to capture curvature.',
    takeaway:
      'Because div2 accounts for curvature, it achieves O(h²) accuracy using only forward-side nodes.',
    demoConfig: {
      fn: '0.25 * x^3 - x',
      x: 0.5,
      h: 0.5,
      methods: ['div1', 'div2'],
      height: 300,
    },
  },
];

const PITFALLS = [
  {
    title: 'Step size h too small (Round-off)',
    summary:
      'When h drops below ~1e-6 (for O(h²)) or ~1e-8 (for O(h)), f(x0 + h) and f(x0) become nearly identical in IEEE-754 double precision. Subtracting them cancels significant digits, and dividing by tiny h amplifies machine epsilon (~2.2e-16).',
    exampleLabel: 'Try sin(x) with h = 1e-8',
    href: '/?fn=sin(x)&x=1&h=1e-8&methods=forward,central',
  },
  {
    title: 'Discontinuities & singularities',
    summary:
      'Finite-difference formulas assume f(x) is smooth near x0. At a corner (e.g., abs(x) at x = 0) or a pole (e.g., 1/x at x = 0), forward, backward, and central stencils disagree wildly or fail with division by zero.',
    exampleLabel: 'Try abs(x) at x0 = 0',
    href: '/?fn=abs(x)&x=0&h=0.1&methods=forward,backward,central',
  },
  {
    title: 'Noisy or high-frequency functions',
    summary:
      'Measurement noise or high-frequency oscillations of amplitude ε introduce an error proportional to ε / h. Shrinking h magnifies noise rapidly—requiring larger h or smoothing before differentiating.',
    exampleLabel: 'Try sin(x) + 0.02*sin(80*x)',
    href: '/?fn=sin(x)%20%2B%200.02*sin(80*x)&x=1&h=0.05&methods=forward,central',
  },
];

/**
 * Interactive Tutorial walkthrough with KaTeX formulas, embedded local-state
 * FunctionPlot demos, and a Common Pitfalls reference section.
 * @returns {import('react').JSX.Element}
 */
export default function TutorialWalkthrough() {
  const [stepIndex, setStepIndex] = useState(0);
  const currentStep = TUTORIAL_STEPS[stepIndex];

  const formulaHtml = useMemo(
    () =>
      katex.renderToString(currentStep.latex, {
        throwOnError: false,
        displayMode: true,
      }),
    [currentStep.latex]
  );

  return (
    <div className="space-y-8">
      {/* Intro */}
      <section className="rounded-xl border border-border-subtle bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-primary">
          Numerical Differentiation Tutorial
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-secondary">
          Explore how finite-difference and Newton divided-difference stencils
          approximate <span className="font-mono">f&prime;(x₀)</span>. Adjust
          the step size <span className="font-mono">h</span> inside each step
          to see how secant lines and parabolas converge toward the true
          tangent.
        </p>

        {/* Step selector pills */}
        <div
          role="tablist"
          aria-label="Tutorial steps"
          className="mt-5 flex flex-wrap gap-2"
        >
          {TUTORIAL_STEPS.map((step, idx) => {
            const active = idx === stepIndex;
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStepIndex(idx)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  active
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-border-subtle bg-elevated text-secondary hover:bg-muted-bg hover:text-primary'
                }`}
              >
                <span>{step.title}</span>
                <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted">
                  {step.badge}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Step Card + Embedded Demo */}
      <section className="grid gap-6 lg:grid-cols-[380px_1fr] lg:items-start">
        <div className="space-y-4 rounded-xl border border-border-subtle bg-surface p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-primary">
              {currentStep.title}
            </h2>
            <span className="rounded-md bg-elevated px-2 py-0.5 font-mono text-xs text-muted">
              {currentStep.badge}
            </span>
          </div>

          <div
            className="overflow-x-auto rounded-lg border border-border-subtle bg-canvas px-3 py-3 text-primary"
            dangerouslySetInnerHTML={{ __html: formulaHtml }}
          />

          <p className="text-sm leading-relaxed text-secondary">
            {currentStep.explanation}
          </p>

          <div className="rounded-lg border border-border-subtle bg-elevated p-3 text-xs text-secondary">
            <strong className="font-semibold text-primary">Key takeaway:</strong>{' '}
            {currentStep.takeaway}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              className="rounded-lg border border-border-strong bg-elevated px-3 py-1.5 text-xs font-medium text-primary hover:bg-muted-bg disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Previous
            </button>

            <span className="font-mono text-xs text-muted">
              Step {stepIndex + 1} / {TUTORIAL_STEPS.length}
            </span>

            <button
              type="button"
              disabled={stepIndex === TUTORIAL_STEPS.length - 1}
              onClick={() =>
                setStepIndex((i) => Math.min(TUTORIAL_STEPS.length - 1, i + 1))
              }
              className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white dark:text-slate-950 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Next
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface p-5 shadow-sm">
          <FunctionPlot
            key={currentStep.id}
            demoConfig={currentStep.demoConfig}
          />
        </div>
      </section>

      {/* Common Pitfalls */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-primary">
            Common Pitfalls
          </h2>
          <p className="mt-1 text-sm text-secondary">
            Watch out for these three failure modes when choosing{' '}
            <span className="font-mono">h</span> and interpreting numerical
            derivatives.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {PITFALLS.map((pitfall) => (
            <article
              key={pitfall.title}
              className="flex flex-col justify-between rounded-xl border border-border-subtle bg-surface p-5 shadow-sm"
            >
              <div>
                <h3 className="text-base font-semibold text-primary">
                  {pitfall.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-secondary">
                  {pitfall.summary}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-border-subtle">
                <Link
                  href={pitfall.href}
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                >
                  {pitfall.exampleLabel} &rarr;
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
