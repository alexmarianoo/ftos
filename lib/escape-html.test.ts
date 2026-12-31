import { describe, expect, it } from "vitest";
import { escapeHtml } from "@/lib/format";

describe("escapeHtml", () => {
  it("turns markup in names into text", () => {
    expect(escapeHtml(`<img src=x onerror=alert(1)> & "Club"`)).toBe(
      "&lt;img src=x onerror=alert(1)&gt; &amp; &quot;Club&quot;",
    );
  });
});
