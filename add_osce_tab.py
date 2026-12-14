import base64
import json
import os
import re
import subprocess
import zipfile

BASE = "/working_dir/c_de9d6e75bf767c0a"
SITE_DIR = os.path.join(BASE, "artifacts/file_generation/ttl=63d/intermediate/tracker_update/site")
OSCE_ASSETS = os.path.join(BASE, "artifacts/file_generation/ttl=63d/intermediate/osce_assets")
OUT_HTML = os.path.join(BASE, "artifacts/file_generation/ttl=63d/output/arcana_4th_year_study_tracker.html")
OUT_ZIP = os.path.join(BASE, "artifacts/file_generation/ttl=63d/output/arcana_4th_year_website_android_ios.zip")

def b64_img(fname):
    path = os.path.join(OSCE_ASSETS, fname)
    with open(path, "rb") as f:
        return "data:image/jpeg;base64," + base64.b64encode(f.read()).decode("ascii")

SPOTTERS = [
    {"id": "sp1", "domain": "Thyroid & Eyes", "img": b64_img("spot_thyroid_palpation.jpg"),
     "title": "Posterior Thyroid Palpation",
     "clue": "Examiner stands behind seated patient with neck slightly flexed, fingertips below cricoid cartilage.",
     "answer": "Systematic Thyroid Palpation: Palpate isthmus (below cricoid) & both lobes at rest and during swallowing; assess size, surface, consistency, tenderness, fixation, tracheal position, and cervical LNs."},
    {"id": "sp2", "domain": "Thyroid & Eyes", "img": b64_img("spot_pemberton.jpg"),
     "title": "Pemberton's Sign",
     "clue": "Patient raises both arms above the head touching the ears for ~1 minute; face becomes plethoric and neck veins distend.",
     "answer": "Positive Pemberton's Sign: Indicates thoracic inlet obstruction / SVC compression from a retrosternal goiter (confirm with manubrium percussion dullness)."},
    {"id": "sp3", "domain": "Thyroid & Eyes", "img": b64_img("spot_graves_eye.jpg"),
     "title": "Graves' Ophthalmopathy",
     "clue": "Bilateral proptosis, upper lid retraction with scleral show, and periorbital fullness.",
     "answer": "Graves' Ophthalmopathy (Thyroid Eye Disease): Specific to Graves' disease (unlike lid lag/retraction alone which can occur in any thyrotoxicosis). Check extraocular movements (ophthalmoplegia), chemosis, and visual acuity."},
    {"id": "sp4", "domain": "Thyroid & Eyes", "img": b64_img("spot_pretibial_myxedema.jpg"),
     "title": "Pretibial Myxedema",
     "clue": "Bilateral non-pitting, waxy, raised erythematous/peau d'orange plaques on the anterior shins.",
     "answer": "Pretibial Myxedema (Thyroid Dermopathy): Mucopolysaccharide deposition seen almost exclusively in Graves' disease (often alongside Graves' ophthalmopathy & thyroid acropachy)."},
    {"id": "sp5", "domain": "Diabetic Foot", "img": b64_img("spot_charcot_foot.jpg"),
     "title": "Charcot Neuroarthropathy",
     "clue": "Collapsed medial longitudinal arch with a convex 'rocker-bottom' deformity in a patient with long-standing DM.",
     "answer": "Charcot Foot (Neuropathic Osteoarthropathy): Painless (or mildly painful) swollen, warm foot with midfoot collapse. Must differentiate acute Charcot from cellulitis/osteomyelitis; treat with immediate offloading."},
    {"id": "sp6", "domain": "Diabetic Foot", "img": b64_img("spot_monofilament.jpg"),
     "title": "10g Semmes-Weinstein Monofilament",
     "clue": "Nylon filament pressed perpendicular to plantar skin until it buckles for ~1 second (eyes closed).",
     "answer": "Loss of Protective Sensation (LOPS) Screening: Demonstrate on sternum/forearm first, avoid calluses/ulcers, test plantar hallux & 1st/3rd/5th metatarsal heads."},
    {"id": "sp7", "domain": "Diabetic Foot", "img": b64_img("spot_tuning_fork.jpg"),
     "title": "128 Hz Tuning Fork Vibration Test",
     "clue": "Vibrating 128 Hz tuning fork placed firmly on the dorsal interphalangeal joint of the hallux.",
     "answer": "Vibration Sense (Large-Fiber Dorsal Column): Demonstrate on sternum/clavicle first; if absent at hallux IPJ, ascend to medial malleolus -> tibial tuberosity."},
    {"id": "sp8", "domain": "Diabetic Foot", "img": b64_img("spot_foot_pulses.jpg"),
     "title": "Dorsalis Pedis & Posterior Tibial Pulses",
     "clue": "Palpating lateral to the extensor hallucis longus tendon on the dorsum, and behind the medial malleolus.",
     "answer": "Diabetic Foot Vascular Assessment: Absent/weak DP & PT pulses with cold foot, hair loss, and delayed cap refill (>2 s) indicate peripheral arterial disease (ischemic/neuro-ischemic foot)."},
    {"id": "sp9", "domain": "Calcium & Adrenal", "img": b64_img("spot_chvostek.jpg"),
     "title": "Chvostek's Sign",
     "clue": "Tapping the facial nerve (CN VII) just anterior to the ear tragus produces ipsilateral twitching of the mouth/cheek.",
     "answer": "Positive Chvostek's Sign: Sign of latent tetany in hypocalcemia (hypoparathyroidism, vitamin D deficiency, post-thyroidectomy). Note: present in ~10% of healthy individuals."},
    {"id": "sp10", "domain": "Calcium & Adrenal", "img": b64_img("spot_trousseau.jpg"),
     "title": "Trousseau's Sign",
     "clue": "Inflating a BP cuff 20 mmHg above systolic BP for 3 minutes induces wrist flexion, MCP flexion, and IP extension.",
     "answer": "Positive Trousseau's Sign (Main d'Accoucheur): Carpopedal spasm due to latent tetany in hypocalcemia. More sensitive and specific than Chvostek's sign."},
    {"id": "sp11", "domain": "Calcium & Adrenal", "img": b64_img("spot_cushing.jpg"),
     "title": "Cushing's Syndrome",
     "clue": "Rounded plethoric moon face, dorsocervical fat pad (buffalo hump), central obesity, and wide (>1 cm) purple abdominal striae.",
     "answer": "Cushing's Syndrome: Also examine for proximal myopathy (chair-stand), thin bruised skin, hypertension, oral thrush, bitemporal hemianopia, and transplant/insulin scars."},
    {"id": "sp12", "domain": "Calcium & Adrenal", "img": b64_img("spot_addison.jpg"),
     "title": "Addison's Disease (Primary Adrenal Failure)",
     "clue": "Hyperpigmentation of palmar creases, knuckles, buccal mucosa, and gums.",
     "answer": "Primary Adrenal Insufficiency (Addison's): Caused by elevated ACTH/MSH. Also check postural hypotension (>=20/10 mmHg drop), vitiligo, goiter (APS-2), and loss of axillary/pubic hair."},
    {"id": "sp13", "domain": "Diabetic Skin & Hands", "img": b64_img("spot_acanthosis.jpg"),
     "title": "Acanthosis Nigricans",
     "clue": "Velvety, hyperpigmented, thickened plaques on the posterior neck and flexural creases.",
     "answer": "Acanthosis Nigricans: Classic marker of insulin resistance (Type 2 DM, obesity, PCOS, acromegaly); rule out GI malignancy if sudden onset in older lean adults."},
    {"id": "sp14", "domain": "Diabetic Skin & Hands", "img": b64_img("spot_nld.jpg"),
     "title": "Necrobiosis Lipoidica Diabeticorum (NLD)",
     "clue": "Well-demarcated yellow-brown waxy atrophic plaque with prominent superficial telangiectasias on the anterior shin.",
     "answer": "Necrobiosis Lipoidica Diabeticorum: Strongly associated with diabetes mellitus (may precede DM diagnosis); prone to painful ulceration after minor trauma."},
    {"id": "sp15", "domain": "Diabetic Skin & Hands", "img": b64_img("spot_prayer_sign.jpg"),
     "title": "Positive Prayer Sign (Diabetic Cheiroarthropathy)",
     "clue": "Patient presses palms together in prayer position, leaving a visible gap between the proximal interphalangeal joints.",
     "answer": "Diabetic Cheiroarthropathy (Limited Joint Mobility): Due to non-enzymatic glycosylation of periarticular collagen; correlates with microvascular complications (retinopathy/nephropathy)."},
    {"id": "sp16", "domain": "Diabetic Skin & Hands", "img": b64_img("spot_xanthelasma.jpg"),
     "title": "Xanthelasma Palpebrarum",
     "clue": "Soft, yellow, flat or slightly raised cholesterol-rich plaques on the medial upper and lower eyelids.",
     "answer": "Xanthelasma Palpebrarum: Marker of dyslipidemia (seen in poorly controlled DM, hypothyroidism, familial hypercholesterolemia). Also check for eruptive xanthomas on extensor surfaces."}
]

STATIONS = [
    {
        "id": "general",
        "title": "Station 1: General Endocrine Exam (MNU p. 21)",
        "badge": "Official MNU Rubric",
        "items": [
            ("A. Pre-examination", "1. Wear white coat properly"),
            ("A. Pre-examination", "2. Greet patient and introduce yourself"),
            ("A. Pre-examination", "3. Explain the process to the patient and obtain consent"),
            ("B. Skin examination", "1. Complexion (pallor, jaundice, hyperpigmentation, plethora)"),
            ("B. Skin examination", "2. Edema / swelling (periorbital, pretibial, pitting pedal)"),
            ("B. Skin examination", "3. Rash, discoloration, bruising, or petechiae (striae, NLD, acanthosis)"),
            ("C. Face examination", "1. Specific facies / features (Cushingoid, acromegalic, myxedema)"),
            ("C. Face examination", "2. Examines eyes for pallor / jaundice (plus Graves' eye signs, xanthelasma)"),
            ("C. Face examination", "3. Examines oral cavity and tongue (macroglossia, buccal pigmentation)"),
            ("D. Neck examination", "1. Assesses cervical lymph nodes"),
            ("D. Neck examination", "2. Assesses jugular veins (JVP / Pemberton's plethora)"),
            ("D. Neck examination", "3. Examines tracheal position (central vs. deviated)"),
            ("E. Upper & lower limbs", "1. Examines hands for clubbing (acropachy, palmar erythema, spade hand)"),
            ("E. Upper & lower limbs", "2. Looks for tremors or abnormal movements (fine tremor, carpopedal spasm)"),
            ("E. Upper & lower limbs", "3. Assesses peripheral pulses (radial, DP, PT)"),
            ("E. Upper & lower limbs", "4. Assesses capillary refill time (<2 sec)"),
            ("E. Upper & lower limbs", "5. Assesses lower limb edema (pitting vs. pretibial myxedema)")
        ]
    },
    {
        "id": "thyroid",
        "title": "Station 2: Thyroid Examination (MNU p. 17)",
        "badge": "Official MNU Rubric",
        "items": [
            ("A. Pre-examination", "1. Wear white coat"),
            ("A. Pre-examination", "2. Greet patient and introduce yourself"),
            ("A. Pre-examination", "3. Explain the process to the patient and obtain consent"),
            ("B. Inspection", "1. Inspects anterior neck: swelling, asymmetry, scars (collar), veins"),
            ("B. Inspection", "2. Asks patient to swallow while watching neck; states upward movement"),
            ("B. Inspection", "3. Asks patient to protrude tongue; observes midline swelling (thyroglossal cyst)"),
            ("B. Inspection", "4. Raises both arms ~1 min (Pemberton's sign); observes face/neck veins"),
            ("C. Palpation", "1. Moves behind patient and asks about tenderness before palpating"),
            ("C. Palpation", "2. Positions both hands behind: fingertips below cricoid, neck slightly flexed"),
            ("C. Palpation", "3. Palpates isthmus & lobes: size, shape, surface, consistency, symmetry"),
            ("C. Palpation", "4. Repeats palpation while patient swallows, noting upward movement"),
            ("C. Palpation", "5. Assesses tenderness, warmth, mobility, fixation, solitary vs. multiple"),
            ("C. Palpation", "6. Checks position of the trachea (central or deviated)"),
            ("C. Palpation", "7. Palpates all cervical LN groups bilaterally and systematically"),
            ("D. Percussion", "Percusses manubrium & upper sternum for dullness (retrosternal extension)"),
            ("E. Auscultation", "Auscultates both lobes with diaphragm while patient holds breath (bruit)")
        ]
    },
    {
        "id": "dfoot",
        "title": "Station 3: Diabetic Foot Exam (Custom MNU Format)",
        "badge": "Custom 0 / 0.5 / 1",
        "items": [
            ("A. Pre-examination", "1. Wear white coat, greet patient & introduce yourself"),
            ("A. Pre-examination", "2. Explain procedure, obtain consent, expose both feet/legs to knees"),
            ("A. Pre-examination", "3. Inspect shoes & socks (wear pattern, tight fit, foreign objects)"),
            ("B. Inspection & Palpation", "1. Inspect skin/nails/webspaces (callus, NLD, tinea, ulcer 3Ds)"),
            ("B. Inspection & Palpation", "2. Comment on deformities (Charcot, hallux valgus/rigidus, claw toes)"),
            ("B. Inspection & Palpation", "3. Palpate for tenderness, edema, and compare bilateral skin temperature"),
            ("C. Vascular", "1. Assess capillary refill time (<2 sec) on both halluces"),
            ("C. Vascular", "2. Palpate Dorsalis Pedis pulse bilaterally (lateral to EHL tendon)"),
            ("C. Vascular", "3. Palpate Posterior Tibial pulse bilaterally (behind medial malleolus)"),
            ("D. Neurological", "1. 10g Semmes-Weinstein monofilament: demonstrate first, test plantar sites"),
            ("D. Neurological", "2. 128 Hz tuning fork vibration sense at hallux IPJ (ascend if absent)"),
            ("D. Neurological", "3. Assess joint position sense, pinprick/light touch, and ankle reflex"),
            ("D. Neurological", "4. Thank patient, classify risk (Neuropathic vs. Ischemic) & advise care")
        ]
    }
]

OSCE_JS = f"""
// ==================== ENDOCRINOLOGY OSCE SPOTTER & CHECKLIST ====================
const OSCE_STATIONS = {json.dumps(STATIONS)};
const OSCE_SPOTTERS = {json.dumps(SPOTTERS)};

let osceState = (() => {{
  try {{
    const saved = JSON.parse(localStorage.getItem('arcana_endo_osce_v1') || 'null');
    if (saved) return saved;
  }} catch (e) {{}}
  return {{ subTab: 'checklists', stationId: 'thyroid', domain: 'All', scores: {{}}, mastered: {{}}, revealed: {{}} }};
}})();

let osceTimerSec = 480;
let osceTimerRunning = false;
let osceTimerInterval = null;

function saveOsceState() {{
  try {{ localStorage.setItem('arcana_endo_osce_v1', JSON.stringify(osceState)); }} catch (e) {{}}
}}

function formatOsceTime(sec) {{
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return m + ':' + s;
}}

function getEctsGrade(pct) {{
  if (pct >= 85) return {{ g: 'A', label: 'Excellent', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' }};
  if (pct >= 75) return {{ g: 'B', label: 'Very Good', cls: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30' }};
  if (pct >= 65) return {{ g: 'C', label: 'Good', cls: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30' }};
  if (pct >= 60) return {{ g: 'D', label: 'Satisfactory', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30' }};
  return {{ g: 'F', label: 'Insufficient', cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30' }};
}}

function renderOsceView() {{
  const masteredCount = OSCE_SPOTTERS.filter(s => osceState.mastered[s.id]).length;
  const isChk = osceState.subTab === 'checklists';

  let html = `
    <div class="card p-4 sm:p-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-teal-500/15 text-teal-700 dark:text-teal-300">MED-703 · ENDOCRINOLOGY OSCE</span>
            <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">${{masteredCount}}/${{OSCE_SPOTTERS.length}} Spotters Mastered</span>
          </div>
          <h2 class="text-lg sm:text-xl font-extrabold mt-1">Endocrinology OSCE Simulator &amp; Spotter Atlas</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">Official MNU 0 / 0.5 / 1 Checklists (Student Guide pp. 17 &amp; 21) + Custom Diabetic Foot Rubric + 16 Clinical Spotters</p>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <button class="subtab-btn osce-subtab ${{isChk ? 'active bg-teal-600' : ''}}" data-osce-sub="checklists">📋 OSCE Checklists (3)</button>
          <button class="subtab-btn osce-subtab ${{!isChk ? 'active bg-purple-700' : ''}}" data-osce-sub="spotters">🩺 Clinical Spotters (16)</button>
        </div>
      </div>
    </div>
  `;

  if (isChk) {{
    const st = OSCE_STATIONS.find(s => s.id === osceState.stationId) || OSCE_STATIONS[0];
    const stScores = osceState.scores[st.id] || {{}};
    let totalEarned = 0;
    st.items.forEach((_, idx) => {{
      const v = stScores[idx];
      if (typeof v === 'number') totalEarned += v;
    }});
    const maxPts = st.items.length;
    const pct = maxPts ? Math.round((totalEarned / maxPts) * 100) : 0;
    const ects = getEctsGrade(pct);

    html += `
      <div class="card p-4 space-y-4">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div class="flex flex-wrap gap-2">
            ${{OSCE_STATIONS.map(s => `
              <button class="px-3 py-1.5 rounded-lg text-xs font-bold border transition osce-station-btn ${{s.id === st.id ? 'bg-teal-600 text-white border-teal-600 shadow' : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'}}" data-st="${{s.id}}">
                ${{s.title.split(':')[0]}}: ${{s.title.split(':')[1].split('(')[0].trim()}}
              </button>
            `).join('')}}
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <div class="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-mono text-sm font-extrabold flex items-center gap-2">
              ⏱ <span id="osceTimerDisplay">${{formatOsceTime(osceTimerSec)}}</span>
              <button id="osceTimerToggle" class="px-2 py-0.5 rounded bg-teal-600 text-white text-[11px] font-sans font-bold">${{osceTimerRunning ? 'Pause' : 'Start'}}</button>
              <button id="osceTimerReset" class="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-[11px] font-sans font-bold">Reset</button>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <div class="flex items-center gap-3 flex-wrap">
            <div>
              <div class="text-[11px] uppercase font-bold text-slate-500">Station Score</div>
              <div class="text-lg font-extrabold">${{totalEarned}} / ${{maxPts}} <span class="text-sm font-bold text-teal-600 dark:text-teal-400">(${{pct}}%)</span></div>
            </div>
            <span class="px-2.5 py-1 rounded-lg border text-xs font-extrabold ${{ects.cls}}">ECTS Grade: ${{ects.g}} (${{ects.label}})</span>
            <span class="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-500/15 text-purple-700 dark:text-purple-300">${{st.badge}}</span>
          </div>
          <div class="flex items-center gap-2">
            <button id="osceMarkAllBtn" class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:opacity-90">✓ Mark All 1</button>
            <button id="osceResetStBtn" class="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-300 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700">↺ Clear Station</button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr class="border-b-2 border-slate-300 dark:border-slate-700 text-[11px] uppercase text-slate-500">
                <th class="py-2 px-2 w-36">Domain</th>
                <th class="py-2 px-2">Evaluation Criterion</th>
                <th class="py-2 px-2 text-center w-44">Score (0 / 0.5 / 1)</th>
              </tr>
            </thead>
            <tbody>
              ${{st.items.map((item, idx) => {{
                const cur = stScores[idx];
                return `
                  <tr class="border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td class="py-2 px-2 font-bold text-purple-800 dark:text-purple-300 align-top">${{item[0]}}</td>
                    <td class="py-2 px-2 align-top">${{item[1]}}</td>
                    <td class="py-2 px-2 text-center align-top">
                      <div class="inline-flex rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700">
                        ${{[0, 0.5, 1].map(val => `
                          <button class="px-2.5 py-1 text-xs font-extrabold osce-score-btn ${{cur === val ? (val === 1 ? 'bg-emerald-600 text-white' : val === 0.5 ? 'bg-amber-500 text-white' : 'bg-rose-600 text-white') : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}}" data-idx="${{idx}}" data-val="${{val}}">${{val}}</button>
                        `).join('')}}
                      </div>
                    </td>
                  </tr>
                `;
              }}).join('')}}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }} else {{
    const domains = ['All', 'Thyroid & Eyes', 'Diabetic Foot', 'Calcium & Adrenal', 'Diabetic Skin & Hands'];
    const list = osceState.domain === 'All' ? OSCE_SPOTTERS : OSCE_SPOTTERS.filter(s => s.domain === osceState.domain);
    html += `
      <div class="card p-4 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap gap-1.5">
            ${{domains.map(d => `
              <button class="px-3 py-1.5 rounded-lg text-xs font-bold border osce-dom-btn ${{osceState.domain === d ? 'bg-purple-700 text-white border-purple-700' : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'}}" data-dom="${{d}}">${{d}}</button>
            `).join('')}}
          </div>
          <button id="osceRevealAllBtn" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-purple-400 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30">👁 Toggle All Answers</button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${{list.map(sp => {{
            const isRev = !!osceState.revealed[sp.id];
            const isMast = !!osceState.mastered[sp.id];
            return `
              <div class="rounded-xl border ${{isMast ? 'border-emerald-400 dark:border-emerald-600' : 'border-slate-200 dark:border-slate-700'}} bg-white dark:bg-slate-900/70 overflow-hidden shadow-sm flex flex-col">
                <div class="bg-white p-2 border-b border-slate-100 flex items-center justify-center">
                  <img src="${{sp.img}}" alt="${{sp.title}}" class="max-h-56 w-auto object-contain rounded">
                </div>
                <div class="p-3.5 flex-1 flex flex-col justify-between space-y-2.5">
                  <div>
                    <div class="flex items-center justify-between gap-2 mb-1">
                      <span class="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-purple-500/15 text-purple-700 dark:text-purple-300">${{sp.domain}}</span>
                      <button class="text-xs font-bold px-2 py-0.5 rounded osce-master-btn ${{isMast ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}}" data-sp="${{sp.id}}">${{isMast ? '✓ Mastered' : 'Mark Mastered'}}</button>
                    </div>
                    <p class="text-xs text-slate-600 dark:text-slate-300"><strong>Clinical Clue:</strong> ${{sp.clue}}</p>
                    ${{isRev ? `
                      <div class="mt-2 p-2.5 rounded-lg bg-teal-500/10 border border-teal-500/30 text-xs">
                        <div class="font-extrabold text-teal-800 dark:text-teal-300">${{sp.title}}</div>
                        <div class="mt-0.5 text-slate-700 dark:text-slate-200">${{sp.answer}}</div>
                      </div>
                    ` : ''}}
                  </div>
                  <button class="w-full py-1.5 rounded-lg text-xs font-bold osce-rev-btn ${{isRev ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200' : 'bg-purple-700 text-white hover:opacity-90'}}" data-sp="${{sp.id}}">
                    ${{isRev ? 'Hide Diagnosis & Findings' : 'Reveal Diagnosis & OSCE Findings'}}
                  </button>
                </div>
              </div>
            `;
          }}).join('')}}
        </div>
      </div>
    `;
  }}

  return html;
}}

function bindOsceEvents() {{
  document.querySelectorAll('.osce-subtab').forEach(b => b.addEventListener('click', () => {{
    osceState.subTab = b.dataset.osceSub;
    saveOsceState(); renderApp();
  }}));

  document.querySelectorAll('.osce-station-btn').forEach(b => b.addEventListener('click', () => {{
    osceState.stationId = b.dataset.st;
    saveOsceState(); renderApp();
  }}));

  document.querySelectorAll('.osce-score-btn').forEach(b => b.addEventListener('click', () => {{
    const idx = parseInt(b.dataset.idx, 10);
    const val = parseFloat(b.dataset.val);
    if (!osceState.scores[osceState.stationId]) osceState.scores[osceState.stationId] = {{}};
    osceState.scores[osceState.stationId][idx] = val;
    saveOsceState(); renderApp();
  }}));

  const markAll = document.getElementById('osceMarkAllBtn');
  if (markAll) markAll.addEventListener('click', () => {{
    const st = OSCE_STATIONS.find(s => s.id === osceState.stationId) || OSCE_STATIONS[0];
    osceState.scores[st.id] = {{}};
    st.items.forEach((_, idx) => osceState.scores[st.id][idx] = 1);
    saveOsceState(); renderApp();
  }});

  const resetSt = document.getElementById('osceResetStBtn');
  if (resetSt) resetSt.addEventListener('click', () => {{
    osceState.scores[osceState.stationId] = {{}};
    saveOsceState(); renderApp();
  }});

  const tToggle = document.getElementById('osceTimerToggle');
  if (tToggle) tToggle.addEventListener('click', () => {{
    if (osceTimerRunning) {{
      clearInterval(osceTimerInterval); osceTimerRunning = false;
    }} else {{
      osceTimerRunning = true;
      osceTimerInterval = setInterval(() => {{
        if (osceTimerSec > 0) osceTimerSec--;
        else {{ clearInterval(osceTimerInterval); osceTimerRunning = false; }}
        const el = document.getElementById('osceTimerDisplay');
        if (el) el.textContent = formatOsceTime(osceTimerSec);
      }}, 1000);
    }}
    tToggle.textContent = osceTimerRunning ? 'Pause' : 'Start';
  }});

  const tReset = document.getElementById('osceTimerReset');
  if (tReset) tReset.addEventListener('click', () => {{
    clearInterval(osceTimerInterval); osceTimerRunning = false; osceTimerSec = 480;
    const el = document.getElementById('osceTimerDisplay');
    if (el) el.textContent = formatOsceTime(osceTimerSec);
    if (tToggle) tToggle.textContent = 'Start';
  }});

  document.querySelectorAll('.osce-dom-btn').forEach(b => b.addEventListener('click', () => {{
    osceState.domain = b.dataset.dom;
    saveOsceState(); renderApp();
  }}));

  document.querySelectorAll('.osce-rev-btn').forEach(b => b.addEventListener('click', () => {{
    const id = b.dataset.sp;
    osceState.revealed[id] = !osceState.revealed[id];
    saveOsceState(); renderApp();
  }}));

  document.querySelectorAll('.osce-master-btn').forEach(b => b.addEventListener('click', () => {{
    const id = b.dataset.sp;
    osceState.mastered[id] = !osceState.mastered[id];
    saveOsceState(); renderApp();
  }}));

  const revAll = document.getElementById('osceRevealAllBtn');
  if (revAll) revAll.addEventListener('click', () => {{
    const anyHidden = OSCE_SPOTTERS.some(s => !osceState.revealed[s.id]);
    OSCE_SPOTTERS.forEach(s => osceState.revealed[s.id] = anyHidden);
    saveOsceState(); renderApp();
  }});
}}
"""

index_path = os.path.join(SITE_DIR, "index.html")
html = open(index_path, encoding="utf-8").read()

# 1. Insert nav button
nav_anchor = '<button class="nav-btn font-arabic" data-nav="islamic">'
osce_nav = '<button class="nav-btn" data-nav="osce"><i data-lucide="stethoscope" class="w-4 h-4"></i> OSCE <span class="text-[10px] px-1.5 py-0.5 rounded-full bg-teal-500/20 text-teal-700 dark:text-teal-300 font-extrabold">Endo</span></button>\n        '
assert nav_anchor in html, "Nav anchor missing"
if 'data-nav="osce"' not in html:
    html = html.replace(nav_anchor, osce_nav + nav_anchor, 1)

# 2. Insert pane section
pane_anchor = '<section id="pane-islamic" class="app-pane hidden"></section>'
assert pane_anchor in html, "Pane anchor missing"
if 'id="pane-osce"' not in html:
    html = html.replace(pane_anchor, '<section id="pane-osce" class="app-pane hidden"></section>\n    ' + pane_anchor, 1)

# 3. Insert renderApp branch
render_anchor = "} else if (state.activeNav === 'islamic') {"
osce_branch = "} else if (state.activeNav === 'osce') {\n      pane.innerHTML = renderOsceView();\n      bindOsceEvents();\n    } else if (state.activeNav === 'islamic') {"
assert render_anchor in html, "Render anchor missing"
if "state.activeNav === 'osce'" not in html:
    html = html.replace(render_anchor, osce_branch, 1)

# 4. Insert OSCE JS before closing </script>
last_script_end = html.rfind("</script>")
assert last_script_end != -1, "Closing script tag missing"
if "OSCE_STATIONS" not in html:
    html = html[:last_script_end] + "\n" + OSCE_JS + "\n" + html[last_script_end:]

open(index_path, "w", encoding="utf-8").write(html)
open(OUT_HTML, "w", encoding="utf-8").write(html)

# Update sw.js cache version
sw_path = os.path.join(SITE_DIR, "sw.js")
sw = open(sw_path, encoding="utf-8").read()
sw = sw.replace("arcana-y4-sem7-v6", "arcana-y4-sem7-v7")
open(sw_path, "w", encoding="utf-8").write(sw)

# Repackage ZIP
with zipfile.ZipFile(OUT_ZIP, "w", zipfile.ZIP_DEFLATED) as zf:
    for root, _, files in os.walk(SITE_DIR):
        for fn in files:
            full = os.path.join(root, fn)
            rel = os.path.relpath(full, SITE_DIR)
            zf.write(full, rel)

print("Updated index.html:", os.path.getsize(OUT_HTML), "bytes")
print("Updated zip:", os.path.getsize(OUT_ZIP), "bytes")
