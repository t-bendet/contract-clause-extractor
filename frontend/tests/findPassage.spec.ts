import { expect, test } from "@playwright/test";
import { findPassage } from "../src/findPassage";

test("a missing quote returns no passage, even for a near match", () => {
  expect(findPassage("Notice is due in 30 days.", "Notice is due in 60 days.")).toBeNull();
});

test("a wrapped duplicate makes even an exact match ambiguous", () => {
  const source = "Notice is due.\n\nNotice\n  is due.";
  expect(findPassage(source, "Notice is due.")).toBeNull();
});

test("overlapping occurrences are ambiguous", () => {
  expect(findPassage("very very very", "very very")).toBeNull();
});

test("a unique quote returns offsets into the original wrapped text", () => {
  expect(findPassage("1. Pay\n  now.", "Pay now.")).toEqual({ start: 3, end: 13 });
});
