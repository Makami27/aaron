// S4 labels (STORYBOARD.md §6, v2.5): names only, on the left, each with a 1 px leader to its
// part. React renders them once; the scene (scene/Watch.jsx) moves them every frame from the
// camera projection, and their opacity comes from the rig, never from React state.
import { useEffect } from 'react';
import { S4 } from './storyboard.js';

export function ExplodeLabels({ labels }) {
  useEffect(() => {
    const dom = Object.fromEntries(labels.items.map((item, i) => [`label${i + 1}`, item.text]));
    window.__aaron?.register({ dom });
  }, [labels]);

  const item = (i) => (labels.items[i] ??= { text: null, line: null });
  return (
    <div className="landing-labels" aria-hidden="true">
      <svg className="landing-leaders">
        {S4.labels.map((label, i) => (
          <line key={label.text} ref={(element) => (item(i).line = element)} />
        ))}
      </svg>
      {S4.labels.map((label, i) => (
        <p key={label.text} className="landing-label" ref={(element) => (item(i).text = element)}>
          {label.text}
        </p>
      ))}
    </div>
  );
}
