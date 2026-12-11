#!/usr/bin/env python3
"""
Grow claims.json for Bluff Professor.

Pipeline: generate candidates -> verify each with web search -> drop duplicates
-> shuffle the new batch -> APPEND to claims.json (append-only keeps past
daily lectures stable).

Usage:
    pip install anthropic
    export ANTHROPIC_API_KEY=...
    python generate_claims.py --per-category 25            # ~275 verified claims
    python generate_claims.py --per-category 25 --category "Medicine and the human body"
"""
import argparse, difflib, json, random, re
import anthropic

MODEL = "claude-sonnet-5-5"
FILE = "claims.json"
CATEGORIES = [
    "Medicine and the human body", "Animals and nature", "History and ancient civilisations",
    "Space and physics", "Language, words and etymology", "Food and drink",
    "Geography and weird borders", "Technology and computing history", "Sport and games",
    "Philosophy, logic and famous thought experiments", "Africa: history, science and culture",
    "Famous people and their strange habits", "Money, economics and business oddities",
]
client = anthropic.Anthropic()


def text_of(resp):
    return "".join(b.text for b in resp.content if getattr(b, "type", "") == "text")


def parse_json(s):
    m = re.search(r"(\[.*\]|\{.*\})", s, re.S)
    return json.loads(m.group(1)) if m else None


def generate(category, n):
    prompt = f"""You write claims for a witty trivia game. Category: {category}.
Write {n} claims: half TRUE (surprising real facts that sound fake) and half FALSE
(plausible-sounding claims that are definitively false: subtle twists or myths that are NOT
common knowledge). Mix difficulty. Every claim must be one sentence, testable, and
unambiguous: no "some say", no contested science, no opinions.
For each give: t (the claim), a (true/false), why (1 to 2 witty-but-accurate sentences giving the
correct fact), d (1 easy, 2 medium, 3 hard).
Return ONLY a JSON array of objects with keys t, a, why, d."""
    r = client.messages.create(model=MODEL, max_tokens=8000, messages=[{"role": "user", "content": prompt}])
    return parse_json(text_of(r)) or []


def verify(c):
    prompt = f"""Fact-check this claim using web search. Be strict.
Claim: {c['t']}
Proposed verdict: {'TRUE' if c['a'] else 'FALSE'}
Reply ONLY with JSON: {{"verdict":"true"|"false"|"unclear","source_url":"...","note":"..."}}
Use "unclear" if reliable sources disagree, the claim is ambiguous, or you cannot find a reliable source."""
    r = client.messages.create(
        model=MODEL, max_tokens=1500,
        tools=[{"type": "web_search_20250305", "name": "web_search", "max_uses": 3}],
        messages=[{"role": "user", "content": prompt}],
    )
    v = parse_json(text_of(r)) or {}
    ok = v.get("verdict") == ("true" if c["a"] else "false") and v.get("source_url")
    return ok, v.get("source_url")


def too_similar(t, existing):
    t = t.lower()
    return any(difflib.SequenceMatcher(None, t, e.lower()).ratio() > 0.8 for e in existing)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--per-category", type=int, default=20)
    ap.add_argument("--category")
    args = ap.parse_args()

    bank = json.load(open(FILE, encoding="utf-8"))
    texts = [c["t"] for c in bank]
    next_id = max(c["id"] for c in bank) + 1
    new = []

    for cat in ([args.category] if args.category else CATEGORIES):
        print(f"\n== {cat}")
        for c in generate(cat, args.per_category):
            if not all(k in c for k in ("t", "a", "why")) or too_similar(c["t"], texts):
                continue
            ok, src = verify(c)
            print(("  keep " if ok else "  drop ") + c["t"][:70])
            if ok:
                c["src"] = src
                texts.append(c["t"])
                new.append(c)

    random.shuffle(new)  # shuffle the NEW batch only; never touch existing order
    for c in new:
        c["id"] = next_id
        next_id += 1
    bank.extend(new)
    json.dump(bank, open(FILE, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"\nAdded {len(new)} verified claims. Bank size: {len(bank)}")


if __name__ == "__main__":
    main()
