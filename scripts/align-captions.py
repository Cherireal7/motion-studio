#!/usr/bin/env python3
"""Align a narration script (correct spelling) to whisper.cpp word timings → words JSON + SRT.

Usage: python3 scripts/align-captions.py <whisper.json> <script.md|.txt> <out_base> [audio for pause snapping]
  whisper.json from: whisper-cli -m ggml-base.bin -f narr.wav -l en -ojf -of narr -ml 1 -sow -dtw base -nfa
  (DTW token times are far more accurate than the default word offsets, which drift by up to ~1 s.)
Writes <out_base>.words.json ([{text, start, end, cue}] = VoxStory "captions") and <out_base>.srt.
The script table's "Narration" column is used when given a .md table; otherwise the whole text.
Alignment is character-level (difflib), so "47" ↔ "Forty-seven", "pick up" ↔ "pickup",
"neighborhoods" ↔ "neighbourhoods" all line up; words whisper missed are interpolated.
"""
import difflib, json, os, re, subprocess, sys

DTW_LAG = 0.2  # whisper.cpp DTW token times land ~0.2 s after the spoken onset (measured against silencedetect)
MAXLEN = int(os.environ.get("CAPTION_MAXLEN", "32"))  # chars per cue (32 suits 9:16 burned-in captions)

ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()

def num_words(n: int) -> str:
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ("" if n % 10 == 0 else ONES[n % 10])
    if n < 1000: return ONES[n // 100] + "hundred" + ("" if n % 100 == 0 else num_words(n % 100))
    return num_words(n // 1000) + "thousand" + ("" if n % 1000 == 0 else num_words(n % 1000))

def norm(word: str) -> str:
    word = re.sub(r"\d+", lambda m: num_words(int(m.group())), word.lower())
    return re.sub(r"[^a-z]", "", word)

def script_text(path: str) -> str:
    text = open(path, encoding="utf-8").read()
    rows = [r for r in text.splitlines() if r.startswith("|")]
    if len(rows) > 2:
        head = [c.strip().lower() for c in rows[0].strip("|").split("|")]
        col = head.index("narration") if "narration" in head else 1
        return " ".join(r.strip("|").split("|")[col].strip() for r in rows[2:])
    return " ".join(text.split())

def main(wjson, script, out, audio=None):
    segs = [s for s in json.load(open(wjson))["transcription"] if s["text"].strip()]
    hw = []  # [text, start, end] per heard word (with -ml 1 every segment is one word)
    dtw = [[t["t_dtw"] / 100 for t in s.get("tokens", []) if not t["text"].startswith("[") and t.get("t_dtw", -1) >= 0 and norm(t["text"])]
           for s in segs]
    if all(dtw):
        # DTW token times land ~DTW_LAG after the onset and are far better than the default offsets, except when
        # DTW collapses a word onto the next one (same time): then that word's default offset is used instead.
        starts = [d[0] - DTW_LAG for d in dtw]
        for i, s in enumerate(segs):
            if i + 1 < len(segs) and abs(dtw[i + 1][0] - dtw[i][0]) < 0.05:
                starts[i] = s["offsets"]["from"] / 1000
            hw.append([s["text"].strip(), starts[i], 0.0])
        for i, w in enumerate(hw): w[2] = hw[i + 1][1] - 0.02 if i + 1 < len(hw) else w[1] + 0.5
    else:
        hw = [[s["text"].strip(), s["offsets"]["from"] / 1000, s["offsets"]["to"] / 1000] for s in segs]
    if audio:  # snap to real pauses: a word never runs into a silence, the next word starts when it ends
        log = subprocess.run(["ffmpeg", "-v", "info", "-i", audio, "-af", "silencedetect=noise=-35dB:d=0.12", "-f", "null", "-"],
                             capture_output=True, text=True).stderr
        sil = list(zip(map(float, re.findall(r"silence_start: ([\d.]+)", log)), map(float, re.findall(r"silence_end: ([\d.]+)", log))))
        for i, w in enumerate(hw):
            for a, b in sil:
                if w[1] - 0.25 < b < w[1] + 0.35 and (i == 0 or hw[i - 1][1] < a): w[1] = b  # onset right after a pause
                if w[1] < a < w[2]: w[2] = a
        for i, w in enumerate(hw[:-1]):
            w[2] = max(min(w[2], hw[i + 1][1] - 0.02), w[1] + 0.05)
    hc, ht = [], []
    for text, a, b in hw:
        n = norm(text)
        for i, ch in enumerate(n):
            hc.append(ch); ht.append((a + (b - a) * i / max(len(n), 1), a + (b - a) * (i + 1) / max(len(n), 1)))
    words = script_text(script).split()
    sc, owner = [], []
    for wi, w in enumerate(words):
        for ch in norm(w): sc.append(ch); owner.append(wi)
    sm = difflib.SequenceMatcher(None, "".join(sc), "".join(hc), autojunk=False)
    times = [[None, None] for _ in words]
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            wi, t = owner[blk.a + k], ht[blk.b + k]
            if times[wi][0] is None: times[wi][0] = t[0]
            times[wi][1] = t[1]
    # interpolate words with no matched characters
    known = [i for i, t in enumerate(times) if t[0] is not None]
    missed = [words[i] for i, t in enumerate(times) if t[0] is None]
    for i, t in enumerate(times):
        if t[0] is None:
            p = max([k for k in known if k < i], default=None); q = min([k for k in known if k > i], default=None)
            lo = times[p][1] if p is not None else 0.0; hi = times[q][0] if q is not None else lo + 0.6
            span = [k for k in range(len(words)) if (p is None or k > p) and (q is None or k < q)]
            j = span.index(i); step = (hi - lo) / len(span)
            t[0], t[1] = lo + step * j, lo + step * (j + 1)
    # cues: each sentence is split into balanced chunks (≤ MAXLEN chars) by a small DP that prefers
    # breaking after commas and long pauses, and never right after an article/preposition/conjunction.
    WEAK = set("a an the of from to and or with in for at by than their your my our more two not".split())
    def brk_cost(k):  # cost of ending a chunk after word k
        w = words[k]; gap = times[k + 1][0] - times[k][1] if k + 1 < len(words) else 1
        c = 0.0
        if w[-1] in ",;:": c -= 60
        if norm(w) in WEAK: c += 400
        return c - min(gap, 1.0) * 80
    sentences, cur = [], []
    for i, w in enumerate(words):
        cur.append(i)
        if w[-1] in ".!?": sentences.append(cur); cur = []
    if cur: sentences.append(cur)
    cues = []
    for sent in sentences:
        n = len(sent); best = [0.0] + [float("inf")] * n; back = [0] * (n + 1)
        for j in range(1, n + 1):
            for i in range(j):
                L = len(" ".join(words[k] for k in sent[i:j]))
                if L > MAXLEN and j - i > 1: continue
                c = best[i] + (MAXLEN - L) ** 2 * 0.5 + (j - i == 1 and n > 1) * 300 + (brk_cost(sent[j - 1]) if j < n else 0)
                if c < best[j]: best[j], back[j] = c, i
        cuts, j = [], n
        while j > 0: cuts.append((back[j], j)); j = back[j]
        cues += [sent[i:j] for i, j in reversed(cuts)]
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}"
    srt, out_words = [], []
    for n, c in enumerate(cues):
        start = times[c[0]][0]
        end = times[c[-1]][1] + 0.35
        if n + 1 < len(cues): end = min(end, times[cues[n + 1][0]][0] - 0.02)
        end = max(end, start + 0.8)
        if n + 1 < len(cues): end = min(end, times[cues[n + 1][0]][0] - 0.02)
        srt.append(f"{n+1}\n{ts(start)} --> {ts(end)}\n{' '.join(words[k] for k in c)}\n")
        for k in c: out_words.append({"text": words[k], "start": round(times[k][0], 3), "end": round(times[k][1], 3), "cue": n})
    open(out + ".srt", "w", encoding="utf-8").write("\n".join(srt))
    json.dump(out_words, open(out + ".words.json", "w"), indent=0)
    print(f"{len(words)} words, {len(cues)} cues, interpolated: {missed or 'none'}")

if __name__ == "__main__":
    if len(sys.argv) not in (4, 5): sys.exit(__doc__)
    main(*sys.argv[1:])
