// S2 copy (STORYBOARD.md §4): one DOM block per stop, in a fixed band under the watch.
// ?record shows title + short fact; visitors see number + title + sentence.
// S3 copy (§5): "Slim profile", the same in both modes, centred on y 30%.
// Opacity and the 8 px rise come from the rig on GSAP's ticker, never from React state.
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { S2, S3 } from './storyboard.js';

export function CopyBlocks({ rig, isRecordMode }) {
  const blocks = useRef([]);
  const profile = useRef(null);

  useEffect(() => {
    const elements = blocks.current;
    const update = () => {
      rig.copy.forEach(({ opacity, y }, i) => {
        const element = elements[i];
        if (!element) return;
        element.style.opacity = String(opacity);
        element.style.setProperty('--rise', String(y));
      });
      if (profile.current) {
        profile.current.style.opacity = String(rig.profileCopy.opacity);
        profile.current.style.setProperty('--rise', String(rig.profileCopy.y));
      }
    };
    gsap.ticker.add(update);
    update();
    const dom = Object.fromEntries(elements.map((element, i) => [`copy${i + 1}`, element]));
    window.__aaron?.register({ dom: { ...dom, profileCopy: profile.current } });
    return () => gsap.ticker.remove(update);
  }, [rig, isRecordMode]);

  return (
    <div className={`landing-copy ${isRecordMode ? 'is-record' : 'is-visitor'}`}>
      {S2.copy.map((copy, i) => (
        <section
          key={copy.title}
          className="landing-copy-block"
          ref={(element) => (blocks.current[i] = element)}
        >
          {/* v2.2: visitors see the number on the title row, so three sentence lines still fit. */}
          <div className="landing-copy-heading">
            {!isRecordMode && <p className="landing-copy-number">{copy.number}</p>}
            <h2 className="landing-copy-title">{copy.title}</h2>
          </div>
          <p className="landing-copy-text">{isRecordMode ? copy.fact : copy.sentence}</p>
        </section>
      ))}
      <section className="landing-copy-block landing-profile" ref={profile}>
        <h2 className="landing-copy-title">{S3.copy.title}</h2>
        <p className="landing-copy-text">{S3.copy.fact}</p>
      </section>
    </div>
  );
}
