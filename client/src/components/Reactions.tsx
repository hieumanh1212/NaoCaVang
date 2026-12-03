import { REACTIONS } from '../../../shared/protocol';
import type { FlyingEmoji } from '../lib/useGame';

interface Props {
  flying: FlyingEmoji[];
  onReact: (emoji: string) => void;
  onDone: (id: number) => void;
}

/** Thanh ném emoji + lớp emoji bay lên */
export function Reactions({ flying, onReact, onDone }: Props) {
  return (
    <>
      <div className="fly-layer" aria-hidden>
        {flying.map((f) => (
          <span key={f.id} className="fly" style={{ left: `${f.x}%` }} onAnimationEnd={() => onDone(f.id)}>
            {f.emoji}
            <small>{f.avatar}</small>
          </span>
        ))}
      </div>
      <nav className="react-bar" aria-label="Ném emoji">
        {REACTIONS.map((e) => (
          <button key={e} onClick={() => onReact(e)} title="Ném vào màn hình đối thủ">{e}</button>
        ))}
      </nav>
    </>
  );
}
