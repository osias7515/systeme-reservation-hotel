# -*- coding: utf-8 -*-
"""Génère l'inventaire Word du projet ReHo : chaque dossier, chaque fichier, chaque image.

Arborescence décrite :
    maison-alize/
    ├── README.md
    ├── code/       (api + web)
    └── documents/  (livrables, captures, outils)
"""
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from PIL import Image
import os

HERE = os.path.dirname(os.path.abspath(__file__))      # documents/outils
DOCS = os.path.dirname(HERE)                           # documents
ROOT = os.path.dirname(DOCS)                           # racine maison-alize
OUT = os.path.join(DOCS, "Inventaire-ReHo.docx")
ASSETS = os.path.join(DOCS, "captures-code")
SHOTS = os.path.join(DOCS, "captures-interface")

GREEN = "10241E"
BRASS = "8A6A3A"
INK = "201C18"
ASH = "5F5A52"
CREAM = "F5EFE6"
LINE = "E2D6C2"

doc = Document()

# ---------------------------------------------------------------- page setup
sec = doc.sections[0]
sec.page_width = Cm(21)
sec.page_height = Cm(29.7)
sec.top_margin = Cm(1.9)
sec.bottom_margin = Cm(1.8)
sec.left_margin = Cm(2.2)
sec.right_margin = Cm(2.2)
CONTENT_W = 21 - 4.4  # 16,6 cm

# ---------------------------------------------------------------- styles
normal = doc.styles["Normal"]
normal.font.name = "Calibri"
normal.font.size = Pt(10.5)
normal.font.color.rgb = RGBColor.from_string(INK)
normal.paragraph_format.space_after = Pt(5)
normal.paragraph_format.line_spacing = 1.28

for name, size, color, font, bold in [
    ("Heading 1", 20, GREEN, "Georgia", False),
    ("Heading 2", 13, BRASS, "Calibri", True),
    ("Heading 3", 11, GREEN, "Calibri", True),
]:
    st = doc.styles[name]
    st.font.name = font
    st.font.size = Pt(size)
    st.font.color.rgb = RGBColor.from_string(color)
    st.font.bold = bold
    st.font.italic = False
    st.paragraph_format.keep_with_next = True
    st.paragraph_format.space_before = Pt(10 if name != "Heading 1" else 0)
    st.paragraph_format.space_after = Pt(5)


def shade(cell, color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), color)
    tcPr.append(shd)


def cell_margins(table, top=60, bottom=60, left=100, right=100):
    tblPr = table._tbl.tblPr
    mar = OxmlElement("w:tblCellMar")
    for side, val in (("top", top), ("left", left), ("bottom", bottom), ("right", right)):
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:w"), str(val))
        el.set(qn("w:type"), "dxa")
        mar.append(el)
    tblPr.append(mar)


def para(text="", size=10.5, bold=False, color=INK, italic=False,
         align=None, space_after=5, space_before=0, font="Calibri"):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.space_before = Pt(space_before)
    if align:
        p.alignment = align
    r = p.add_run(text)
    r.font.name = font
    r.font.size = Pt(size)
    r.bold = bold
    r.italic = italic
    r.font.color.rgb = RGBColor.from_string(color)
    return p


def bullet(text, bold_prefix=None, size=10.2):
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(2.5)
    p.paragraph_format.left_indent = Cm(0.7)
    p.paragraph_format.first_line_indent = Cm(-0.35)
    if bold_prefix:
        r = p.add_run(bold_prefix + " ")
        r.bold = True
        r.font.size = Pt(size)
    r = p.add_run(text)
    r.font.size = Pt(size)
    return p


def h1(number, title):
    p = doc.add_paragraph()
    p.paragraph_format.page_break_before = True
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(f"{number:02d}" if number else "")
    r.font.name = "Georgia"
    r.font.size = Pt(13)
    r.font.color.rgb = RGBColor.from_string(BRASS)
    r.bold = True
    p2 = doc.add_paragraph()
    p2.paragraph_format.space_after = Pt(10)
    p2.paragraph_format.keep_with_next = True
    r2 = p2.add_run(title)
    r2.font.name = "Georgia"
    r2.font.size = Pt(21)
    r2.font.color.rgb = RGBColor.from_string(GREEN)
    pPr = p2._p.get_or_add_pPr()
    pbdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "8")
    bottom.set(qn("w:space"), "6")
    bottom.set(qn("w:color"), LINE)
    pbdr.append(bottom)
    pPr.append(pbdr)


def h2(title, page_break=False):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.keep_with_next = True
    if page_break:
        p.paragraph_format.page_break_before = True
    r = p.add_run(title)
    r.font.name = "Calibri"
    r.font.size = Pt(12.5)
    r.bold = True
    r.font.color.rgb = RGBColor.from_string(BRASS)


def code(text, size=8.4):
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = table.cell(0, 0)
    shade(cell, "F4EFE5")
    cell_margins(table, 120, 120, 160, 160)
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.14
    for i, line in enumerate(text.split("\n")):
        r = p.add_run(("" if i == 0 else "\n") + line)
        r.font.name = "Consolas"
        r.font.size = Pt(size)
        r.font.color.rgb = RGBColor.from_string("2A2723")
        # Les caractères de dessin (├ │ └) sont traités comme « East Asian » par
        # Word : sans cette précision, ils changent de police et perdent leurs
        # traits verticaux.
        rPr = r._element.get_or_add_rPr()
        rFonts = rPr.find(qn("w:rFonts"))
        if rFonts is None:
            rFonts = OxmlElement("w:rFonts")
            rPr.append(rFonts)
        rFonts.set(qn("w:eastAsia"), "Consolas")
        rFonts.set(qn("w:cs"), "Consolas")
    doc.add_paragraph().paragraph_format.space_after = Pt(0)


def callout(title, text, fill="EDF2EE", accent=GREEN, size=9.5):
    table = doc.add_table(rows=1, cols=1)
    cell = table.cell(0, 0)
    shade(cell, fill)
    cell_margins(table, 110, 110, 160, 160)
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run(title + "  ")
    r.bold = True
    r.font.size = Pt(size)
    r.font.color.rgb = RGBColor.from_string(accent)
    r2 = p.add_run(text)
    r2.font.size = Pt(size)
    r2.font.color.rgb = RGBColor.from_string("3A352E")
    doc.add_paragraph().paragraph_format.space_after = Pt(0)


def table(headers, rows, widths=None, size=8.6, header_fill=GREEN, first_mono=False,
          folder_rows=()):
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell_margins(t, 45, 45, 85, 85)
    hdr = t.rows[0].cells
    for i, h in enumerate(headers):
        shade(hdr[i], header_fill)
        p = hdr[i].paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(h)
        r.bold = True
        r.font.size = Pt(size - 0.2)
        r.font.color.rgb = RGBColor.from_string("F5EFE6")
    for idx, row in enumerate(rows):
        cells = t.add_row().cells
        is_folder = idx in folder_rows
        for i, val in enumerate(row):
            p = cells[i].paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.1
            r = p.add_run(str(val))
            r.font.size = Pt(size)
            r.font.color.rgb = RGBColor.from_string(INK)
            if first_mono and i == 0:
                r.font.name = "Consolas"
                r.font.size = Pt(size - 0.2)
                r.font.color.rgb = RGBColor.from_string(GREEN)
            if i == 0 and is_folder:
                r.bold = True
            if is_folder:
                shade(cells[i], "F6F1E7")
    if widths:
        for row in t.rows:
            for i, w in enumerate(widths):
                row.cells[i].width = Cm(w)
    for row in t.rows:
        trPr = row._tr.get_or_add_trPr()
        trPr.append(OxmlElement("w:cantSplit"))
    header_trPr = t.rows[0]._tr.get_or_add_trPr()
    header_trPr.append(OxmlElement("w:tblHeader"))
    doc.add_paragraph().paragraph_format.space_after = Pt(0)
    return t


def bar(items):
    """Barre de répartition : une cellule par poste, largeur proportionnelle."""
    total = sum(i[2] for i in items)
    t = doc.add_table(rows=1, cols=len(items))
    t.autofit = False
    tblPr = t._tbl.tblPr
    layout = OxmlElement("w:tblLayout")
    layout.set(qn("w:type"), "fixed")
    tblPr.append(layout)
    cell_margins(t, 140, 140, 110, 110)
    for i, (label, detail, value, fill) in enumerate(items):
        c = t.cell(0, i)
        shade(c, fill)
        c.width = Cm(CONTENT_W * value / total)
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(label + "\n")
        r.font.size = Pt(8.6)
        r.bold = True
        r.font.color.rgb = RGBColor.from_string("F5EFE6")
        r2 = p.add_run(detail)
        r2.font.size = Pt(7.6)
        r2.font.color.rgb = RGBColor.from_string("D9CBB3")
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def image(path, width_cm=None, max_h_cm=18.0, caption=None):
    w, h = Image.open(path).size
    max_w = width_cm if width_cm else CONTENT_W
    scale = min(max_w / w, max_h_cm / h)
    doc.add_picture(path, width=Cm(w * scale))
    doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
    if caption:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(6)
        r = p.add_run(caption)
        r.italic = True
        r.font.size = Pt(8.4)
        r.font.color.rgb = RGBColor.from_string(ASH)


def add_page_number_footer():
    footer = sec.footer
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r = p.add_run("ReHo — Inventaire du projet   ·   page ")
    r.font.size = Pt(8)
    r.font.color.rgb = RGBColor.from_string(ASH)
    run = p.add_run()
    fld1 = OxmlElement("w:fldChar"); fld1.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText"); instr.set(qn("xml:space"), "preserve"); instr.text = "PAGE"
    fld2 = OxmlElement("w:fldChar"); fld2.set(qn("w:fldCharType"), "end")
    run._r.append(fld1); run._r.append(instr); run._r.append(fld2)
    run.font.size = Pt(8)
    run.font.color.rgb = RGBColor.from_string(ASH)


add_page_number_footer()

# ================================================================ COUVERTURE
cover = doc.add_table(rows=1, cols=1)
cell = cover.cell(0, 0)
shade(cell, GREEN)
cell_margins(cover, 700, 700, 500, 500)

p = cell.paragraphs[0]
p.paragraph_format.space_before = Pt(30)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("R E H O")
r.font.name = "Georgia"
r.font.size = Pt(42)
r.font.color.rgb = RGBColor.from_string(CREAM)
r.bold = True

p = cell.add_paragraph()
p.paragraph_format.space_after = Pt(58)
r = p.add_run("HÔTEL BOUTIQUE  ·  COTONOU  ·  BÉNIN")
r.font.size = Pt(9)
r.font.color.rgb = RGBColor.from_string("C9B48A")
r.bold = True

p = cell.add_paragraph()
p.paragraph_format.space_after = Pt(10)
r = p.add_run("Inventaire du projet")
r.font.name = "Georgia"
r.font.size = Pt(31)
r.font.color.rgb = RGBColor.from_string(CREAM)

p = cell.add_paragraph()
p.paragraph_format.space_after = Pt(4)
r = p.add_run("Chaque dossier, chaque fichier,")
r.font.name = "Georgia"
r.font.size = Pt(17)
r.font.color.rgb = RGBColor.from_string(CREAM)
p = cell.add_paragraph()
p.paragraph_format.space_after = Pt(40)
r = p.add_run("chaque image — et à quoi tout sert")
r.font.name = "Georgia"
r.font.size = Pt(17)
r.font.color.rgb = RGBColor.from_string(CREAM)

p = cell.add_paragraph()
p.paragraph_format.space_after = Pt(0)
r = p.add_run("Cartographie complète du dépôt : code/ et documents/")
r.font.size = Pt(10.5)
r.font.color.rgb = RGBColor.from_string("D9CBB3")

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(25)
p.paragraph_format.space_after = Pt(1)
r = p.add_run("Document d’accompagnement")
r.font.size = Pt(9)
r.bold = True
r.font.color.rgb = RGBColor.from_string(BRASS)

p = doc.add_paragraph()
p.paragraph_format.space_after = Pt(12)
r = p.add_run("15 décembre 2026  ·  version 1.0")
r.font.size = Pt(11)
r.font.color.rgb = RGBColor.from_string(ASH)

t = doc.add_table(rows=1, cols=3)
cell_margins(t, 80, 80, 100, 100)
for i, (label, value) in enumerate([
    ("ORGANISATION", "2 dossiers · 112 fichiers"),
    ("IMAGES", "16 PNG + photos distantes"),
    ("BASE", "hotel.sqlite · 5 tables"),
]):
    c = t.cell(0, i)
    p = c.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run(label + "\n")
    r.font.size = Pt(7.5)
    r.bold = True
    r.font.color.rgb = RGBColor.from_string(BRASS)
    r2 = p.add_run(value)
    r2.font.size = Pt(9)
    r2.font.color.rgb = RGBColor.from_string(INK)

# ================================================================ SOMMAIRE
doc.add_paragraph().paragraph_format.page_break_before = True
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(10)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("SOMMAIRE")
r.font.size = Pt(8)
r.bold = True
r.font.color.rgb = RGBColor.from_string(BRASS)

p = doc.add_paragraph()
p.paragraph_format.space_after = Pt(12)
r = p.add_run("Ce que contient cet inventaire")
r.font.name = "Georgia"
r.font.size = Pt(22)
r.font.color.rgb = RGBColor.from_string(GREEN)

sections = [
    ("01", "Vue d’ensemble et arborescence"),
    ("02", "La racine du projet"),
    ("03", "code/api/ — le backend"),
    ("04", "code/web/ — le site et le back-office"),
    ("05", "documents/ — livrables, captures et outils"),
    ("06", "Toutes les images du projet"),
    ("07", "Dossiers et fichiers générés"),
    ("08", "Où regarder pour modifier quoi"),
]
for num, title in sections:
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.tab_stops.add_tab_stop(Cm(1.4))
    r = p.add_run(num + "\t")
    r.font.size = Pt(9)
    r.font.color.rgb = RGBColor.from_string(BRASS)
    r.bold = True
    r2 = p.add_run(title)
    r2.font.size = Pt(11.5)
    r2.font.color.rgb = RGBColor.from_string(INK)

callout("Comment lire ce document.",
        "Le projet est désormais rangé en deux dossiers : code/ contient tout le code du site, "
        "documents/ contient tout le reste (Word, PDF, captures, scripts de production). Chaque section "
        "décrit un dossier réel du disque : les tableaux listent, ligne par ligne, le nom exact du fichier, "
        "son type et sa taille, puis son rôle en une ou deux phrases. Les sous-dossiers apparaissent en gras "
        "sur fond crème. La section 06 rassemble toutes les images et la section 08 sert d’index inversé.")

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(14)
r = p.add_run("Conventions")
r.bold = True
r.font.size = Pt(10.5)
r.font.color.rgb = RGBColor.from_string(GREEN)
bullet("Les chemins sont donnés depuis la racine du projet, qui s’appelle maison-alize sur le disque.", "Chemins. ")
bullet("Les tailles sont celles constatées au 15 décembre 2026, en kilo-octets (Ko).", "Tailles. ")
bullet("« TS » = TypeScript, « TSX » = composant React, « CJS » = script Node, « MD » = Markdown.", "Types. ")
bullet("node_modules, dist et les journaux ne sont pas détaillés fichier par fichier : ils sont recréés "
       "automatiquement (voir section 07).", "Exclusions. ")

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(16)
p.paragraph_format.space_after = Pt(6)
r = p.add_run("Par où commencer")
r.bold = True
r.font.size = Pt(10.5)
r.font.color.rgb = RGBColor.from_string(GREEN)

table(
    ["Vous êtes…", "Commencez par"],
    [
        ["Curieux du projet", "README.md, puis les sections 1 à 3 du dossier de présentation Word."],
        ["À la recherche d’un fichier précis", "La section 08 : l’index inversé donne directement le "
                                               "fichier à ouvrir selon le besoin."],
        ["Chargé de modifier le site", "Les sections 03 et 04 pour la carte du code, puis la section 08 "
                                       "pour le fichier exact."],
        ["Chargé de livrer ou d’archiver", "La section 07 pour savoir ce qui est généré, puis copier code/ "
                                           "et documents/ séparément : le second tient sur une clé USB."],
    ],
    widths=[5.0, 11.6],
    size=8.6,
)

# ================================================================ 01 VUE D'ENSEMBLE
h1(1, "Vue d’ensemble et arborescence")
para("ReHo est un système de réservation pour un hôtel boutique de Cotonou. Le dépôt est maintenant "
     "rangé en deux grandes familles : d’un côté le code qui fait tourner le site, de l’autre les documents "
     "— Word, PDF, captures d’écran et scripts qui produisent ces livrables.", space_after=8)

h2("1.1 — Les deux dossiers en une phrase")
table(
    ["Dossier", "Nature", "Ce qu’il contient"],
    [
        ["code/", "Le site", "Tout ce qui s’exécute : l’API NestJS (code/api/) et le site React avec son "
                             "back-office (code/web/). C’est le seul dossier nécessaire pour lancer le site."],
        ["documents/", "Le reste", "Tout ce qui n’est pas du code exécutable : le dossier de présentation Word, "
                                   "cet inventaire, la documentation HTML et PDF, les captures d’écran, les "
                                   "captures de code et les scripts qui les produisent."],
    ],
    widths=[2.8, 2.6, 11.2],
    folder_rows=(0, 1),
)

h2("1.2 — L’arborescence, commentée")
code(r"""maison-alize/
├── README.md                  présentation, stack, démarrage, routes API
├── code/                      tout le code du site
│   ├── api/                   API NestJS — http://localhost:3001/api
│   │   ├── src/               9 modules métier + main.ts + app.module.ts
│   │   ├── data/              hotel.sqlite, une sauvegarde, outbox/
│   │   ├── .env.example       variables d’environnement documentées
│   │   └── package.json       dépendances et scripts npm
│   └── web/                   site React + Vite — http://localhost:5173
│       ├── src/               pages, composants, contexte, lib, styles
│       ├── index.html         page hôte, polices, métadonnées
│       └── package.json       dépendances et scripts npm
└── documents/                 tout ce qui n’est pas du code
    ├── Dossier-ReHo-Presentation.docx    30 pages de soutenance
    ├── Inventaire-ReHo.docx              ce document
    ├── Documentation-ReHo.html / .pdf    documentation technique
    ├── captures-interface/     8 captures d’écran du site
    ├── captures-code/          8 captures de code + gabarit HTML
    └── outils/                 5 scripts de production documentaire""")

h2("1.3 — Ce que dit la carte d’identité du projet")
table(
    ["Élément", "Valeur"],
    [
        ["Nom du dossier", "maison-alize (marque affichée : ReHo)"],
        ["Organisation", "code/ (api + web) et documents/ (livrables, captures, outils)"],
        ["Nature", "Monolithe modulaire : 1 API + 1 frontend + 1 base de données"],
        ["Langage", "TypeScript partout (backend et frontend)"],
        ["API", "NestJS 11, TypeORM 0.3, SQLite via better-sqlite3, JWT + bcrypt"],
        ["Frontend", "React 19, Vite 7, Tailwind CSS 4, Motion, React Router 7"],
        ["E-mail", "Nodemailer : SMTP réel ou archive locale dans code/api/data/outbox"],
        ["Base actuelle", "12 chambres disponibles, 13 clients, 17 réservations annulées, 0 € actif"],
        ["Volume de code", "112 fichiers suivis, hors node_modules et dist"],
    ],
    widths=[4.0, 12.6],
    size=8.7,
)

callout("À retenir.", "Le dépôt ne contient aucune photo d’hôtel en fichier : les visuels des chambres "
        "sont des URL Unsplash enregistrées dans la base (colonne photos). Les seules images réellement "
        "stockées sur le disque sont les captures de documents/captures-code et documents/captures-interface, "
        "décrites en section 06.")

h2("1.4 — Où sont les 112 fichiers")
table(
    ["Zone", "Fichiers", "Détail"],
    [
        ["Racine", "1", "README.md, la notice du projet."],
        ["code/api/", "47", "38 fichiers dans src/ (modules métier), 7 de configuration, 2 bases SQLite, "
                             "1 journal."],
        ["code/web/", "38", "30 fichiers dans src/ (pages, composants, lib, contexte, styles), 8 de "
                             "configuration et journaux."],
        ["documents/", "26", "4 documents livrés, 9 fichiers dans captures-code/, 8 dans "
                              "captures-interface/, 5 outils dans outils/."],
        ["Total", "112", "Hors node_modules, dist et .git — tous décrits dans les sections suivantes."],
    ],
    widths=[3.2, 2.2, 11.2],
    first_mono=True,
    size=8.6,
)

h2("1.5 — La répartition, en une image")
para("Sur les 112 fichiers du dépôt, tout est soit du code, soit des documents : la racine ne compte "
     "qu’un seul fichier, le README.", size=9.8, space_after=8)
bar([
    ("code/api/", "47 fichiers", 47, GREEN),
    ("code/web/", "38 fichiers", 38, "25443A"),
    ("documents/", "26 fichiers", 26, BRASS),
])
para("Racine : 1 fichier (README.md), invisible à cette échelle.", size=8.4, italic=True, color=ASH,
     space_after=10)

h2("1.6 — Ce que le dépôt ne contient pas")
for text in [
    "node_modules/ (environ 295 Mo à eux deux), dist/, les bases .sqlite et les journaux : tout cela est "
    "recréé par npm ou par l’application, et décrit en section 07.",
    "Aucune photo d’hôtel : les visuels sont des URL Unsplash, listées en section 06.2.",
    "Aucun fichier .env : seuls les deux .env.example sont fournis, pour ne pas livrer de secret.",
    "Aucun historique Git : le dossier n’est pas encore versionné.",
]:
    bullet(text)

# ================================================================ 02 RACINE
h1(2, "La racine du projet")
para("À la racine, on trouve un seul fichier et deux dossiers. C’est le point de départ : le README "
     "explique le projet, code/ contient le site, documents/ contient tout le reste.", space_after=8)

table(
    ["Fichier / dossier", "Type / taille", "À quoi il sert"],
    [
        ["README.md", "MD · 5,9 Ko", "La notice du projet : adresse et contacts de l’hôtel, stack, "
                                     "commandes de démarrage, liste des routes API, arborescence, "
                                     "migration de marque et comptes de démonstration."],
        ["code/", "dossier", "Tout le code du site : l’API dans code/api/ et l’interface dans code/web/. "
                             "Détaillé aux sections 03 et 04."],
        ["documents/", "dossier", "Tous les documents et les images : Word, PDF, HTML, captures d’écran, "
                                  "captures de code et scripts de production. Détaillé en section 05."],
    ],
    widths=[4.0, 2.7, 9.9],
    first_mono=True,
    folder_rows=(1, 2),
)

h2("2.1 — Ce que le README contient réellement")
table(
    ["Partie du README", "Contenu"],
    [
        ["Identité", "ReHo, hôtel boutique, Boulevard de la Marina à Cotonou, +229 21 30 12 40, "
                     "bonjour@reho.bj, fuseau GMT+1."],
        ["Stack", "Tableau des technologies : NestJS/TypeORM/SQLite/JWT côté API ; React/Vite/Tailwind/"
                  "Motion/react-day-picker côté site ; Nodemailer pour l’e-mail."],
        ["Démarrage", "Installation des deux projets, copie du .env.example, lancement de l’API puis du site."],
        ["Routes API", "Liste des points d’entrée publics et protégés, avec la méthode HTTP."],
        ["Arborescence", "Résumé de l’organisation des dossiers code/api/src et code/web/src."],
        ["Migration", "Procédure de renommage de marque (script migrate-reho.cjs) et comptes de démonstration."],
    ],
    widths=[4.3, 12.3],
    size=8.7,
)

h2("2.2 — Les commandes de la racine")
code(r"""# 1) installer et lancer l’API
cd code\api
npm install
npm run start:dev

# 2) installer et lancer le site, dans un second terminal
cd code\web
npm install
npm run dev

# 3) reconstruire les documents
python documents\outils\make-docx.py
python documents\outils\make-inventory-docx.py""")
para("Le README reprend ces commandes. Les captures d’écran et le PDF technique ont leurs propres "
     "scripts, décrits en section 05.4.", size=9.5)

# ================================================================ 03 API
h1(3, "code/api/ — le backend")
para("Le dossier code/api/ est une application NestJS autonome. À sa racine : la configuration du projet, "
     "la base de données, un script de migration et des journaux. Tout le code exécutable est dans "
     "code/api/src/, organisé en modules métier.", space_after=8)

h2("3.1 — Configuration et fichiers de projet")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["package.json", "JSON · 1,2 Ko", "Nom reho-api, scripts build / start / start:dev / start:prod, "
                                          "dépendances NestJS 11, TypeORM, better-sqlite3, bcryptjs, "
                                          "nodemailer, passport-jwt, class-validator."],
        ["package-lock.json", "JSON · 205 Ko", "Arbre exact des dépendances installées (versions verrouillées). "
                                               "Généré par npm, à ne pas éditer à la main."],
        ["tsconfig.json", "JSON · 575 o", "Compilation TypeScript : module CommonJS, cible ES2022, "
                                          "décorateurs activés (nécessaires à NestJS et TypeORM), "
                                          "sortie dans dist/."],
        ["nest-cli.json", "JSON · 171 o", "Réglages du CLI Nest : racine du code src/, suppression de dist/ "
                                          "à chaque build."],
        [".env.example", "ENV · 1,6 Ko", "Modèle de configuration : PORT, DB_TYPE/DATABASE_URL, SEED, "
                                         "JWT_SECRET, SMTP_HOST/PORT/USER/PASS, MAIL_FROM, MAIL_BCC, "
                                         "PUBLIC_WEB_URL, PUBLIC_API_URL. À copier en .env."],
        ["migrate-reho.cjs", "CJS · 5,1 Ko", "Script de migration one-shot exécuté avec node. Il sauvegarde "
                                             "hotel.sqlite, puis renomme la marque et les références, met à "
                                             "jour les comptes et les galeries de photos, sans toucher aux "
                                             "réservations ni aux clients existants."],
        ["server.log", "LOG · 64 Ko", "Journal de sortie de l’API (démarrage, routes, erreurs). Fichier généré, "
                                      "utile au dépannage, sans valeur de code."],
    ],
    widths=[3.6, 2.7, 10.3],
    first_mono=True,
    size=8.5,
)

h2("3.2 — code/api/data/ : la base de données et les archives")
para("Ce dossier est créé automatiquement par l’API au démarrage (mkdirSync dans app.module.ts). "
     "Il contient l’état vivant de l’application.", size=9.8)
table(
    ["Fichier / dossier", "Type / taille", "À quoi il sert"],
    [
        ["hotel.sqlite", "SQLite · 84 Ko", "La base de données réelle. Cinq tables : users, clients, "
                                            "room_categories, rooms, bookings. Contient aujourd’hui 2 comptes, "
                                            "13 clients, 3 catégories, 12 chambres et 17 réservations annulées."],
        ["hotel.backup-1796690523868.sqlite", "SQLite · 84 Ko", "Copie de sécurité créée automatiquement par "
                                                               "migrate-reho.cjs avant la migration de marque. "
                                                               "Le nom contient l’horodatage Unix."],
        ["outbox/", "dossier (vide)", "Boîte d’envoi locale : quand SMTP_HOST n’est pas configuré, chaque ticket "
                                      "est écrit ici en HTML au lieu d’être expédié. Le dossier est vide car les "
                                      "tickets de test ont été nettoyés."],
    ],
    widths=[4.6, 2.7, 9.3],
    first_mono=True,
    folder_rows=(2,),
    size=8.5,
)

h2("3.3 — code/api/src/ : le point d’entrée et l’assemblage")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["main.ts", "TS · 751 o", "Démarre NestJS : préfixe global /api, CORS limité à localhost:5173 et "
                                   "127.0.0.1:5173, ValidationPipe global (whitelist + transformation), "
                                   "écoute sur le port 3001."],
        ["app.module.ts", "TS · 1,4 Ko", "Assemble l’application : choisit SQLite (better-sqlite3, fichier "
                                          "data/hotel.sqlite) ou PostgreSQL selon DB_TYPE, active "
                                          "synchronize, importe les 7 modules fonctionnels, crée data/ si besoin."],
    ],
    widths=[3.4, 2.7, 10.5],
    first_mono=True,
)

h2("3.4 — code/api/src/auth/ : l’authentification interne")
para("Ce module gère la connexion du personnel, la signature du jeton et le contrôle des rôles "
     "(admin, réceptionniste).", size=9.8)
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["auth.controller.ts", "TS · 501 o", "Deux routes : POST /auth/login (public) et GET /auth/me "
                                              "(protégée) qui renvoie l’utilisateur du jeton."],
        ["auth.service.ts", "TS · 1,1 Ko", "Cherche l’utilisateur par e-mail, compare le mot de passe avec "
                                            "bcrypt, puis signe un JWT contenant l’identifiant et le rôle."],
        ["auth.module.ts", "TS · 702 o", "Câble le module : TypeORM pour User, PassportModule, JwtModule "
                                          "avec expiration à 12 h, stratégie et service."],
        ["dto/login.dto.ts", "TS · 172 o", "Contrat de connexion : e-mail valide et mot de passe non vide."],
        ["jwt.strategy.ts", "TS · 987 o", "Extrait le jeton Bearer, vérifie la signature, recharge "
                                           "l’utilisateur en base et l’attache à la requête."],
        ["jwt-auth.guard.ts", "TS · 160 o", "Raccourci du garde Passport : refuse les requêtes sans jeton valide."],
        ["roles.decorator.ts", "TS · 208 o", "Décorateur @Roles('admin') qui déclare les rôles autorisés "
                                              "sur une route."],
        ["roles.guard.ts", "TS · 691 o", "Lit les rôles demandés par le décorateur et les compare au rôle "
                                          "du jeton ; sans rôle déclaré, la route passe."],
    ],
    widths=[3.8, 2.7, 10.1],
    first_mono=True,
    size=8.5,
)

h2("3.5 — code/api/src/rooms/ : chambres et catégories")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["room.entity.ts", "TS · 1,6 Ko", "Deux entités : RoomCategory (slug, nom, description, image, ordre) "
                                           "et Room (numéro unique, nom, catégorie, prix, capacité, surface, "
                                           "lit, description, équipements, photos, statut)."],
        ["rooms.controller.ts", "TS · 1,3 Ko", "Routes publiques GET /rooms/categories, GET /rooms, GET /rooms/:id ; "
                                                "création, modification et suppression réservées à l’admin."],
        ["rooms.service.ts", "TS · 2,6 Ko", "Requêtes typées : tri par catégorie puis numéro, filtre par "
                                             "catégorie et capacité, masquage des chambres non disponibles, CRUD."],
        ["rooms.module.ts", "TS · 514 o", "Déclare le module et enregistre les deux entités auprès de TypeORM."],
        ["dto/room.dto.ts", "TS · 1,6 Ko", "Validation des chambres : prix ≥ 0, capacité ≥ 1, statut parmi "
                                            "available / maintenance / hidden, tableaux d’équipements et de photos."],
    ],
    widths=[3.8, 2.7, 10.1],
    first_mono=True,
    size=8.5,
)

h2("3.6 — code/api/src/clients/ : les fiches clients")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["client.entity.ts", "TS · 757 o", "Table clients : prénom, nom, e-mail unique, téléphone, pièce "
                                            "d’identité, notes, pays, dates de création et de modification."],
        ["clients.controller.ts", "TS · 1,1 Ko", "Routes protégées : liste avec recherche, détail, création, "
                                                  "modification, suppression réservée à l’admin."],
        ["clients.service.ts", "TS · 2,7 Ko", "Recherche par nom ou e-mail, création, mise à jour, suppression "
                                               "et récupération d’une fiche par e-mail (utilisée par la "
                                               "réservation publique)."],
        ["clients.module.ts", "TS · 571 o", "Enregistre l’entité Client et expose le service."],
        ["dto/client.dto.ts", "TS · 835 o", "Validation : prénom et nom obligatoires, e-mail valide, champs "
                                             "optionnels typés."],
    ],
    widths=[3.8, 2.7, 10.1],
    first_mono=True,
    size=8.5,
)

h2("3.7 — code/api/src/bookings/ : le cœur métier")
para("C’est le module le plus important : il décide si une réservation est possible, calcule le prix "
     "définitif et déclenche l’envoi du ticket.", size=9.8)
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["bookings.service.ts", "TS · 10,9 Ko", "Le cœur du métier : création publique et interne dans une "
                                                "transaction, relecture de la chambre, contrôle de capacité, "
                                                "recherche de chevauchement, calcul du total, génération de la "
                                                "référence RHO-, calcul des disponibilités, planning, "
                                                "changements de statut et envoi du ticket."],
        ["bookings.controller.ts", "TS · 2,5 Ko", "Routes : POST /bookings/public, GET /bookings/planning, "
                                                   "liste et détail protégés, GET /bookings/:id/ticket "
                                                   "(page HTML avec vérification de l’e-mail), POST /bookings/:id/ticket "
                                                   "(renvoi), création interne, changement de statut, "
                                                   "modification, suppression admin."],
        ["booking.entity.ts", "TS · 1,2 Ko", "Table bookings : référence unique, chambre et client (clés "
                                              "étrangères), dates d’arrivée et de départ, statut, adultes, "
                                              "enfants, notes, total, horodatages."],
        ["bookings.module.ts", "TS · 706 o", "Enregistre Booking, Room et Client, importe MailModule."],
        ["dto/booking.dto.ts", "TS · 1,8 Ko", "Quatre contrats : CreateBookingDto (interne), PublicBookingDto "
                                               "(site public), UpdateBookingDto et BookingQueryDto, avec "
                                               "validation des dates AAAA-MM-JJ et des entiers positifs."],
    ],
    widths=[3.8, 2.7, 10.1],
    first_mono=True,
    size=8.5,
)

h2("3.8 — code/api/src/availability/ : les disponibilités")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["availability.controller.ts", "TS · 490 o", "GET /availability?checkIn&checkOut&guests : renvoie les "
                                                      "chambres libres, occupées ou trop petites, avec le motif."],
        ["availability.module.ts", "TS · 290 o", "Module léger qui réutilise BookingsService plutôt que de "
                                                  "dupliquer la règle de calcul."],
        ["dto/availability.dto.ts", "TS · 271 o", "Valide les trois paramètres : deux dates et un nombre de "
                                                   "personnes."],
    ],
    widths=[4.2, 2.7, 9.7],
    first_mono=True,
    size=8.5,
)

h2("3.9 — code/api/src/dashboard/ : les indicateurs")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["dashboard.controller.ts", "TS · 391 o", "GET /dashboard/stats, protégé par JWT."],
        ["dashboard.service.ts", "TS · 3,7 Ko", "Calcule l’occupation du soir, les arrivées et départs du jour, "
                                                 "le chiffre d’affaires du mois, les réservations récentes et la "
                                                 "prévision des sept prochains jours."],
        ["dashboard.module.ts", "TS · 539 o", "Enregistre les entités Booking, Client et Room pour les "
                                               "agrégations."],
    ],
    widths=[4.2, 2.7, 9.7],
    first_mono=True,
    size=8.5,
)

h2("3.10 — code/api/src/mail/ : le ticket de séjour")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["mail.service.ts", "TS · 4,7 Ko", "Choisit le transport : SMTP réel si SMTP_HOST existe, sinon mode "
                                            "aperçu. Archive toujours le HTML dans data/outbox, construit le "
                                            "message (objet, texte, pièce jointe ICS) et n’échoue jamais la "
                                            "réservation si l’envoi rate."],
        ["ticket.template.ts", "TS · 10,9 Ko", "Le rendu du ticket : e-mail HTML minimal (client, chambre ou "
                                                "maison, durée en nuits, prix, référence, mention « annulée » le "
                                                "cas échéant), fichier calendrier ICS et page HTML imprimable "
                                                "servie par l’API."],
        ["mail.module.ts", "TS · 182 o", "Déclare et exporte MailService pour les autres modules."],
    ],
    widths=[4.2, 2.7, 9.7],
    first_mono=True,
    size=8.5,
)

h2("3.11 — code/api/src/seed/ : le jeu de démonstration")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["seed.service.ts", "TS · 12,8 Ko", "Crée les données de départ si la table users est vide : 2 comptes "
                                             "(admin et réception), 3 catégories, 12 chambres avec photos et "
                                             "capacités de 5 à 6 personnes, 13 clients et les réservations "
                                             "d’historique. Idempotent : il s’arrête dès qu’un utilisateur existe."],
        ["seed.module.ts", "TS · 498 o", "Enregistre les entités nécessaires au seed."],
    ],
    widths=[4.2, 2.7, 9.7],
    first_mono=True,
    size=8.5,
)

h2("3.12 — code/api/src/users/ et code/api/src/common/")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["users/user.entity.ts", "TS · 535 o", "Table users : e-mail unique, mot de passe haché, prénom, nom, "
                                                "rôle admin ou receptionist, date de création. Aucune route "
                                                "ne l’expose directement."],
        ["common/date.utils.ts", "TS · 1,1 Ko", "Fonctions de dates partagées : date du jour, ajout de jours, "
                                                 "nombre de nuits, validation AAAA-MM-JJ, test de chevauchement "
                                                 "de deux séjours, bornes d’un mois."],
    ],
    widths=[4.2, 2.7, 9.7],
    first_mono=True,
    size=8.5,
)

h2("3.13 — Toutes les routes de l’API")
table(
    ["Méthode et chemin", "Accès", "Rôle"],
    [
        ["POST /api/auth/login", "Public", "Connexion, renvoie un jeton et le profil."],
        ["GET /api/auth/me", "JWT", "Profil de l’utilisateur connecté."],
        ["GET /api/rooms/categories", "Public", "Liste des catégories, triées."],
        ["GET /api/rooms", "Public", "Chambres visibles, filtres catégorie et capacité."],
        ["GET /api/rooms/:id", "Public", "Détail d’une chambre."],
        ["POST · PATCH · DELETE /api/rooms", "Admin", "Création, modification, suppression d’une chambre."],
        ["GET /api/availability", "Public", "Chambres libres pour une plage et un nombre de personnes."],
        ["POST /api/bookings/public", "Public", "Réservation depuis le site, crée le client si besoin."],
        ["GET /api/bookings/planning", "JWT", "Planning entre deux dates."],
        ["GET /api/bookings", "JWT", "Liste filtrable des réservations."],
        ["GET /api/bookings/:id", "JWT", "Détail d’une réservation."],
        ["GET /api/bookings/:id/ticket", "E-mail", "Page HTML imprimable, si l’e-mail correspond au client."],
        ["POST /api/bookings/:id/ticket", "JWT", "Renvoi du ticket par e-mail."],
        ["POST /api/bookings", "JWT", "Création manuelle au comptoir."],
        ["PATCH /api/bookings/:id/status", "JWT", "Changement de statut (arrivée, départ, annulation)."],
        ["PATCH /api/bookings/:id", "JWT", "Modification des dates ou du nombre de personnes."],
        ["DELETE /api/bookings/:id", "Admin", "Suppression définitive."],
        ["GET · POST · PATCH · DELETE /api/clients", "JWT / Admin", "Fiches clients ; suppression réservée à l’admin."],
        ["GET /api/dashboard/stats", "JWT", "Indicateurs du tableau de bord."],
    ],
    widths=[5.6, 2.4, 8.6],
    first_mono=True,
    size=8.2,
)

# ================================================================ 04 WEB
h1(4, "code/web/ — le site et le back-office")
para("Le dossier code/web/ est une application React 19 construite par Vite. Le site public et "
     "l’administration cohabitent dans le même projet : les routes /hotel et /hotel/admin sont simplement "
     "protégées par un contexte d’authentification.", space_after=8)

h2("4.1 — Configuration et fichiers de projet")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["package.json", "JSON · 696 o", "Nom reho-web, scripts dev / build / preview, dépendances React 19, "
                                          "Vite 7, Tailwind 4, Motion, Lenis, react-day-picker, date-fns, "
                                          "lucide-react, React Router 7."],
        ["package-lock.json", "JSON · 90 Ko", "Versions verrouillées des dépendances installées."],
        ["vite.config.ts", "TS · 251 o", "Deux plugins (React et Tailwind) et serveur de développement sur le "
                                          "port 5173 en strictPort."],
        ["tsconfig.json", "JSON · 542 o", "TypeScript strict, JSX react-jsx, module ESNext, aucune émission "
                                           "(Vite compile), portée limitée à src."],
        ["index.html", "HTML · 950 o", "Page hôte : langue française, viewport, theme-color vert, description, "
                                        "préconnexions aux polices et à Unsplash, chargement de Fraunces et "
                                        "Manrope, titre « ReHo — Hôtel boutique »."],
        [".env.example", "ENV · 117 o", "Une seule variable : VITE_API_URL, par défaut http://localhost:3001/api."],
        ["install.log", "LOG · 7,4 Ko", "Journal de npm install (avertissements, versions). Généré."],
        ["vite.log", "LOG · 2,0 Ko", "Journal du serveur Vite. Généré."],
    ],
    widths=[3.6, 2.7, 10.3],
    first_mono=True,
    size=8.5,
)

h2("4.2 — code/web/src/ : le point d’entrée")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["main.tsx", "TSX · 269 o", "Monte React en mode strict, importe le CSS du calendrier puis App et "
                                     "styles.css."],
        ["App.tsx", "TSX · 3,0 Ko", "Déclare toutes les routes : site public sous SiteLayout, /hotel pour la "
                                     "connexion, /hotel/admin/* derrière ProtectedRoute et AdminLayout, plus "
                                     "une page 404."],
        ["styles.css", "CSS · 7,8 Ko", "Le thème Tailwind 4 : palette (ivory, paper, sand, ink, ash, brass, "
                                        "terracotta, night, sea, rose), polices Fraunces et Manrope, ombres, "
                                        "règles de base, styles du calendrier et du bandeau défilant."],
        ["vite-env.d.ts", "TS · 38 o", "Référence des types Vite (import.meta.env)."],
    ],
    widths=[3.6, 2.7, 10.3],
    first_mono=True,
    size=8.5,
)

h2("4.3 — code/web/src/components/ : les briques d’interface")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["SiteLayout.tsx", "TSX · 10,9 Ko", "La coquille du site public : en-tête transparent puis solide au "
                                             "défilement, menu mobile animé, navigation (Chambres, La maison, "
                                             "Expériences), pied de page avec contacts et réseaux."],
        ["AdminLayout.tsx", "TSX · 8,0 Ko", "La coquille du back-office : barre latérale, entrées du menu "
                                             "(tableau de bord, planning, réservations, disponibilités, chambres, "
                                             "clients), date du jour, lien vers le site, déconnexion, menu mobile."],
        ["ProtectedRoute.tsx", "TSX · 547 o", "Garde de route : attend la reprise de session puis redirige vers "
                                               "/hotel si aucun utilisateur n’est connecté."],
        ["RoomCard.tsx", "TSX · 3,3 Ko", "Carte de chambre réutilisable : photo, survol animé, badge de "
                                          "disponibilité, nom, capacité, surface, prix par nuit et lien vers la fiche."],
        ["Reveal.tsx", "TSX · 1,4 Ko", "Deux animations d’apparition au défilement (bloc et image), désactivées "
                                        "si l’utilisateur préfère réduire les animations."],
        ["Marquee.tsx", "TSX · 865 o", "Bandeau sombre défilant avec les mots de la maison (Suites, Spa, Table, "
                                        "Océan, Villas, Jardin…)."],
        ["Preloader.tsx", "TSX · 2,7 Ko", "Écran d’ouverture avec barre de progression, affiché une seule fois "
                                           "par session (clé reho.visited), contournable par ?nopreload."],
        ["SmoothScroll.tsx", "TSX · 1,1 Ko", "Défilement à inertie via Lenis, avec gestion des liens d’ancre ; "
                                              "inactif en mode « réduire les animations »."],
        ["Toast.tsx", "TSX · 2,2 Ko", "Fournisseur de notifications éphémères (succès ou erreur, 4 secondes) "
                                       "utilisé par les écrans d’administration."],
        ["ui.tsx", "TSX · 6,9 Ko", "La boîte à outils visuelle : Spinner, PageLoader, Stat, StatusBadge, Field, "
                                    "Modal, ConfirmDialog, EmptyState, ErrorNote, PageHeader."],
    ],
    widths=[3.8, 2.7, 10.1],
    first_mono=True,
    size=8.5,
)

h2("4.4 — code/web/src/context/ et code/web/src/lib/")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["context/AuthContext.tsx", "TSX · 1,9 Ko", "Le contexte d’authentification : restaure la session au "
                                                     "démarrage en appelant /auth/me, expose login, logout, "
                                                     "l’utilisateur courant et un drapeau ready."],
        ["lib/api.ts", "TS · 2,3 Ko", "Le client HTTP : préfixe d’URL, jeton Bearer en localStorage, "
                                       "normalisation des erreurs, déconnexion automatique sur 401, "
                                       "helpers de session."],
        ["lib/types.ts", "TS · 2,5 Ko", "Les types partagés avec l’API : Catégorie, Chambre, Disponibilité, "
                                         "Réservation, Client, Utilisateur, Statistiques, Planning."],
        ["lib/format.ts", "TS · 2,1 Ko", "Formatage français : prix en euros, dates courtes et longues, "
                                          "numéro et initiale du jour, libellé du mois, nombre de nuits, "
                                          "statuts traduits, nom complet, initiales."],
    ],
    widths=[4.2, 2.7, 9.7],
    first_mono=True,
    size=8.5,
)

h2("4.5 — code/web/src/pages/ : le site public")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["Home.tsx", "TSX · 18,6 Ko", "La page d’accueil éditoriale : hero plein écran avec parallaxe, bandeau "
                                       "de mots, section « La maison », aperçu des catégories chargées depuis "
                                       "l’API, expériences, appel à réserver, formulaire de dates."],
        ["Rooms.tsx", "TSX · 12,3 Ko", "Le catalogue : filtres par catégorie, dates et nombre de personnes, "
                                        "appel à /availability, affichage des chambres libres ou occupées, "
                                        "état vide et gestion d’erreur."],
        ["RoomDetail.tsx", "TSX · 14,1 Ko", "La fiche chambre : galerie de photos, description, équipements, "
                                             "calendrier react-day-picker en français, total calculé en direct, "
                                             "bouton de réservation, chambres similaires."],
        ["BookingPage.tsx", "TSX · 12,5 Ko", "Le formulaire de réservation : coordonnées, sélecteur d’adultes "
                                              "de 1 à 5, acceptation des conditions, POST /bookings/public, "
                                              "redirection vers la confirmation avec la réservation en état."],
        ["Confirmation.tsx", "TSX · 6,5 Ko", "La confirmation : référence, nom complet, chambre, durée, date "
                                              "d’arrivée et prix, lien vers le ticket imprimable et "
                                              "téléchargement du fichier ICS."],
        ["Login.tsx", "TSX · 5,7 Ko", "La page /hotel : visuel d’ambiance, formulaire e-mail et mot de passe, "
                                       "affichage/masquage du mot de passe, redirection vers le tableau de bord."],
    ],
    widths=[3.8, 2.7, 10.1],
    first_mono=True,
    size=8.5,
)

h2("4.6 — code/web/src/pages/admin/ : le back-office")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["Dashboard.tsx", "TSX · 13,3 Ko", "Le tableau de bord : indicateurs du jour (occupation, arrivées, "
                                            "départs, chiffre d’affaires), arrivées et départs à traiter, "
                                            "raccourcis vers la création d’une réservation."],
        ["Planning.tsx", "TSX · 15,2 Ko", "Le planning sur 21 jours : une ligne par chambre, une colonne par "
                                           "jour, navigation mois précédent/suivant, séjours colorés par statut, "
                                           "actions d’arrivée et de départ."],
        ["AdminBookings.tsx", "TSX · 21,5 Ko", "Le plus gros écran : recherche et filtres, liste et détail des "
                                                "réservations, création et modification (avec vérification de "
                                                "disponibilité), changement de statut, renvoi du ticket, "
                                                "suppression, dialogues de confirmation."],
        ["AvailabilityPage.tsx", "TSX · 9,2 Ko", "Le contrôle des disponibilités : choix des dates et du nombre "
                                                  "de personnes, onglets tout / disponible / indisponible, "
                                                  "motif d’indisponibilité et lien vers la réservation."],
        ["AdminRooms.tsx", "TSX · 15,0 Ko", "La gestion des chambres : tableau, recherche, création et "
                                             "modification (catégorie, prix, capacité, surface, lit, statut, "
                                             "équipements, photos), suppression réservée à l’admin."],
        ["AdminClients.tsx", "TSX · 11,7 Ko", "La gestion des clients : recherche, liste, création, modification, "
                                               "suppression, affichage des initiales et des coordonnées."],
    ],
    widths=[3.8, 2.7, 10.1],
    first_mono=True,
    size=8.5,
)

h2("4.7 — Les adresses du site")
table(
    ["URL", "Écran", "Accès"],
    [
        ["/", "Accueil éditorial", "Public"],
        ["/chambres", "Catalogue avec filtres", "Public"],
        ["/chambres/:id", "Fiche chambre et calendrier", "Public"],
        ["/reserver", "Formulaire de réservation", "Public"],
        ["/confirmation", "Récapitulatif après réservation", "Public (état de navigation)"],
        ["/hotel", "Connexion du personnel", "Public"],
        ["/hotel/admin", "Tableau de bord", "Session requise"],
        ["/hotel/admin/planning", "Planning 21 jours", "Session requise"],
        ["/hotel/admin/reservations", "Réservations", "Session requise"],
        ["/hotel/admin/disponibilites", "Disponibilités", "Session requise"],
        ["/hotel/admin/chambres", "Chambres", "Session requise"],
        ["/hotel/admin/clients", "Clients", "Session requise"],
    ],
    widths=[5.6, 8.2, 2.8],
    first_mono=True,
    size=8.5,
)

callout("À savoir.", "Une seule coquille porte les écrans publics (SiteLayout), une seule porte "
        "l’administration (AdminLayout). La différence entre les deux ne tient qu’au garde ProtectedRoute "
        "placé sur /hotel/admin/*, qui vérifie la session avant d’afficher quoi que ce soit — et l’API "
        "vérifie de son côté le jeton JWT sur chaque route protégée.")

h2("4.8 — Ce que chaque écran demande à l’API", page_break=True)
table(
    ["Écran", "Requêtes utilisées"],
    [
        ["Accueil — Home.tsx", "GET /rooms/categories, GET /rooms"],
        ["Catalogue — Rooms.tsx", "GET /rooms/categories, GET /availability"],
        ["Fiche chambre — RoomDetail.tsx", "GET /rooms/:id, GET /availability"],
        ["Réservation — BookingPage.tsx", "POST /bookings/public"],
        ["Confirmation — Confirmation.tsx", "Aucune : elle lit la réservation passée en état de navigation"],
        ["Connexion — Login.tsx", "POST /auth/login, puis GET /auth/me"],
        ["Tableau de bord — Dashboard.tsx", "GET /dashboard/stats, GET /bookings (arrivées et départs du jour)"],
        ["Planning — Planning.tsx", "GET /bookings/planning, GET /rooms"],
        ["Réservations — AdminBookings.tsx", "GET /bookings, GET /clients, GET /rooms ; POST, PATCH et DELETE "
                                             "selon l’action"],
        ["Disponibilités — AvailabilityPage.tsx", "GET /availability, GET /rooms"],
        ["Chambres — AdminRooms.tsx", "GET /rooms, GET /rooms/categories ; POST, PATCH et DELETE"],
        ["Clients — AdminClients.tsx", "GET /clients ; POST, PATCH et DELETE"],
    ],
    widths=[5.8, 10.8],
    first_mono=True,
    size=8.3,
)

h2("4.9 — Les limites assumées")
para("Ces choix sont visibles dans le code et dans les textes du site ; ils sont volontaires, pas "
     "oubliés.", size=9.6, space_after=6)
for text in [
    "Aucun paiement en ligne : le formulaire de réservation l’écrit lui-même (« Aucun prépaiement "
    "aujourd’hui. Le solde est réglé sur place. ») et la fiche chambre annonce une annulation gratuite "
    "jusqu’à 72 h. Aucune passerelle de paiement n’est branchée.",
    "Aucun espace client : il n’y a pas de compte visiteur. Le client retrouve son ticket par le lien "
    "contenu dans l’e-mail, protégé par la vérification de son adresse.",
    "Aucun envoi d’image : les photos sont des URL (section 06.2), l’administration saisit du texte, pas "
    "de téléversement de fichier.",
    "Une seule langue : tous les libellés sont écrits en français directement dans les composants, sans "
    "système de traduction.",
    "Aucun test automatisé : la vérification se fait par le build TypeScript (npx tsc --noEmit) et par "
    "les parcours manuels décrits dans le dossier de présentation.",
]:
    bullet(text)

callout("Pour la suite.", "Les trois chantiers les plus rentables sont le paiement en ligne, l’espace "
        "client et le téléversement des photos. Chacun se branche sur des routes déjà en place : "
        "POST /bookings/public, GET /bookings/:id/ticket et PATCH /rooms/:id.")

# ================================================================ 05 DOCUMENTS
h1(5, "documents/ — livrables, captures et outils")
para("Ce dossier ne contient aucun code exécutable par le site : il rassemble ce qui est remis au jury ou "
     "au client, les images qui illustrent les documents et les scripts qui les fabriquent. Il se suffit à "
     "lui-même : on peut le copier sur une clé sans le reste du projet.", space_after=8)

h2("5.1 — Les documents livrés")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["Dossier-ReHo-Presentation.docx", "DOCX · 3,0 Mo", "Le dossier de soutenance de 30 pages : bilan, "
                                                            "commandes, stack, architecture, sécurité, captures "
                                                            "de code commentées, fiche de révision, script de "
                                                            "démonstration, checklist et annexes."],
        ["Inventaire-ReHo.docx", "DOCX · ce document", "L’inventaire que vous lisez : un tableau par dossier, "
                                                       "la description de chaque fichier et le recensement "
                                                       "complet des images."],
        ["Documentation-ReHo.html", "HTML · 125 Ko", "La documentation technique complète, mise en page pour "
                                                     "l’impression (format A4, marges, pagination). C’est la "
                                                     "source du PDF."],
        ["Documentation-ReHo.pdf", "PDF · 8,9 Mo", "La même documentation exportée en PDF, 54 pages, prête à "
                                                   "être lue ou imprimée."],
    ],
    widths=[4.8, 2.7, 9.1],
    first_mono=True,
    size=8.5,
)

h2("5.2 — documents/captures-code/ : les captures de code")
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["code-shots.html", "HTML · 23 Ko", "Le gabarit stylé (fond sombre, en-tête de fichier, numéros de "
                                             "ligne) dans lequel documents/outils/code-shots.mjs injecte chaque "
                                             "extrait avant la capture. Fichier généré."],
        ["01-bookings-service.png", "PNG · 2120×2992 · 376 Ko", "Création transactionnelle et règle anti-double "
                                                               "réservation (bookings.service.ts)."],
        ["02-auth-service.png", "PNG · 2120×1687 · 212 Ko", "Connexion : comparaison bcrypt et signature du JWT "
                                                            "(auth.service.ts)."],
        ["03-mail-service.png", "PNG · 2120×3203 · 387 Ko", "Envoi du ticket : SMTP réel ou archive locale "
                                                            "(mail.service.ts)."],
        ["04-ticket-template.png", "PNG · 2120×1435 · 199 Ko", "Lien du ticket et fichier calendrier ICS "
                                                               "(ticket.template.ts)."],
        ["05-api-client.png", "PNG · 2120×1645 · 187 Ko", "Client HTTP : jeton, erreurs, déconnexion sur 401 "
                                                          "(lib/api.ts)."],
        ["06-booking-page.png", "PNG · 2120×1435 · 158 Ko", "Envoi du formulaire de réservation "
                                                            "(BookingPage.tsx)."],
        ["07-auth-context.png", "PNG · 2120×2235 · 224 Ko", "Reprise de session au démarrage et drapeau ready "
                                                            "(AuthContext.tsx)."],
        ["08-theme.png", "PNG · 2120×972 · 118 Ko", "Le design system Tailwind 4 et sa palette (styles.css)."],
    ],
    widths=[4.6, 3.2, 8.8],
    first_mono=True,
    size=8.2,
)

h2("5.3 — documents/captures-interface/ : les captures d’écran")
table(
    ["Fichier", "Dimensions · poids", "Ce que la capture montre"],
    [
        ["home-full.png", "1425×5246 · 3,5 Mo", "La page d’accueil entière en pleine hauteur : hero, maison, "
                                                "catégories, expériences, pied de page."],
        ["rooms2.png", "1440×950 · 1,2 Mo", "Le catalogue des chambres avec ses filtres et ses cartes."],
        ["room-301.png", "1440×950 · 1,3 Mo", "La fiche d’une chambre : galerie, description, calendrier et prix."],
        ["admin-dashboard.png", "1440×950 · 99 Ko", "Le tableau de bord du back-office et ses indicateurs."],
        ["admin-planning.png", "1440×950 · 100 Ko", "Le planning sur 21 jours, chambres en lignes et jours en "
                                                    "colonnes."],
        ["admin-bookings.png", "1440×950 · 139 Ko", "La liste des réservations avec filtres et actions."],
        ["login3.png", "1440×950 · 589 Ko", "La page de connexion interne /hotel."],
        ["ticket-email.png", "900×1200 · 51 Ko", "Le ticket de séjour reçu par le client, au format minimal."],
    ],
    widths=[4.0, 4.0, 8.6],
    first_mono=True,
    size=8.4,
)

h2("5.4 — documents/outils/ : les scripts de production")
para("Ces scripts ne font pas tourner l’application : ils fabriquent les documents et les images ci-dessus, "
     "en pilotant Word, Python, Edge/Chrome et le protocole DevTools. Ils sont reproductibles et peuvent être "
     "relancés à tout moment.", size=9.8)
table(
    ["Fichier", "Type / taille", "À quoi il sert"],
    [
        ["make-docx.py", "Python · 68 Ko", "Génère documents/Dossier-ReHo-Presentation.docx avec python-docx : "
                                            "styles maison (Georgia, Calibri, palette ReHo), couverture, "
                                            "tableaux à en-tête répété, encadrés, blocs de code, images et "
                                            "numérotation des pages."],
        ["make-inventory-docx.py", "Python · 28 Ko", "Génère le présent inventaire : un tableau par dossier, la "
                                                      "description de chaque fichier et le recensement complet "
                                                      "des images."],
        ["code-shots.mjs", "Node · 6,4 Ko", "Lit des extraits ciblés dans les fichiers sources (par bornes de "
                                             "texte), les colore, les injecte dans un gabarit HTML puis capture "
                                             "chaque bloc avec Edge pour produire captures-code/01…08.png."],
        ["shot.mjs", "Node · 3,1 Ko", "Capture d’écran d’une URL via le protocole DevTools : largeur, hauteur, "
                                      "mode plein page et connexion admin automatique (--admin, --full)."],
        ["print-pdf.mjs", "Node · 2,8 Ko", "Convertit un fichier HTML local en PDF via DevTools "
                                           "(Page.printToPDF), avec attente du chargement et des polices."],
    ],
    widths=[4.4, 2.8, 9.4],
    first_mono=True,
    size=8.4,
)

h2("5.5 — La chaîne de production des documents")
para("Chaque livrable est produit par un script, jamais écrit à la main : c’est ce qui permet de le "
     "régénérer après une modification du code.", size=9.6, space_after=6)
code(r"""documents/captures-interface/   ←  node documents/outils/shot.mjs <url> <sortie.png> [l] [h]
documents/captures-code/        ←  node documents/outils/code-shots.mjs
Dossier-ReHo-Presentation.docx  ←  python documents/outils/make-docx.py
Inventaire-ReHo.docx            ←  python documents/outils/make-inventory-docx.py
Documentation-ReHo.pdf          ←  node documents/outils/print-pdf.mjs <html> <pdf> [port]""")

h2("5.6 — Ce qu’il faut avoir installé")
table(
    ["Outil", "Sert à", "Utilisé par"],
    [
        ["Python 3 + python-docx", "écrire les fichiers .docx", "make-docx.py et make-inventory-docx.py"],
        ["Pillow", "lire la taille des images pour les mettre à l’échelle", "les deux scripts Python"],
        ["Node.js 20 ou plus", "exécuter les scripts de capture et de PDF", "code-shots.mjs, shot.mjs, print-pdf.mjs"],
        ["Edge ou Chrome", "moteur de rendu piloté par le protocole DevTools", "les trois scripts Node"],
        ["Microsoft Word", "export PDF et comptage des pages (COM)", "make-docx.py, à la demande"],
        ["PyMuPDF", "relire le PDF page par page pour contrôler la mise en page", "contrôle qualité, à la demande"],
    ],
    widths=[4.4, 7.6, 4.6],
    first_mono=True,
    size=8.3,
)

# ================================================================ 06 IMAGES
h1(6, "Toutes les images du projet")
para("Deux familles d’images coexistent : les captures stockées sur le disque (16 fichiers PNG, tous dans "
     "documents/) et les photos de l’hôtel, qui ne sont pas des fichiers mais des URL distantes enregistrées "
     "en base. Cette section recense les deux.", space_after=8)

h2("6.1 — Les 16 images présentes sur le disque")
table(
    ["Image", "Dossier", "Dimensions", "Usage"],
    [
        ["home-full.png", "captures-interface", "1425×5246", "Accueil complet, pour le dossier de présentation."],
        ["rooms2.png", "captures-interface", "1440×950", "Catalogue public."],
        ["room-301.png", "captures-interface", "1440×950", "Fiche chambre et calendrier."],
        ["admin-dashboard.png", "captures-interface", "1440×950", "Tableau de bord admin."],
        ["admin-planning.png", "captures-interface", "1440×950", "Planning 21 jours."],
        ["admin-bookings.png", "captures-interface", "1440×950", "Liste des réservations."],
        ["login3.png", "captures-interface", "1440×950", "Page de connexion /hotel."],
        ["ticket-email.png", "captures-interface", "900×1200", "Ticket de séjour minimal."],
        ["01-bookings-service.png", "captures-code", "2120×2992", "Capture de code commentée, section 6 du dossier."],
        ["02-auth-service.png", "captures-code", "2120×1687", "Capture de code commentée."],
        ["03-mail-service.png", "captures-code", "2120×3203", "Capture de code commentée."],
        ["04-ticket-template.png", "captures-code", "2120×1435", "Capture de code commentée."],
        ["05-api-client.png", "captures-code", "2120×1645", "Capture de code commentée."],
        ["06-booking-page.png", "captures-code", "2120×1435", "Capture de code commentée."],
        ["07-auth-context.png", "captures-code", "2120×2235", "Capture de code commentée."],
        ["08-theme.png", "captures-code", "2120×972", "Capture de code commentée (thème)."],
    ],
    widths=[5.0, 3.0, 2.6, 6.0],
    first_mono=True,
    size=8.2,
)

h2("6.2 — Les photos de l’hôtel (distantes, pas des fichiers)")
para("Les visuels des chambres, des catégories et des ambiances sont des URL Unsplash stockées en base et "
     "dans le code. Ils ne pèsent rien dans le dépôt mais nécessitent une connexion réseau et un droit "
     "d’usage à vérifier avant une mise en production.", size=9.8)
table(
    ["Où elles sont définies", "Ce que couvre le lot"],
    [
        ["code/api/src/seed/seed.service.ts", "Le jeu de démonstration : 3 catégories illustrées et 3 photos "
                                               "par chambre (12 chambres), soit 36 visuels de chambres."],
        ["code/api/migrate-reho.cjs", "La table GALLERIES : réaffecte trois URL de photos par chambre lors de "
                                       "la migration de marque (mêmes identifiants Unsplash)."],
        ["code/api/src/rooms/room.entity.ts", "La colonne photos des chambres et la colonne image des "
                                               "catégories : stockage en simple-json (tableau d’URL), jamais "
                                               "en binaire."],
        ["code/web/src/pages/Home.tsx", "Quatre ambiances de la page d’accueil : hero océan, la maison, les "
                                         "expériences, l’appel à réserver."],
        ["code/web/src/pages/Login.tsx", "Le visuel de fond de la page de connexion."],
        ["Composants et pages", "Les photos sont affichées par RoomCard, RoomDetail, Rooms, Home et l’admin "
                                 "des chambres, avec chargement différé (loading=\"lazy\")."],
    ],
    widths=[5.2, 11.4],
    first_mono=True,
    size=8.5,
)

h2("6.3 — Les URL, telles qu’elles sont écrites")
para("Toutes les photos passent par le même gabarit d’URL Unsplash : identifiant, puis paramètres "
     "auto=format, fit=crop, w= (largeur demandée) et q= (qualité). Le tableau donne les neuf "
     "identifiants utilisés, pour pouvoir les retrouver ou les remplacer.", size=9.6, space_after=8)
table(
    ["Constante", "Identifiant Unsplash", "Fichier"],
    [
        ["IMG.hero", "photo-1566073771259-6a8506099945", "seed.service.ts et Home.tsx (2400 px)"],
        ["IMG.maison", "photo-1600585154340-be6161a56a0c", "seed.service.ts et Home.tsx"],
        ["IMG.experienceSpa", "photo-1544161515-4ab6ce6db874", "seed.service.ts et Home.tsx"],
        ["IMG.experienceOcean", "photo-1507525428034-b723cf961d3e", "seed.service.ts"],
        ["IMG.experienceTable", "photo-1414235077428-338989a2e8c0", "seed.service.ts"],
        ["IMG.cta", "photo-1520250497591-112f2f40a3f4", "seed.service.ts et Home.tsx (2200 px)"],
        ["IMG.ocean", "photo-1519046904884-53103b34b206", "seed.service.ts et Home.tsx (catégorie)"],
        ["IMG.garden", "photo-1598928506311-c55ded91a20c", "seed.service.ts et Home.tsx (catégorie)"],
        ["IMG.villa", "photo-1542314831-068cd1dbfeeb", "seed.service.ts et Home.tsx (catégorie)"],
        ["(sans constante)", "photo-1512918728675-ed5a9ecdebfd", "Login.tsx — fond de la connexion"],
    ],
    widths=[3.9, 7.0, 5.7],
    first_mono=True,
    size=8.3,
)
para("Les galeries des 12 chambres vivent dans la table GALLERIES (trois identifiants par chambre), "
     "recopiée par migrate-reho.cjs. Elles sont donc en base, pas dans le code du frontend : c’est le "
     "back-office qui les modifie ensuite.", size=9.4)

h2("6.4 — Comment lire une URL d’image")
code(r"""https://images.unsplash.com/photo-1542314831-068cd1dbfeeb
        ?auto=format    le CDN sert le meilleur format accepté (WebP, AVIF…)
        &fit=crop       recadre au ratio demandé plutôt que de déformer
        &w=1600         largeur en pixels — c’est ce qui règle le poids
        &q=80           qualité de compression, de 0 à 100""")
para("Le seed demande 1600 px de large pour les chambres, 2400 px pour le hero et 900 px pour les "
     "vignettes de catégories : c’est le seul réglage de performance des photos.", size=9.4)

h2("6.5 — Remplacer les photos par les vôtres")
for text in [
    "Déposer les fichiers dans un dossier public/ que l’on crée dans code/web/ (Vite le sert tel quel à la racine du site).",
    "Mettre à jour la colonne photos des chambres depuis le back-office (Chambres → modifier → champ photos), "
    "avec des chemins comme /photos/chambre-301-1.jpg.",
    "Pour les visuels de l’accueil, remplacer les constantes du haut de Home.tsx et le fond de Login.tsx.",
    "Vérifier ensuite les dimensions : les cartes attendent un ratio paysage, la fiche chambre un format "
    "plus haut pour la galerie.",
]:
    bullet(text)

h2("6.6 — Quatre aperçus", page_break=True)
para("Quatre captures pour donner une idée du produit documenté ; les autres sont visibles dans "
     "documents/captures-interface/ et intégrées au dossier de présentation.", size=9.5, space_after=8)

gallery = [
    ("rooms2.png", "Catalogue — 12 chambres"),
    ("room-301.png", "Fiche chambre et calendrier"),
    ("admin-dashboard.png", "Tableau de bord"),
    ("admin-planning.png", "Planning 21 jours"),
]
for start in (0, 2):
    t = doc.add_table(rows=1, cols=2)
    cell_margins(t, 40, 40, 40, 40)
    for i in range(2):
        img, cap = gallery[start + i]
        c = t.cell(0, i)
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.add_run().add_picture(os.path.join(SHOTS, img), width=Cm(7.6))
        p2 = c.add_paragraph()
        p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p2.add_run(cap)
        r.italic = True
        r.font.size = Pt(8)
        r.font.color.rgb = RGBColor.from_string(ASH)
    doc.add_paragraph().paragraph_format.space_after = Pt(0)

callout("Remarque.", "Aucune de ces captures n’est stockée dans code/web : elles vivent uniquement dans "
        "documents/captures-interface/ et servent au dossier de présentation. Le site, lui, n’a pas de "
        "dossier public/ et charge ses photos à distance.",
        fill="F7EDE4", accent="A4543A")

# ================================================================ 07 GENERES
h1(7, "Dossiers et fichiers générés")
para("Ces éléments ne font pas partie du code écrit à la main : ils sont produits par npm, par Nest, par "
     "Vite ou par l’exécution de l’application. Ils ne doivent pas être versionnés ni documentés ligne par "
     "ligne.", space_after=8)

table(
    ["Élément", "Où", "Origine et rôle"],
    [
        ["node_modules/", "code/api/ et code/web/", "Dépendances npm installées. Plusieurs milliers de fichiers, "
                                                     "recréés par npm install à partir des package-lock.json."],
        ["dist/", "code/api/", "Compilation TypeScript produite par npm run build ; le point d’entrée est "
                                "dist/main.js, lancé par npm run start:prod."],
        ["dist/", "code/web/", "Build statique produit par npm run build (JavaScript, CSS, index.html) ; à servir "
                                "par Nginx, Caddy ou un hébergement classique."],
        ["data/", "code/api/", "Créé au démarrage de l’API (mkdirSync). Contient la base, la sauvegarde et "
                                "l’outbox."],
        ["outbox/", "code/api/data/", "Tickets HTML écrits quand aucun serveur SMTP n’est configuré. Vide après "
                                       "le nettoyage des tests."],
        ["*.log", "code/api/server.log, code/web/install.log, code/web/vite.log", "Journaux d’exécution et "
                                                                                  "d’installation. Utiles au "
                                                                                  "dépannage, sans valeur de code."],
        ["*.sqlite", "code/api/data/", "Base vivante et sauvegarde horodatée. Données, pas du code."],
        [".env", "code/api/ et code/web/ (facultatif)", "Configuration locale créée en copiant .env.example. "
                                                         "Absent du dépôt par sécurité."],
        [".git/", "racine", "Absent : le dossier n’est pas encore un dépôt Git versionné. À initialiser avant "
                             "toute mise en production."],
    ],
    widths=[3.4, 4.8, 8.4],
    first_mono=True,
    size=8.5,
)

h2("7.1 — Bon réflexe avant de livrer")
for text in [
    "Créer un dépôt Git et un .gitignore excluant node_modules, dist, data, *.log et .env.",
    "Copier code/api/data/hotel.sqlite hors du dépôt avant toute manipulation lourde.",
    "Vérifier que code/api/data/outbox ne contient aucun ticket de client réel avant un partage.",
    "Relancer npm install sur une machine vierge pour confirmer que les lockfiles suffisent.",
]:
    bullet(text)

h2("7.2 — Le poids réel de ce qui est généré")
para("Mesuré sur le disque au 15 décembre 2026. Ces chiffres expliquent pourquoi ces dossiers ne se "
     "copient ni ne se versionnent.", size=9.6, space_after=8)
table(
    ["Dossier", "Poids", "Fichiers", "Comment le recréer"],
    [
        ["code/api/node_modules/", "137,7 Mo", "27 185", "npm install dans code/api"],
        ["code/web/node_modules/", "157,4 Mo", "16 879", "npm install dans code/web"],
        ["code/api/dist/", "0,5 Mo", "115", "npm run build dans code/api"],
        ["code/web/dist/", "0,7 Mo", "3", "npm run build dans code/web"],
        ["documents/ (livrables)", "23,6 Mo", "26", "scripts de documents/outils/"],
    ],
    widths=[5.4, 2.4, 2.2, 6.6],
    first_mono=True,
    size=8.4,
)

# ================================================================ 08 INDEX
h1(8, "Où regarder pour modifier quoi")
para("Cet index inversé sert de raccourci : il indique directement le fichier à ouvrir selon le besoin. "
     "Il complète les tableaux descriptifs des sections 03, 04 et 05.", space_after=8)

table(
    ["Je veux…", "Fichier(s) à modifier"],
    [
        ["Changer un prix, une capacité ou une description de chambre", "code/web/src/pages/admin/AdminRooms.tsx "
                                                                        "(données en base) ou "
                                                                        "code/api/src/seed/seed.service.ts (jeu initial)."],
        ["Ajouter ou retirer une chambre", "Back-office → Chambres, ou code/api/src/seed/seed.service.ts pour le seed."],
        ["Changer les photos d’une chambre", "Champ photos dans AdminRooms.tsx ; valeurs initiales dans "
                                              "seed.service.ts et migrate-reho.cjs."],
        ["Modifier le texte du ticket envoyé au client", "code/api/src/mail/ticket.template.ts, puis mail.service.ts "
                                                          "pour la version texte."],
        ["Changer la règle anti-double réservation", "code/api/src/bookings/bookings.service.ts (transaction et "
                                                      "requête de conflit) et code/api/src/common/date.utils.ts "
                                                      "(overlaps)."],
        ["Modifier la confirmation affichée après réservation", "code/web/src/pages/Confirmation.tsx."],
        ["Toucher au formulaire de réservation ou au nombre de personnes", "code/web/src/pages/BookingPage.tsx."],
        ["Changer la palette, les polices ou les ombres", "code/web/src/styles.css (bloc @theme)."],
        ["Modifier le menu du site ou du back-office", "code/web/src/components/SiteLayout.tsx et AdminLayout.tsx."],
        ["Ajouter une page ou une route", "code/web/src/App.tsx, puis le fichier dans code/web/src/pages/."],
        ["Changer les indicateurs du tableau de bord", "code/api/src/dashboard/dashboard.service.ts et "
                                                        "code/web/src/pages/admin/Dashboard.tsx."],
        ["Passer à PostgreSQL", "code/api/.env : DB_TYPE=postgres et DATABASE_URL ; app.module.ts choisit le driver."],
        ["Configurer un vrai envoi d’e-mails", "code/api/.env : SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM."],
        ["Régénérer le dossier de présentation Word", "python documents/outils/make-docx.py."],
        ["Régénérer les captures de code", "node documents/outils/code-shots.mjs (Edge doit écouter sur le port CDP)."],
        ["Régénérer cet inventaire", "python documents/outils/make-inventory-docx.py."],
        ["Reprendre une capture d’écran", "node documents/outils/shot.mjs <url> <sortie.png> [largeur] [hauteur]."],
        ["Refaire le PDF de la documentation", "node documents/outils/print-pdf.mjs documents/Documentation-ReHo.html "
                                                "documents/Documentation-ReHo.pdf."],
    ],
    widths=[6.6, 10.0],
    size=8.3,
)

para("")
callout("En résumé.", "Le dépôt s’explique en deux dossiers et quatre gestes : code/ contient tout ce qui "
        "fait tourner le site (api/ pour la règle métier et la base, web/ pour tout ce que l’on voit) ; "
        "documents/ contient tout ce qui se lit, s’imprime ou s’archive. Les images locales ne sont que des "
        "captures ; les photos de l’hôtel vivent en base sous forme d’URL.", size=9.6)

doc.save(OUT)
print("OK ->", OUT)
