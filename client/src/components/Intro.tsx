import { useEffect, useState } from 'react';
import { sfx } from '../lib/sfx';
import { remainingSeconds } from './Countdown';

/** Màn đếm ngược 3-2-1 trước câu đầu tiên */
export function Intro({ endsAt, offset }: { endsAt: number; offset: number }) {
  const [sec, setSec] = useState(() => remainingSeconds(endsAt, offset));

  useEffect(() => {
    let prev = -1;
    const id = setInterval(() => {
      const s = remainingSeconds(endsAt, offset);
      if (s !== prev) sfx.count();
      prev = s;
      setSec(s);
    }, 100);
    return () => clearInterval(id);
  }, [endsAt, offset]);

  const text = sec > 1 ? String(sec - 1) : 'GO!';
  return (
    <section className="intro">
      <p className="intro-sub">Khởi động não… 🧠💨</p>
      <div key={text} className="intro-num">{text}</div>
    </section>
  );
}
