#!/usr/bin/env python3
"""Riwaq EP1: fetch Wikimedia Commons image candidates for the storyboard.

Runs in GitHub Actions (.github/workflows/commons-images.yml).
Writes metadata (json/csv), contact sheets and downloaded candidates into
pilot/images/output/. Downloads and sheets are uploaded as workflow artifacts
and are NOT committed (the repository is public).

Acceptance is strict: Public domain, or CC BY / CC BY-SA (any version), with a
named creator and no Restrictions. Everything else is rejected and the reason
is written to rejected.csv. Nothing is guessed.
"""
import csv
import html
import json
import os
import re
import time
import traceback
import urllib.error
import urllib.parse
import urllib.request

OUT = os.path.join("pilot", "images", "output")
DL = os.path.join(OUT, "downloads")
UA = ("RiwaqEP1-ImageResearch/1.0 (https://github.com/OmarAbdelrahimm/Riwaq_System_Repo; "
      "editorial research for a documentary; contact via repository issues)")
API = "https://commons.wikimedia.org/w/api.php"
LOC_API = "https://www.loc.gov/search/"
SLEEP = 1.0  # serial requests, about one per second
MAX_DOWNLOADS = 120
MAX_TRIES = 6
PER_SERIES = 5
TRANSIENT_CODES = {"cirrussearch-too-busy-error", "ratelimited", "readonly"}
PER_SHEET = 40

# Scenes are the storyboard scene numbers each query may serve (suggestions only;
# a human picks the final image per scene from the contact sheet).
CATEGORIES = [
    ("Category:Hejaz Railway during Arab Revolt", [32, 33, 34, 36, 39]),
    ("Category:Hejaz Railway", [1, 2, 3, 12, 14, 15, 16, 18, 19, 22, 24, 42, 43]),
    ("Category:Hejaz railway station, Meda'in Saleh", [11, 16, 43]),
]
FILES = [
    ("File:Buiding_the_Hejaz_Railway.jpg", [12, 14, 15]),
]
SEARCHES = [
    ("Abdul Hamid II", [5, 7, 26]),
    ("عبد الحميد الثاني", [5, 26]),
    ("Sharif Hussein of Mecca", [24, 32]),
    ("الشريف حسين", [24, 32]),
    ("Emir Faisal Arab Revolt", [35]),
    ("Prince Faisal 1918", [35]),
    ("Emir Abdullah bin Hussein", [35]),
    ("الأمير فيصل", [35]),
    ("Fakhri Pasha Medina", [36, 37, 38, 39]),
    ("فخري باشا", [36, 38]),
    ("T. E. Lawrence", [34]),
    ("Lawrence of Arabia 1918", [34]),
    ("لورنس العرب", [34]),
    ("Hejaz railway stamp", [10]),
    ("Hejaz Railway postage stamp", [10]),
    ("طابع الحجاز", [10]),
    ("Hejaz railway locomotive", [2, 3, 33]),
    ("Medina railway station", [1, 18, 19, 43]),
    ("Hajj pilgrims train", [6, 22]),
    ("Young Turks 1908 revolution", [26]),
    ("Haramain high speed railway", [45, 46]),
]
LOC_QUERIES = ["hejaz railway", "hejaz railroad"]

KW = re.compile(
    r"hejaz|hedjaz|hijaz|حجاز|medina|madina|مدينة|damascus|دمشق|ottoman|عثماني|"
    r"abdul ?hamid|عبد الحميد|sharif|شريف|husse?in|حسين|faisal|فيصل|fakhri|فخري|"
    r"lawrence|لورنس|stamp|طابع|railway|railroad|rail|train|locomotive|قطار|سكة|"
    r"ma'?an|meda|haramain|young turk|arab revolt|abdullah|عبد الله|pilgrim|hajj|"
    r"mecca|makkah|مكة|station|محطة",
    re.I,
)
PD_RE = re.compile(r"^(Public domain|PD-old(-[\w.-]+)?|PD-US(-[\w.-]+)?|PD-self)$")
CC_RE = re.compile(r"^CC BY(-SA)? [0-9]\.[0-9]\b")


def log(*parts):
    print(time.strftime("%H:%M:%S"), *parts, flush=True)


def _open(req, timeout=60):
    """Open a request with retries on 429/5xx and transient network errors."""
    last = None
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            last = e
            if e.code in (429, 500, 502, 503, 504) and attempt < 4:
                ra = e.headers.get("Retry-After") if e.headers else None
                wait = int(ra) if ra and ra.isdigit() else 5 * (attempt + 1)
                log(f"HTTP {e.code} for {req.full_url[:90]}; retry in {wait}s")
                time.sleep(wait)
                continue
            raise
        except urllib.error.URLError as e:
            last = e
            if attempt < 4:
                log(f"network error {e!r}; retry")
                time.sleep(5 * (attempt + 1))
                continue
            raise
    raise RuntimeError(f"retries exhausted: {last!r}")


def api(params):
    params = dict(params, format="json", formatversion="2", maxlag="5")
    # POST: long title lists would exceed URI limits (HTTP 414) on GET.
    req = urllib.request.Request(
        API,
        data=urllib.parse.urlencode(params).encode("utf-8"),
        headers={"User-Agent": UA, "Accept": "application/json",
                 "Content-Type": "application/x-www-form-urlencoded"},
    )
    for attempt in range(MAX_TRIES):
        data = json.loads(_open(req).decode("utf-8"))
        time.sleep(SLEEP)
        err = data.get("error")
        if err and err.get("code") == "maxlag" and attempt < MAX_TRIES - 1:
            log("Commons maxlag; waiting")
            time.sleep(10 * (attempt + 1))
            continue
        if err and err.get("code") in TRANSIENT_CODES and attempt < MAX_TRIES - 1:
            wait = min(20 * (attempt + 1), 120)
            log(f"Commons transient error {err.get('code')}; waiting {wait}s (try {attempt + 1}/{MAX_TRIES})")
            time.sleep(wait)
            continue
        if err:
            raise RuntimeError(f"Commons API error: {err}")
        return data
    raise RuntimeError("Commons API: maxlag retries exhausted")


def category_files(cat, with_subcats=True):
    files, subs = [], []
    cont = {}
    while True:
        d = api(dict(action="query", list="categorymembers", cmtitle=cat,
                     cmtype="file|subcat", cmlimit="500", **cont))
        for m in d["query"]["categorymembers"]:
            (files if m["ns"] == 6 else subs).append(m["title"])
        if "continue" not in d:
            break
        cont = d["continue"]
    if with_subcats:
        for sub in subs[:30]:
            files += category_files(sub, with_subcats=False)
    return files


def search_files(q):
    d = api(dict(action="query", list="search", srsearch=q, srnamespace="6", srlimit="50"))
    return [x["title"] for x in d["query"]["search"]]


def imageinfo(titles):
    infos, missing = {}, []
    for i in range(0, len(titles), 25):
        chunk = titles[i:i + 25]
        d = api(dict(action="query", prop="imageinfo", titles="|".join(chunk),
                     iiprop="url|size|mime|extmetadata|user", iiurlwidth="1920"))
        for p in d["query"].get("pages", []):
            if p.get("missing") or "imageinfo" not in p:
                missing.append(p.get("title"))
                continue
            infos[p["title"].replace("_", " ")] = (p, p["imageinfo"][0])
    return infos, missing


def ev(meta, key):
    v = (meta.get(key) or {}).get("value", "") or ""
    return html.unescape(re.sub(r"<[^>]+>", " ", v)).strip()


def year_of(date):
    m = re.search(r"(1[5-9]\d\d|20\d\d)", date or "")
    return int(m.group(1)) if m else None


def classify(ii, meta):
    reasons = []
    mime = ii.get("mime", "")
    if mime not in ("image/jpeg", "image/png"):
        reasons.append(f"نوع الملف غير مدعوم: {mime}")
    lic = ev(meta, "LicenseShortName")
    if not lic:
        reasons.append("رخصة ناقصة")
    elif not (PD_RE.match(lic) or CC_RE.match(lic)):
        reasons.append(f"رخصة غير مقبولة: {lic}")
    artist = ev(meta, "Artist")
    a_low = artist.lower()
    if not artist or "unknown" in a_low or "anonymous" in a_low or "machine-readable" in a_low or a_low.strip("? ") == "":
        reasons.append("المصور غير مسمّى")
    restr = ev(meta, "Restrictions")
    if restr:
        reasons.append("فيه قيود: " + restr[:80])
    return reasons, lic, artist


def series_key(title):
    """Group near-duplicate series (same album/place), so one series cannot fill the pool."""
    words = re.findall(r"[A-Za-z]{3,}", title)
    words = [w.lower() for w in words if w.lower() not in ("file", "jpg", "jpeg", "png", "the", "and", "of")]
    return " ".join(words[:6])


def safe_name(title):
    return re.sub(r"[^A-Za-z0-9._-]", "_", title)[:140]


def sheet_font(size):
    from PIL import ImageFont
    for path in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
                 "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def make_sheets(items):
    from PIL import Image, ImageDraw
    cols, cw, ch, lh = 5, 300, 190, 40
    font = sheet_font(16)
    paths = []
    for n in range(0, len(items), PER_SHEET):
        group = items[n:n + PER_SHEET]
        rows = (len(group) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * cw, rows * (ch + lh)), (24, 32, 60))
        draw = ImageDraw.Draw(sheet)
        for k, it in enumerate(group):
            x = (k % cols) * cw
            y = (k // cols) * (ch + lh)
            try:
                im = Image.open(os.path.join(DL, it["download_file"])).convert("RGB")
                im.thumbnail((cw - 10, ch - 10))
                sheet.paste(im, (x + (cw - im.width) // 2, y + (ch - im.height) // 2))
            except Exception as e:  # keep the row; report the error on the sheet
                draw.text((x + 5, y + 5), f"load error: {type(e).__name__}", fill=(255, 120, 120), font=font)
            flags = []
            if it["small"]:
                flags.append("SMALL")
            if it["modern_flag"]:
                flags.append(it["modern_flag"])
            label1 = f"#{it['id']}  scenes {','.join(str(s) for s in it['scenes'])}"
            label2 = " ".join(flags) or it["dl_size"]
            draw.text((x + 5, y + ch + 2), label1, fill=(224, 168, 46), font=font)
            draw.text((x + 5, y + ch + 20), label2, fill=(255, 255, 255), font=font)
        path = os.path.join(OUT, f"contact_sheet_{n // PER_SHEET + 1:02d}.jpg")
        sheet.save(path, "JPEG", quality=85)
        paths.append(path)
    return paths


def write_csv(path, rows, fields):
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        w.writeheader()
        for r in rows:
            w.writerow(r)


def loc_search(q):
    """One attempt only: LOC is a secondary manual-review source, never blocks the run."""
    url = LOC_API + "?" + urllib.parse.urlencode({"q": q, "fo": "json", "c": "50"})
    raw = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30).read()
    data = json.loads(raw.decode("utf-8"))
    time.sleep(SLEEP)
    out = []
    for r in data.get("results", []):
        out.append({"query": q, "title": r.get("title", ""), "url": r.get("url", ""),
                    "date": r.get("date", ""), "rights": str(r.get("rights", ""))[:120]})
    return out


def main():
    os.makedirs(DL, exist_ok=True)
    log("User-Agent:", UA)
    gen = api({"action": "query", "meta": "siteinfo", "siprop": "general"})["query"]["general"]
    log("Commons reachable:", gen.get("sitename"))

    hits = {}
    query_log = []

    def add(title, scenes, q, need_kw):
        key = title.replace("_", " ")
        h = hits.setdefault(key, {"scenes": set(), "queries": [], "need_kw": True})
        h["scenes"].update(scenes)
        if q not in h["queries"]:
            h["queries"].append(q)
        if not need_kw:
            h["need_kw"] = False

    failed_queries = []
    for cat, scenes in CATEGORIES:
        try:
            titles = category_files(cat)
        except Exception as e:
            failed_queries.append((cat, f"{type(e).__name__}: {e}"))
            log("FAILED", cat, failed_queries[-1][1])
            continue
        for t in titles:
            add(t, scenes, cat, False)
        query_log.append((cat, len(titles)))
        log(cat, len(titles), "files")
    for title, scenes in FILES:
        add(title, scenes, title, False)
        query_log.append((title, 1))
    for q, scenes in SEARCHES:
        try:
            titles = search_files(q)
        except Exception as e:
            failed_queries.append(("search: " + q, f"{type(e).__name__}: {e}"))
            log("FAILED search", q, failed_queries[-1][1])
            continue
        for t in titles:
            add(t, scenes, "search: " + q, True)
        query_log.append(("search: " + q, len(titles)))
        log("search", q, len(titles))

    infos, missing = imageinfo(list(hits))
    log("unique files:", len(hits), "imageinfo:", len(infos), "missing:", len(missing))

    accepted, rejected = [], []
    for key, h in hits.items():
        if key not in infos:
            rejected.append({"title": key, "link": "", "reasons": "صفحة الملف مش موجودة"})
            continue
        page, ii = infos[key]
        meta = ii.get("extmetadata") or {}
        reasons, lic, artist = classify(ii, meta)
        obj = ev(meta, "ObjectName")
        desc = ev(meta, "ImageDescription")[:500]
        date = ev(meta, "DateTimeOriginal")
        kw = sorted({m.lower() for m in KW.findall(" ".join([key, obj, desc]))})
        if h["need_kw"] and not kw:
            reasons.append("مفيش كلمة مرتبطة بالموضوع في الاسم أو الوصف")
        link = ii.get("descriptionurl", "")
        if reasons:
            rejected.append({"title": key, "link": link, "reasons": "; ".join(reasons)})
            continue
        year = year_of(date)
        rec = {
            "file": key,
            "link": link,
            "licence": lic,
            "photographer": artist,
            "date": date,
            "year": year,
            "modern_flag": "MODERN-1950+" if year and year >= 1950 else ("UNDATED" if not year else ""),
            "object": obj,
            "description": desc,
            "keywords": ";".join(kw),
            "scenes": sorted(h["scenes"]),
            "queries": h["queries"],
            "src_width": ii.get("width"),
            "src_height": ii.get("height"),
            "thumb_url": ii.get("thumburl") or ii.get("url"),
            "score": len(kw),
        }
        accepted.append(rec)

    accepted.sort(key=lambda r: (-r["score"], r["file"]))
    selected, group_count = [], {}
    for r in accepted:
        g = series_key(r["file"])
        if group_count.get(g, 0) >= PER_SERIES:
            rejected.append({"title": r["file"], "link": r["link"],
                             "reasons": f"تكرار: أكتر من {PER_SERIES} صور في نفس السلسلة ({g})"})
            continue
        if len(selected) >= MAX_DOWNLOADS:
            rejected.append({"title": r["file"], "link": r["link"],
                             "reasons": f"مقبولة الرخصة لكن فوق حد التنزيل ({MAX_DOWNLOADS})"})
            continue
        group_count[g] = group_count.get(g, 0) + 1
        selected.append(r)
    for i, r in enumerate(selected, 1):
        r["id"] = f"{i:03d}"
        r["download_file"] = f"{r['id']}_{safe_name(r['file'])}"
        path = os.path.join(DL, r["download_file"])
        try:
            data = _open(urllib.request.Request(r["thumb_url"], headers={"User-Agent": UA}), timeout=180)
            with open(path, "wb") as f:
                f.write(data)
            time.sleep(SLEEP)
        except Exception as e:
            r["download_file"] = ""
            r["dl_error"] = f"{type(e).__name__}: {e}"
            log("download failed", r["file"], r["dl_error"])
            continue
        from PIL import Image
        with Image.open(path) as im:
            r["dl_w"], r["dl_h"] = im.size
        r["small"] = min(r["dl_w"], r["dl_h"]) < 1080
        r["dl_size"] = f"{r['dl_w']}x{r['dl_h']}"
        log("downloaded", r["id"], r["file"], r["dl_size"])

    ok = [r for r in selected if r.get("download_file")]
    sheets = make_sheets(ok) if ok else []

    loc_hits, loc_errors = [], []
    for q in LOC_QUERIES:
        try:
            loc_hits += loc_search(q)
        except Exception as e:
            loc_errors.append(f"{q}: {type(e).__name__}: {e}")

    cand_fields = ["id", "download_file", "file", "link", "licence", "photographer", "date",
                   "year", "modern_flag", "small", "dl_size", "scenes", "queries", "keywords",
                   "object", "description", "dl_error"]
    for r in selected:
        r["scenes"] = ",".join(str(s) for s in r["scenes"])
        r["queries"] = " | ".join(r["queries"])
        r["small"] = "SMALL" if r.get("small") else ""
    write_csv(os.path.join(OUT, "candidates.csv"), selected, cand_fields)
    write_csv(os.path.join(OUT, "rejected.csv"), rejected, ["title", "link", "reasons"])
    with open(os.path.join(OUT, "candidates.json"), "w", encoding="utf-8") as f:
        json.dump(selected, f, ensure_ascii=False, indent=1)
    with open(os.path.join(OUT, "loc_search.json"), "w", encoding="utf-8") as f:
        json.dump({"hits": loc_hits, "errors": loc_errors}, f, ensure_ascii=False, indent=1)

    reason_counts = {}
    for r in rejected:
        for part in r["reasons"].split("; "):
            k = re.sub(r":.*", "", part)
            reason_counts[k] = reason_counts.get(k, 0) + 1
    lines = [
        f"Unique Commons files found: {len(hits)}",
        f"Imageinfo missing: {len(missing)}",
        f"Accepted (licence + creator + no restrictions + topic): {len(accepted)}",
        f"Downloaded: {len(ok)} of {len(selected)} selected",
        f"Small (short side < 1080): {sum(1 for r in selected if r.get('small'))}",
        f"Modern or undated flagged: {sum(1 for r in selected if r.get('modern_flag'))}",
        f"Contact sheets: {len(sheets)}",
        f"LOC hits (manual only, not downloaded): {len(loc_hits)}; LOC errors: {loc_errors or 'none'}",
        f"Failed queries (exact error): {failed_queries or 'none'}",
        "Rejection reasons (count):",
    ] + [f"  {k}: {v}" for k, v in sorted(reason_counts.items(), key=lambda x: -x[1])]
    lines += ["Queries:"] + [f"  {q}: {n}" for q, n in query_log]
    with open(os.path.join(OUT, "summary.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print("\n".join(lines), flush=True)


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        os.makedirs(OUT, exist_ok=True)
        text = f"{type(e).__name__}: {e}\n\n{traceback.format_exc()}"
        with open(os.path.join(OUT, "error.txt"), "w", encoding="utf-8") as f:
            f.write(text)
        print("ERROR:", f"{type(e).__name__}: {e}", flush=True)
        raise
