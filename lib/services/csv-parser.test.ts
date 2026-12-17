import { describe, expect, it } from "vitest";

import { parseCsvText } from "./csv-parser";

describe("parseCsvText", () => {
  it("returns empty headers/rows for empty text", () => {
    expect(parseCsvText("")).toEqual({ headers: [], rows: [] });
  });

  it("trims headers and splits rows", () => {
    expect(parseCsvText(" a , b \n1,2\n3,4")).toEqual({
      headers: ["a", "b"],
      rows: [["1", "2"], ["3", "4"]],
    });
  });

  it("handles CRLF line endings", () => {
    expect(parseCsvText("a,b\r\n1,2\r\n").rows).toEqual([["1", "2"]]);
  });

  it("keeps commas and newlines inside quotes", () => {
    const { rows } = parseCsvText('a,b\n"x, y","l1\nl2"\n');
    expect(rows).toEqual([["x, y", "l1\nl2"]]);
  });

  it("unescapes doubled quotes", () => {
    expect(parseCsvText('a\n"he said ""hi"""\n').rows).toEqual([['he said "hi"']]);
  });

  it("keeps an unterminated quoted field as-is", () => {
    expect(parseCsvText('a,b\n1,"abc').rows).toEqual([["1", "abc"]]);
  });
});
