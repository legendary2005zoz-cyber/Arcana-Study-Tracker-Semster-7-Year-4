#!/usr/bin/env python3
"""Build obs.json, peds1.json, and peds2.json in the exact Arcana Study Tracker Q-Bank schema."""
import json
import os
import re
from bs4 import BeautifulSoup

BASE = "/working_dir/c_de9d6e75bf767c0a/artifacts/file_generation/ttl=63d/intermediate"
OUT_DIR = f"{BASE}/tracker_update/site/qbanks"
os.makedirs(OUT_DIR, exist_ok=True)


def parse_html_chapter(html_path, ch_num, prefix):
    with open(html_path, encoding="utf-8") as f:
        soup = BeautifulSoup(f.read(), "html.parser")

    # Title from banner h1 or header
    h1 = soup.select_one(".banner-title, .ch-title, h1")
    title = h1.get_text(" ", strip=True) if h1 else f"Lecture {ch_num:02d}"
    # Clean "Lecture XX:" prefix if present
    title = re.sub(r"^(?:Lecture|Chapter)\s*\d+\s*[:—–-]\s*", "", title, flags=re.I).strip()

    sub = soup.select_one(".banner-sub, .ch-sub, .banner-meta")
    slides = sub.get_text(" ", strip=True)[:120] if sub else f"Lecture {ch_num:02d}"

    questions = []
    mcq_i = 0
    saq_i = 0
    for card in soup.select(".q-card"):
        classes = card.get("class", [])
        tier = "Tier A"
        for t, cls in [("Tier A", "sec-a"), ("Tier B", "sec-b"), ("Tier C", "sec-c"), ("Tier D", "sec-d")]:
            if cls in classes:
                tier = t
                break

        src_el = card.select_one(".src-pill")
        src = src_el.get_text(" ", strip=True) if src_el else ""

        qtype_el = card.select_one(".q-type")
        qtype_txt = qtype_el.get_text(" ", strip=True).upper() if qtype_el else ""
        is_mcq = "MCQ" in qtype_txt and "WRITTEN" not in qtype_txt and "SAQ" not in qtype_txt

        stem_el = card.select_one(".q-stem")
        stem = stem_el.get_text("\n", strip=True) if stem_el else ""

        ans_key_el = card.select_one(".ans-key")
        ans_key_txt = ans_key_el.get_text(" ", strip=True) if ans_key_el else ""

        ref_el = card.select_one(".ans-ref")
        ref = ref_el.get_text(" ", strip=True) if ref_el else ""

        expl_el = card.select_one(".ans-expl")
        if expl_el and expl_el.get_text(strip=True):
            expl = expl_el.get_text("\n", strip=True)
        else:
            div_el = card.select_one(".ans-divider")
            if div_el:
                parts = []
                for sib in div_el.find_next_siblings():
                    cls = sib.get("class") or []
                    if "ans-line" in cls:
                        continue
                    if sib.name == "ul":
                        for li in sib.find_all("li"):
                            parts.append("• " + li.get_text(" ", strip=True))
                    else:
                        t = sib.get_text(" ", strip=True)
                        if t:
                            parts.append(t)
                expl = "\n".join(parts)
            else:
                expl = ""

        if is_mcq:
            mcq_i += 1
            opts = []
            for row in card.select(".opt-row"):
                spans = row.find_all("span")
                if len(spans) >= 2:
                    opts.append(spans[1].get_text(" ", strip=True))
                else:
                    txt = re.sub(r"^[A-E]\.\s*", "", row.get_text(" ", strip=True))
                    opts.append(txt)
            m = re.search(r"Answer:\s*([A-E])", ans_key_txt, re.I)
            ans_letter = m.group(1).upper() if m else "A"
            ans_idx = "ABCDE".index(ans_letter)
            questions.append({
                "id": f"{prefix}_c{ch_num:02d}_m{mcq_i:02d}",
                "type": "MCQ",
                "tier": tier,
                "src": src,
                "stem": stem,
                "options": opts,
                "answer_index": ans_idx,
                "explanation": expl,
                "ref": ref,
            })
        else:
            saq_i += 1
            questions.append({
                "id": f"{prefix}_c{ch_num:02d}_s{saq_i:02d}",
                "type": "SAQ",
                "tier": tier,
                "src": src,
                "stem": stem,
                "answer": expl,
                "explanation": ref or src,
            })

    return {
        "id": f"{prefix}_ch{ch_num:02d}",
        "title": title,
        "lecturer": "Mansoura University Faculty",
        "slides": slides,
        "tg": "https://t.me/Arcana_MNU",
        "questions": questions,
    }


def convert_json_chapter(json_path, ch_num, prefix):
    with open(json_path, encoding="utf-8") as f:
        data = json.load(f)

    title = data.get("lec_title") or data.get("lec_short") or f"Lecture {ch_num:02d}"
    title = re.sub(r"^(?:Lecture|Chapter)\s*\d+\s*[:—–-]\s*", "", title, flags=re.I).strip()
    slides = data.get("subtitle") or data.get("part_label") or f"Lecture {ch_num:02d}"

    questions = []
    mcq_i = 0
    saq_i = 0
    for sec in data.get("sections", []):
        code = str(sec.get("code", "A")).strip().upper()
        tier = f"Tier {code}" if code in ("A", "B", "C", "D") else "Tier A"
        for q in sec.get("questions", []):
            kind = str(q.get("kind", "MCQ")).upper()
            src = q.get("source", "")
            stem = q.get("stem", "")
            expl = q.get("explanation", "")
            ref = q.get("slide_ref", "") or q.get("ref", "")
            if kind == "MCQ":
                mcq_i += 1
                opts = [re.sub(r"^[A-E]\.\s*", "", str(o)).strip() for o in q.get("options", [])]
                ans_raw = str(q.get("answer", "A")).strip().upper()
                ans_letter = ans_raw[0] if ans_raw and ans_raw[0] in "ABCDE" else "A"
                ans_idx = "ABCDE".index(ans_letter)
                questions.append({
                    "id": f"{prefix}_c{ch_num:02d}_m{mcq_i:02d}",
                    "type": "MCQ",
                    "tier": tier,
                    "src": src,
                    "stem": stem,
                    "options": opts,
                    "answer_index": ans_idx,
                    "explanation": expl,
                    "ref": ref,
                })
            else:
                saq_i += 1
                ans_parts = []
                if q.get("bullets"):
                    for b in q["bullets"]:
                        if isinstance(b, (list, tuple)) and len(b) >= 2:
                            ans_parts.append(f"• {b[0]} {b[1]}")
                        else:
                            ans_parts.append(f"• {b}")
                if q.get("answer"):
                    ans_parts.append(str(q["answer"]))
                if expl:
                    ans_parts.append(str(expl))
                if q.get("guideline_note"):
                    ans_parts.append(f"Guideline Note: {q['guideline_note']}")
                saq_ans = "\n".join(ans_parts).strip()
                questions.append({
                    "id": f"{prefix}_c{ch_num:02d}_s{saq_i:02d}",
                    "type": "SAQ",
                    "tier": tier,
                    "src": src,
                    "stem": stem,
                    "answer": saq_ans,
                    "explanation": ref or src,
                })

    return {
        "id": f"{prefix}_ch{ch_num:02d}",
        "title": title,
        "lecturer": "Mansoura University Faculty",
        "slides": slides,
        "tg": "https://t.me/Arcana_MNU",
        "questions": questions,
    }


def validate_bank(bank):
    tot_q = 0
    tot_m = 0
    tot_s = 0
    for ch in bank["chapters"]:
        for q in ch["questions"]:
            tot_q += 1
            assert q["stem"].strip(), f"Empty stem in {q['id']}"
            if q["type"] == "MCQ":
                tot_m += 1
                assert len(q["options"]) >= 4, f"Too few options in {q['id']}: {len(q['options'])}"
                assert 0 <= q["answer_index"] < len(q["options"]), f"Bad answer_index in {q['id']}"
            else:
                tot_s += 1
                assert q["answer"].strip(), f"Empty SAQ answer in {q['id']}"
    return tot_q, tot_m, tot_s


# 1. Obstetrics (Chapters 1..20)
obs_chapters = [parse_html_chapter(f"{BASE}/obs_book/chapters_html/chapter_01.html", 1, "obs")]
for i in range(2, 21):
    obs_chapters.append(convert_json_chapter(f"{BASE}/obs_book/chapters_json/chapter_{i:02d}.json", i, "obs"))
obs_bank = {"id": "obs", "name": "Obstetrics I", "chapters": obs_chapters}
obs_counts = validate_bank(obs_bank)
with open(f"{OUT_DIR}/obs.json", "w", encoding="utf-8") as f:
    json.dump(obs_bank, f, ensure_ascii=False)
print(f"obs.json: {len(obs_chapters)} chs, {obs_counts[0]} Qs ({obs_counts[1]} MCQ, {obs_counts[2]} SAQ)")

# 2. Pediatrics Vol 1 (Chapters 1..22)
peds1_chapters = [parse_html_chapter(f"{BASE}/peds_book/chapter_01.html", 1, "peds1")]
for i in range(2, 23):
    peds1_chapters.append(convert_json_chapter(f"{BASE}/peds_book/chapters_json/chapter_{i:02d}.json", i, "peds1"))
peds1_bank = {"id": "peds1", "name": "Pediatrics Vol. 1", "chapters": peds1_chapters}
peds1_counts = validate_bank(peds1_bank)
with open(f"{OUT_DIR}/peds1.json", "w", encoding="utf-8") as f:
    json.dump(peds1_bank, f, ensure_ascii=False)
print(f"peds1.json: {len(peds1_chapters)} chs, {peds1_counts[0]} Qs ({peds1_counts[1]} MCQ, {peds1_counts[2]} SAQ)")

# 3. Pediatrics Vol 2 (Chapters 23..36)
peds2_chapters = []
for i in range(23, 37):
    peds2_chapters.append(convert_json_chapter(f"{BASE}/peds_book/chapters_json/chapter_{i:02d}.json", i, "peds2"))
peds2_bank = {"id": "peds2", "name": "Pediatrics Vol. 2", "chapters": peds2_chapters}
peds2_counts = validate_bank(peds2_bank)
with open(f"{OUT_DIR}/peds2.json", "w", encoding="utf-8") as f:
    json.dump(peds2_bank, f, ensure_ascii=False)
print(f"peds2.json: {len(peds2_chapters)} chs, {peds2_counts[0]} Qs ({peds2_counts[1]} MCQ, {peds2_counts[2]} SAQ)")
