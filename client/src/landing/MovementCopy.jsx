// S5 text (STORYBOARD.md §7): the title, the beat-rate counter with its unit line, and (visitors
// only, never in ?record) the spec line. Opacity, rise and the counter's value come from the rig on
// GSAP's ticker, never from React state.
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { S5 } from './storyboard.js';

const formatCount = (value) => Math.round(value).toLocaleString('en-US');

export function MovementCopy({ rig, isRecordMode, isStill }) {
  const title = useRef(null);
  const counter = useRef(null);
  const number = useRef(null);
  const spec = useRef(null);

  useEffect(() => {
    const text = rig.movementText;
    let shown = null;
    const show = (element, { opacity, y }) => {
      if (!element) return;
      element.style.opacity = String(opacity);
      element.style.setProperty('--rise', String(y));
    };
    const update = () => {
      show(title.current, text.title);
      show(counter.current, text.counter);
      show(spec.current, text.spec);
      // Reduced motion shows still poses, so the counter shows its end value, not a frozen count.
      const label = formatCount(isStill ? S5.counter.value : text.counter.value);
      if (label !== shown && number.current) {
        number.current.textContent = label;
        shown = label;
      }
    };
    gsap.ticker.add(update);
    update();
    window.__aaron?.register({
      dom: {
        movementTitle: title.current,
        // The block (number + unit) carries the opacity; its children always read 1.
        movementCounter: counter.current,
        ...(spec.current && { movementSpec: spec.current }),
      },
    });
    return () => gsap.ticker.remove(update);
  }, [rig, isStill, isRecordMode]);

  const [firstLine, secondLine] = S5.title.lines;
  return (
    <div className="landing-movement">
      <h2 className="landing-movement-title" ref={title}>
        {firstLine}
        <br />
        {secondLine}
      </h2>
      <div className="landing-movement-counter" ref={counter}>
        <p className="landing-movement-number" ref={number}>
          0
        </p>
        <p className="landing-movement-unit">{S5.counter.unit}</p>
      </div>
      {!isRecordMode && (
        <p className="landing-movement-spec" ref={spec}>
          {S5.spec.text}
        </p>
      )}
    </div>
  );
}
