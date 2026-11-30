import type { SyntheticNotice } from "../domain/notice";

export function NoticeSheet({ notice }: { notice: SyntheticNotice }) {
  return (
    <article className="sheet" aria-labelledby="notice-title">
      <p className="source-label">Fictional notice</p>
      <h2 id="notice-title">{notice.title}</h2>
      <p className="issuer">From the {notice.issuer}</p>
      <details open>
        <summary>Original notice text</summary>
        <p className="notice-text">{notice.text}</p>
      </details>
    </article>
  );
}
