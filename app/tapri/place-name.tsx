import { DASHES } from "@/lib/ink-line";
import css from "./place-name.module.css";

/** Where you have just walked into, lettered in the bottom left corner. It writes itself, waits, and fades. */
export default function PlaceName({ name, visit, hidden }: { name: string | null; visit?: number; hidden: boolean }) {
  return (
    <div aria-live="polite" className={`${css.corner} ${hidden ? "opacity-0" : ""}`}>
      {name && (
        <p key={visit} className={css.name}>
          {name}
          <svg viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden>
            <path d="M4 7q46-6 92-2t100-1" stroke="#3a1f33" strokeWidth="9" />
            <path d="M4 7q46-6 92-2t100-1" stroke="#f8cc5c" strokeWidth="4" strokeDasharray={DASHES} />
          </svg>
        </p>
      )}
    </div>
  );
}
