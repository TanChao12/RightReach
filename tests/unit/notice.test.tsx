import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { renewalNotice } from "../../src/domain/fixtures/renewal";
import { NoticeSheet } from "../../src/ui/NoticeSheet";

describe("bundled renewal notice", () => {
  it("has stable provenance and immutable source text", () => {
    expect(renewalNotice.sourceId).toBe(
      "synthetic.community-support.renewal.v1",
    );
    expect(renewalNotice.kind).toBe("synthetic");
    expect(Object.isFrozen(renewalNotice)).toBe(true);
  });

  it("renders markup in notice text literally", () => {
    const text = "<em>synthetic example</em>";
    const html = renderToStaticMarkup(
      <NoticeSheet notice={{ ...renewalNotice, text }} />,
    );
    expect(html).toContain("&lt;em&gt;synthetic example&lt;/em&gt;");
    expect(html).not.toContain(text);
  });
});
