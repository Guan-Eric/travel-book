import assert from "node:assert/strict";

function supportScore(votes) {
  return votes.reduce(
    (score, vote) =>
      vote.value === "love" || vote.value === "up" ? score + 1 : score,
    0
  );
}

function sortBlocksByTime(blocks) {
  const minutes = (block) => {
    if (!block.time) return Number.MAX_SAFE_INTEGER;
    const [h, m] = block.time.split(":").map(Number);
    return (h ?? 0) * 60 + (m ?? 0);
  };
  return blocks
    .slice()
    .sort((a, b) => minutes(a) - minutes(b) || a.order - b.order);
}

function normalizeHttpUrl(value) {
  if (!value?.trim()) return null;
  const trimmed = value.trim();
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const url = new URL(withProtocol);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

assert.equal(supportScore([{ value: "up" }, { value: "love" }, { value: "down" }]), 2);
assert.deepEqual(
  sortBlocksByTime([
    { id: "c", order: 0, time: "18:00" },
    { id: "a", order: 1 },
    { id: "b", order: 2, time: "09:30" },
  ]).map((item) => item.id),
  ["b", "c", "a"]
);
assert.equal(normalizeHttpUrl("example.com"), "https://example.com/");
assert.equal(normalizeHttpUrl("ftp://bad"), null);

console.log("verify-helpers: ok");
