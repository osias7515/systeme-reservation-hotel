# -*- coding: utf-8 -*-
"""Génère le dossier Word de présentation ReHo."""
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
OUT = os.path.join(DOCS, "Dossier-ReHo-Presentation.docx")
ASSETS = os.path.join(DOCS, "captures-code")
SHOTS = os.path.join(DOCS, "captures-interface")

GREEN = "10241E"
GREEN_SOFT = "1B332B"
BRASS = "8A6A3A"
INK = "201C18"
ASH = "5F5A52"
CREAM = "F5EFE6"
CREAM_SOFT = "FBF8F2"
LINE = "E2D6C2"

doc = Document()

# ---------------------------------------------------------------- page setup
sec = doc.sections[0]
sec.page_width = Cm(21)
sec.page_height = Cm(29.7)
sec.top_margin = Cm(2)
sec.bottom_margin = Cm(1.9)
sec.left_margin = Cm(2.2)
sec.right_margin = Cm(2.2)
CONTENT_W = 21 - 4.4  # 16.6 cm

# ---------------------------------------------------------------- base styles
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


def rich(parts, size=10.5, space_after=5, align=None):
    """parts = [(texte, gras, couleur|None)]"""
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(space_after)
    if align:
        p.alignment = align
    for text, bold, color in parts:
        r = p.add_run(text)
        r.font.name = "Calibri"
        r.font.size = Pt(size)
        r.bold = bold
        if color:
            r.font.color.rgb = RGBColor.from_string(color)
    return p


def bullet(text, bold_prefix=None, size=10.5):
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
    # filet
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


def h3(title):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(title)
    r.font.name = "Calibri"
    r.font.size = Pt(10.5)
    r.bold = True
    r.font.color.rgb = RGBColor.from_string(GREEN)


def code(text, size=8.6):
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = table.cell(0, 0)
    shade(cell, "F4EFE5")
    cell_margins(table, 120, 120, 160, 160)
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.12
    for i, line in enumerate(text.split("\n")):
        r = p.add_run(("" if i == 0 else "\n") + line)
        r.font.name = "Consolas"
        r.font.size = Pt(size)
        r.font.color.rgb = RGBColor.from_string("2A2723")
    doc.add_paragraph().paragraph_format.space_after = Pt(0)


def callout(title, text, fill="EDF2EE", accent=GREEN):
    table = doc.add_table(rows=1, cols=1)
    cell = table.cell(0, 0)
    shade(cell, fill)
    cell_margins(table, 110, 110, 160, 160)
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run(title + "  ")
    r.bold = True
    r.font.size = Pt(9.6)
    r.font.color.rgb = RGBColor.from_string(accent)
    r2 = p.add_run(text)
    r2.font.size = Pt(9.6)
    r2.font.color.rgb = RGBColor.from_string("3A352E")
    doc.add_paragraph().paragraph_format.space_after = Pt(0)


def table(headers, rows, widths=None, size=9.0, header_fill=GREEN):
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell_margins(t, 50, 50, 90, 90)
    hdr = t.rows[0].cells
    for i, h in enumerate(headers):
        shade(hdr[i], header_fill)
        p = hdr[i].paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(h)
        r.bold = True
        r.font.size = Pt(size - 0.3)
        r.font.color.rgb = RGBColor.from_string("F5EFE6")
    for row in rows:
        cells = t.add_row().cells
        for i, val in enumerate(row):
            p = cells[i].paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.1
            r = p.add_run(str(val))
            r.font.size = Pt(size)
            r.font.color.rgb = RGBColor.from_string(INK)
    if widths:
        for row in t.rows:
            for i, w in enumerate(widths):
                row.cells[i].width = Cm(w)
    # Éviter qu'une ligne soit coupée entre deux pages et répéter l'en-tête.
    for row in t.rows:
        trPr = row._tr.get_or_add_trPr()
        trPr.append(OxmlElement("w:cantSplit"))
    header_trPr = t.rows[0]._tr.get_or_add_trPr()
    header_trPr.append(OxmlElement("w:tblHeader"))
    doc.add_paragraph().paragraph_format.space_after = Pt(0)
    return t


def qa(question, answer):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(5)
    p.paragraph_format.space_after = Pt(1.5)
    p.paragraph_format.keep_with_next = True
    r = p.add_run("Q  ")
    r.bold = True
    r.font.size = Pt(9.2)
    r.font.color.rgb = RGBColor.from_string(BRASS)
    r2 = p.add_run(question)
    r2.bold = True
    r2.font.size = Pt(10)
    r2.font.color.rgb = RGBColor.from_string(GREEN)
    p2 = doc.add_paragraph()
    p2.paragraph_format.space_after = Pt(4)
    p2.paragraph_format.left_indent = Cm(0.55)
    r3 = p2.add_run(answer)
    r3.font.size = Pt(9.8)
    r3.font.color.rgb = RGBColor.from_string("3A352E")


def image(path, width_cm=None, max_h_cm=19.5, caption=None):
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
        r.font.size = Pt(8.6)
        r.font.color.rgb = RGBColor.from_string(ASH)


def add_page_number_footer():
    footer = sec.footer
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r = p.add_run("ReHo — Dossier de présentation   ·   page ")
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
p.paragraph_format.space_after = Pt(60)
r = p.add_run("HÔTEL BOUTIQUE  ·  COTONOU  ·  BÉNIN")
r.font.size = Pt(9)
r.font.color.rgb = RGBColor.from_string("C9B48A")
r.bold = True

p = cell.add_paragraph()
p.paragraph_format.space_after = Pt(10)
r = p.add_run("Dossier de présentation")
r.font.name = "Georgia"
r.font.size = Pt(30)
r.font.color.rgb = RGBColor.from_string(CREAM)

p = cell.add_paragraph()
p.paragraph_format.space_after = Pt(4)
r = p.add_run("Bilan du projet, guide de lancement,")
r.font.name = "Georgia"
r.font.size = Pt(17)
r.font.color.rgb = RGBColor.from_string(CREAM)
p = cell.add_paragraph()
p.paragraph_format.space_after = Pt(40)
r = p.add_run("choix techniques et fiche de révision")
r.font.name = "Georgia"
r.font.size = Pt(17)
r.font.color.rgb = RGBColor.from_string(CREAM)

p = cell.add_paragraph()
p.paragraph_format.space_after = Pt(0)
r = p.add_run("Système de réservation — du site public au back-office")
r.font.size = Pt(10.5)
r.font.color.rgb = RGBColor.from_string("D9CBB3")

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(25)
p.paragraph_format.space_after = Pt(1)
r = p.add_run("Document de soutenance")
r.font.size = Pt(9)
r.bold = True
r.font.color.rgb = RGBColor.from_string(BRASS)

p = doc.add_paragraph()
p.paragraph_format.space_after = Pt(12)
r = p.add_run("14 décembre 2026  ·  version 1.0")
r.font.size = Pt(11)
r.font.color.rgb = RGBColor.from_string(ASH)

# petit tableau d'identité
t = doc.add_table(rows=1, cols=3)
cell_margins(t, 80, 80, 100, 100)
for i, (label, value) in enumerate([
    ("PROJET", "ReHo Reservation System"),
    ("STACK", "NestJS · React · SQLite"),
    ("PÉRIMÈTRE", "Site public + back-office"),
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
r = p.add_run("Ce que contient ce dossier")
r.font.name = "Georgia"
r.font.size = Pt(22)
r.font.color.rgb = RGBColor.from_string(GREEN)

sections = [
    ("01", "Bilan global du projet"),
    ("02", "Lancer le site : commandes et URLs"),
    ("03", "Pourquoi cette stack ?"),
    ("04", "Architecture, modules et flux"),
    ("05", "Sécurité, qualité et tests"),
    ("06", "Captures de code commentées"),
    ("07", "Fiche de révision — questions / réponses"),
    ("08", "Script de démonstration en 10 minutes"),
    ("09", "Checklist avant la soutenance"),
    ("10", "Commandes utiles et annexes"),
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

callout("À retenir.", "Le site est un MVP avancé, fonctionnel et documenté : il couvre tout le parcours "
        "d’une réservation, du site public jusqu’au back-office, avec une règle anti-double réservation "
        "vérifiée côté serveur. Les limites restantes sont celles d’un déploiement de production "
        "(sauvegardes, SMTP réel, tests automatisés, HTTPS).")

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(16)
r = p.add_run("Comment lire ce dossier")
r.bold = True
r.font.size = Pt(10.5)
r.font.color.rgb = RGBColor.from_string(GREEN)
para("Les sections 1 à 5 dressent le bilan et expliquent les choix. La section 6 rassemble les captures "
     "de code, la section 7 sert de fiche de révision, la section 8 propose un script de démonstration "
     "et la section 10 regroupe les commandes d’exploitation.", size=9.8)

# ================================================================ 01 BILAN
h1(1, "Bilan global du projet")
para("ReHo est un système de réservation complet conçu pour un hôtel boutique de Cotonou. Il réunit "
     "trois applications dans un seul dépôt : un site public de présentation et de réservation, une API "
     "métier sécurisée, et un back-office de gestion quotidienne (planning, réservations, chambres, clients). "
     "La base de données est créée et maintenue par le code, sans outil graphique.", space_after=8)

h2("1.1 — Les chiffres clés")
table(
    ["Indicateur", "Valeur actuelle"],
    [
        ["Utilisateurs internes", "2 comptes (1 administrateur, 1 réceptionniste)"],
        ["Clients enregistrés", "13 fiches clients"],
        ["Catégories de chambres", "3 (Océan, Jardin, Villas)"],
        ["Chambres", "12 au total, toutes disponibles ; capacité de 5 à 6 personnes"],
        ["Réservations", "17 réservations historiques, toutes annulées — aucune réservation active"],
        ["Chiffre d’affaires", "0 € de séjours actifs (25 050 € de volume historique, annulé)"],
        ["Photos", "36 visuels de chambres + 9 visuels d’accueil et de catégories"],
        ["Build frontend", "634 Ko de JavaScript (193 Ko gzip) et 74 Ko de CSS (13 Ko gzip)"],
    ],
    widths=[5.4, 11.2],
)

h2("1.2 — Ce qui fonctionne aujourd’hui")
for text in [
    ("Site public. ", "Accueil éditorial, catalogue filtré, fiche chambre avec galerie et calendrier, "
     "formulaire de réservation, page de confirmation."),
    ("Réservation. ", "Création côté serveur, calcul du total, contrôle de capacité, contrôle de disponibilité "
     "et génération d’une référence RHO-."),
    ("Anti-double réservation. ", "Conflit détecté en base sur le chevauchement réel des nuits, hors annulations, "
     "avec réponse HTTP 409."),
    ("Back-office. ", "Connexion, tableau de bord, planning mensuel, liste et détail des réservations, "
     "disponibilités, chambres, clients."),
    ("E-mail. ", "Ticket HTML minimal (client, chambre ou maison, durée, prix), lien imprimable et "
     "fichier ICS ajouté en pièce jointe. Sans SMTP, le ticket est archivé localement."),
    ("Exploitation. ", "Seed idempotent, sauvegarde du fichier SQLite, bascule PostgreSQL prévue par variable "
     "d’environnement."),
]:
    bullet(text[1], text[0])

h2("1.3 — Les points forts")
for title, text in [
    ("Cohérence technique.", "Un seul langage, TypeScript, du backend au frontend. Les types de l’API se "
     "retrouvent dans les écrans, ce qui limite les erreurs de contrat."),
    ("Règle métier centralisée.", "La disponibilité n’est jamais décidée par le navigateur : elle est vérifiée "
     "dans une transaction, avec la même condition que le calcul des disponibilités."),
    ("Parcours complet.", "Le client réserve sans compte, reçoit un ticket, et l’hôtel gère ensuite l’arrivée, "
     "le séjour et le départ depuis le back-office."),
    ("Design soigné.", "Identité visuelle cohérente, animations discrètes, respect de la préférence "
     "« réduire les animations », interface responsive."),
    ("Base saine.", "Les 17 réservations de démonstration ont été annulées et les 12 chambres "
     "remises en disponibilité : la base est prête pour les vraies réservations, sans perdre l’historique."),
    ("Documentation.", "Un PDF technique de 54 pages et ce dossier de soutenance accompagnent le code."),
]:
    bullet(text, title)

h2("1.4 — Les limites, dites honnêtement")
table(
    ["Limite", "Impact", "Parade recommandée"],
    [
        ["SQLite en fichier unique", "Un seul serveur applicatif ; pas de haute disponibilité.",
         "Passer à PostgreSQL (déjà supporté par DB_TYPE=postgres)."],
        ["synchronize: true", "TypeORM peut modifier le schéma sans revue en production.",
         "Générer des migrations versionnées et désactiver synchronize."],
        ["Pas de tests automatisés", "Les régressions sont détectées manuellement.",
         "Ajouter Jest sur les services et Playwright sur le parcours."],
        ["Jeton JWT en localStorage", "Exposition en cas de faille XSS.",
         "Passer à un cookie httpOnly + SameSite, ou à un refresh token."],
        ["SMTP non configuré", "Les tickets sont générés mais pas envoyés.",
         "Renseigner SMTP_HOST et tester avec un compte réel."],
        ["Photos distantes (Unsplash)", "Dépendance réseau et droits d’usage à vérifier.",
         "Héberger les visuels définitifs sur le domaine de l’hôtel."],
        ["Pas de paiement en ligne", "La réservation est une demande confirmée par l’hôtel.",
         "Intégrer Mobile Money (MTN, Moov) et/ou un prestataire carte."],
        ["Sauvegardes manuelles", "Perte possible entre deux copies.",
         "Planifier une copie quotidienne et une rétention de 30 jours."],
        ["Pas de limitation de débit", "Formulaires exposés au spam.",
         "Ajouter un rate limit sur /bookings/public et un captcha."],
    ],
    widths=[4.1, 6.2, 6.3],
    size=8.7,
)

h2("1.5 — Bilan en une phrase")
callout("Verdict.", "Le projet est un MVP avancé, solide pour un établissement unique : il est démontrable, "
        "cohérent et déjà exploitable en local. Pour une mise en production réelle, il manque surtout des "
        "briques d’exploitation (SMTP, sauvegardes, HTTPS, supervision) et une suite de tests automatisés.")

h2("1.6 — Recommandations priorisées")
table(
    ["Priorité", "Action", "Pourquoi"],
    [
        ["P0", "Configurer SMTP et tester un envoi réel", "Le ticket est la preuve de réservation pour le client."],
        ["P0", "Sauvegarde quotidienne + test de restauration", "La base contient les réservations et les clients."],
        ["P0", "Changer les mots de passe et le secret JWT", "Les valeurs actuelles sont des valeurs de démonstration."],
        ["P1", "Migrations TypeORM + PostgreSQL", "Fiabilité et montée en charge."],
        ["P1", "Tests Jest + Playwright", "Sécuriser les évolutions du parcours de réservation."],
        ["P1", "HTTPS + en-têtes de sécurité", "Protéger les identifiants et les données clients."],
        ["P2", "Paiement Mobile Money", "Réduire les réservations non honorées."],
        ["P2", "Tarifs saisonniers et codes promo", "Répondre aux besoins commerciaux de l’hôtel."],
    ],
    widths=[2.0, 8.0, 6.6],
)

# ================================================================ 02 COMMANDES
h1(2, "Lancer le site : commandes et URLs")
para("Deux serveurs doivent tourner en parallèle : l’API sur le port 3001 et le frontend sur le port 5173. "
     "Le frontend appelle l’API en HTTP ; sans l’API, il affiche un message explicite au lieu d’une page blanche.")

h2("2.1 — Prérequis")
table(
    ["Élément", "Version utilisée", "Remarque"],
    [
        ["Node.js", "24.18.0", "Node 20 ou supérieur recommandé."],
        ["npm", "11.16.0", "Fourni avec Node."],
        ["Système", "Windows 11", "Les commandes PowerShell sont fournies ; elles existent aussi en bash."],
        ["Ports libres", "3001 et 5173", "Vérifier qu’aucun autre processus ne les occupe."],
    ],
    widths=[4.0, 4.4, 8.2],
)

h2("2.2 — Installation, une seule fois")
code(r"""# Depuis la racine du projet
cd maison-alize

# 1) Dépendances du backend
cd code\api
npm install
Copy-Item .env.example .env      # facultatif : valeurs par défaut sinon

# 2) Dépendances du frontend
cd ..\web
npm install""")
para("Le fichier .env permet de changer le port, le moteur de base, le secret JWT et le serveur SMTP. "
     "S’il est absent, l’API utilise SQLite, le port 3001 et le mode aperçu pour les e-mails.", size=9.5)

h2("2.3 — Démarrer le backend (terminal 1)")
code(r"""cd maison-alize\code\api
npm run start:dev""")
para("NestJS compile en mode watch et redémarre à chaque modification. L’API répond sur "
     "http://localhost:3001/api. La base et le jeu de démonstration sont créés au premier démarrage "
     "si la table users est vide.", size=9.5)

h2("2.4 — Démarrer le frontend (terminal 2)")
code(r"""cd maison-alize\code\web
npm run dev""")
para("Vite affiche l’adresse http://localhost:5173. Le site public est à la racine, le back-office "
     "à /hotel, et l’administration à /hotel/admin après connexion.", size=9.5)

h2("2.5 — Adresses et comptes")
table(
    ["Accès", "URL", "Identifiants"],
    [
        ["Site public", "http://localhost:5173", "Aucun compte nécessaire"],
        ["Réservation", "http://localhost:5173/reserver", "Aucun compte nécessaire"],
        ["Connexion interne", "http://localhost:5173/hotel", "admin@reho.bj / admin1234"],
        ["Réception", "http://localhost:5173/hotel", "reception@reho.bj / reception1234"],
        ["Tableau de bord", "http://localhost:5173/hotel/admin", "Session interne requise"],
        ["API", "http://localhost:3001/api", "JWT pour les routes protégées"],
    ],
    widths=[4.4, 7.4, 4.8],
)
callout("Important.", "Ces comptes sont des comptes de démonstration et ne sont plus affichés dans l’interface. "
        "Ils doivent être remplacés avant toute mise en ligne.", fill="F7EDE4", accent="A4543A")

h2("2.6 — Build de production")
code(r"""# Backend
cd maison-alize\code\api
npm run build
npm run start:prod        # exécute dist/main.js

# Frontend
cd ..\web
npm run build             # vérifie TypeScript puis génère dist/
npm run preview           # prévisualisation locale du build""")
para("Le build frontend produit un dossier code/web/dist à servir par un serveur statique (Nginx, Caddy, "
     "hébergement classique). L’API doit alors être joignable depuis le navigateur et son URL renseignée "
     "dans VITE_API_URL.", size=9.5)

h2("2.7 — Variables d’environnement utiles")
table(
    ["Variable", "Rôle", "Valeur par défaut"],
    [
        ["PORT", "Port de l’API", "3001"],
        ["DB_TYPE", "Moteur de base : sqlite ou postgres", "sqlite"],
        ["DATABASE_URL", "Connexion PostgreSQL si DB_TYPE=postgres", "—"],
        ["JWT_SECRET", "Secret de signature des jetons", "valeur de développement"],
        ["SMTP_HOST", "Serveur d’envoi des tickets", "absent → mode aperçu"],
        ["SMTP_PORT / SMTP_USER / SMTP_PASS", "Paramètres du compte SMTP", "587 / — / —"],
        ["MAIL_FROM", "Expéditeur affiché", "ReHo <reservation@reho.bj>"],
        ["PUBLIC_WEB_URL / PUBLIC_API_URL", "URLs utilisées dans le ticket", "localhost"],
        ["VITE_API_URL", "URL de l’API côté frontend", "http://localhost:3001/api"],
    ],
    widths=[5.4, 7.6, 3.6],
    size=8.8,
)

h2("2.8 — Dépannage rapide", page_break=True)
table(
    ["Symptôme", "Cause probable", "Solution"],
    [
        ["« Impossible de joindre le serveur »", "L’API n’est pas démarrée.", "Lancer npm run start:dev dans code/api."],
        ["EADDRINUSE sur 3001 ou 5173", "Un ancien processus occupe le port.", "netstat -ano | findstr :3001 puis taskkill /PID <pid> /F."],
        ["Page blanche après npm install", "Dépendances incomplètes.", "Supprimer node_modules et relancer npm install."],
        ["Connexion refusée (401)", "Jeton expiré (12 h) ou mauvais mot de passe.", "Se reconnecter sur /hotel."],
        ["Aucun e-mail reçu", "SMTP non configuré.", "Consulter code/api/data/outbox ou renseigner SMTP_HOST."],
        ["Base vide au démarrage", "Fichier supprimé ou SEED=false.", "Laisser le seed s’exécuter ou restaurer une sauvegarde."],
    ],
    widths=[5.0, 5.4, 6.2],
    size=8.8,
)

h2("2.9 — Vérifier que tout tourne")
para("Trois commandes suffisent pour confirmer que l’API, le site et l’authentification répondent avant "
     "une démonstration.", size=9.5)
code(r"""# API : doit renvoyer 200 et la liste des chambres
Invoke-WebRequest http://localhost:3001/api/rooms | Select-Object StatusCode

# Frontend : doit renvoyer 200
Invoke-WebRequest http://localhost:5173 | Select-Object StatusCode

# Connexion interne : doit renvoyer un jeton
$body = @{ email = 'admin@reho.bj'; password = 'admin1234' } | ConvertTo-Json
Invoke-RestMethod http://localhost:3001/api/auth/login -Method Post `
  -ContentType 'application/json' -Body $body""")
h1(3, "Pourquoi cette stack ?")
para("Chaque brique a été choisie pour une contrainte concrète du projet : un seul développeur, un hôtel "
     "de taille moyenne, un besoin de fiabilité sur les réservations et une démonstration rapide. "
     "Le tableau ci-dessous donne l’argument à retenir pour chaque choix.")

table(
    ["Brique", "Rôle", "Pourquoi ce choix", "Alternative écartée"],
    [
        ["TypeScript", "Langage", "Typage partagé entre API et interface, refactoring sûr, erreurs détectées au build.", "JavaScript pur"],
        ["NestJS 11", "Framework API", "Modules, injection de dépendances, guards et validation globale : structure lisible.", "Express brut"],
        ["TypeORM 0.3", "Accès aux données", "Les entités décrivent le schéma ; relations et transactions intégrées.", "SQL écrit à la main"],
        ["SQLite + better-sqlite3", "Base de données", "Zéro administration, fichier unique, rapide pour un établissement.", "PostgreSQL (supporté)"],
        ["React 19", "Interface", "Composants réutilisables, écosystème mature, rendu déclaratif.", "Vue, Svelte"],
        ["Vite 7", "Build frontend", "Démarrage instantané, HMR, configuration minimale.", "Create React App"],
        ["Tailwind 4", "CSS", "Tokens @theme, classes utilitaires, CSS final compact.", "CSS-in-JS"],
        ["React Router 7", "Navigation", "Routes imbriquées et layouts sans rechargement.", "TanStack Router"],
        ["Motion", "Animations", "API déclarative et respect de useReducedMotion.", "CSS seul"],
        ["react-day-picker", "Calendrier", "Accessible, léger, français, thème personnalisable.", "Datepicker maison"],
        ["date-fns", "Dates", "Manipulation immutable, locale FR, arbre-shakeable.", "Moment.js"],
        ["Lenis", "Défilement", "Inertie douce et cohérente avec l’identité visuelle.", "Scroll natif"],
        ["JWT + bcrypt", "Authentification", "API stateless, mots de passe hachés avec sel.", "Sessions serveur"],
        ["Nodemailer", "E-mail", "Standard SMTP, pièces jointes ICS, mode test jsonTransport.", "API tierce"],
        ["class-validator", "Validation", "DTO déclaratifs, messages d’erreur automatiques.", "Validation manuelle"],
        ["lucide-react", "Icônes", "Icônes légères, cohérentes, tree-shakeables.", "Font Awesome"],
    ],
    widths=[3.4, 3.3, 7.1, 2.8],
    size=8.2,
)

h2("3.1 — Les trois questions classiques du jury")
rich([("« Pourquoi ne pas avoir utilisé WordPress ou Wix ? » ", True, GREEN),
      ("Parce que le cœur du besoin est une règle métier : empêcher deux réservations de se chevaucher. "
       "Un CMS généraliste aurait demandé des extensions fragiles, sans contrôle réel sur la transaction ni "
       "sur le modèle de données.", False, None)])
rich([("« Pourquoi SQLite et pas MySQL dès le départ ? » ", True, GREEN),
      ("Un hôtel unique génère peu d’écritures simultanées. SQLite supprime l’administration d’un serveur "
       "de base et rend la sauvegarde triviale : un fichier à copier. Le code prévoit déjà PostgreSQL pour "
       "le jour où l’activité ou l’hébergement l’exigent.", False, None)])
rich([("« Pourquoi ne pas avoir fait des microservices ? » ", True, GREEN),
      ("Pour un seul établissement, un monolithe modulaire est plus simple à déployer, à déboguer et à "
       "faire évoluer. Les modules NestJS sont déjà découpés par domaine, ce qui permettrait d’extraire un "
       "service plus tard si nécessaire.", False, None)])

h1(4, "Architecture, modules et flux")
para("Le projet est un monolithe modulaire : un frontend statique, une API REST et une base relationnelle. "
     "Le navigateur ne parle jamais directement à la base ; il passe toujours par l’API.")

code(r"""Navigateur
  └── React 19 + Vite 7  (http://localhost:5173)
        │  fetch JSON + jeton Bearer
        ▼
API NestJS 11  (http://localhost:3001/api)
  ├── Controllers  → validation des DTO
  ├── Services     → règles métier, transactions
  ├── TypeORM      → entités, relations, requêtes
  └── MailService  → Nodemailer → SMTP ou code/api/data/outbox
        │
        ▼
SQLite  code/api/data/hotel.sqlite
  users · clients · room_categories · rooms · bookings""")

h2("4.1 — Les modules du backend")
table(
    ["Module", "Responsabilité"],
    [
        ["auth", "Connexion, signature JWT, stratégie de validation, rôles admin/réception."],
        ["rooms", "Catégories et chambres, photos, statuts, CRUD administrateur."],
        ["clients", "Fiches clients, recherche par e-mail, création à la volée."],
        ["bookings", "Création publique et interne, conflits, planning, statuts, tickets."],
        ["availability", "Calcul des chambres libres pour une plage de dates et un nombre de personnes."],
        ["dashboard", "Occupation du soir, arrivées, départs, chiffre d’affaires, prévision à 7 jours."],
        ["mail", "Transport SMTP ou aperçu local, template HTML, ICS, page imprimable."],
        ["seed", "Jeu de démonstration idempotent au premier démarrage."],
    ],
    widths=[3.6, 12.8],
)

h2("4.2 — Les écrans du frontend")
table(
    ["Espace", "Pages"],
    [
        ["Public", "Accueil, catalogue des chambres, fiche chambre, réservation, confirmation, page 404."],
        ["Connexion", "Page /hotel, formulaire e-mail + mot de passe."],
        ["Back-office", "Tableau de bord, planning, réservations, disponibilités, chambres, clients."],
        ["Ticket", "Page HTML imprimable servie par l’API, accessible avec l’e-mail du client."],
    ],
    widths=[3.6, 12.8],
)

h2("4.3 — Le parcours d’une réservation, étape par étape")
steps = [
    ("Choix des dates", "Le client saisit l’arrivée, le départ et le nombre de personnes."),
    ("Disponibilités", "Le frontend interroge l’API ; le serveur exclut les chambres en maintenance, trop petites ou déjà occupées."),
    ("Sélection", "Le client ouvre la fiche d’une chambre et vérifie le total indicatif calculé par le navigateur."),
    ("Envoi", "POST /bookings/public avec roomId, dates, identité et préférences."),
    ("Validation", "ValidationPipe vérifie le format des dates, l’e-mail, les nombres et les champs autorisés."),
    ("Client", "Le service retrouve la fiche par e-mail ou la crée."),
    ("Transaction", "La chambre est relue, la capacité vérifiée, le conflit recherché, puis la réservation est enregistrée."),
    ("Ticket", "Le total définitif est calculé côté serveur, puis le ticket HTML + ICS est généré et envoyé. "
     "Il ne contient que l’essentiel : nom du client, chambre ou maison, durée et prix."),
    ("Confirmation", "Le frontend affiche la confirmation avec la référence RHO- et le récapitulatif."),
]
for i, (title, text) in enumerate(steps, 1):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.left_indent = Cm(0.8)
    p.paragraph_format.first_line_indent = Cm(-0.8)
    r = p.add_run(f"{i:02d}  ")
    r.bold = True
    r.font.size = Pt(9.5)
    r.font.color.rgb = RGBColor.from_string(BRASS)
    r2 = p.add_run(title + ". ")
    r2.bold = True
    r2.font.size = Pt(9.8)
    r2.font.color.rgb = RGBColor.from_string(GREEN)
    r3 = p.add_run(text)
    r3.font.size = Pt(9.8)

h2("4.4 — La règle anti-double réservation")
para("Deux séjours se chevauchent si l’arrivée du nouveau précède le départ de l’ancien ET si le départ du "
     "nouveau suit l’arrivée de l’ancien. Les annulations sont ignorées. Un départ et une arrivée le même "
     "jour ne se chevauchent donc pas : c’est le « turnover » normal d’un hôtel.")
code(r"""conflit  ⇔  nouveau.checkIn  <  existant.checkOut
          ET  nouveau.checkOut >  existant.checkIn
          ET  existant.status ≠ "cancelled\"""")
para("Cette condition est exécutée dans une transaction TypeORM, avec un verrou de fait sur la réservation "
     "en cours d’écriture. Le test réel a renvoyé HTTP 409 avec la référence de la réservation en conflit.")

table(
    ["Statut", "Signification", "Bloque les dates ?"],
    [
        ["confirmed", "Réservation confirmée, pas encore arrivée.", "Oui"],
        ["checked_in", "Client présent dans l’hôtel.", "Oui"],
        ["completed", "Séjour terminé et archivé.", "Non"],
        ["cancelled", "Réservation annulée.", "Non"],
    ],
    widths=[3.6, 9.8, 3.2],
)

h2("4.5 — Aperçu du rendu")
t = doc.add_table(rows=1, cols=2)
cell_margins(t, 40, 40, 40, 40)
for i, (img, cap) in enumerate([
    ("rooms2.png", "Catalogue public — 12 chambres disponibles."),
    ("admin-planning.png", "Planning — une ligne par chambre, une colonne par jour."),
]):
    c = t.cell(0, i)
    p = c.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(os.path.join(SHOTS, img), width=Cm(7.9))
    p2 = c.add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p2.add_run(cap)
    r.italic = True
    r.font.size = Pt(8)
    r.font.color.rgb = RGBColor.from_string(ASH)
doc.add_paragraph().paragraph_format.space_after = Pt(0)

# ================================================================ 05 SECURITE
h1(5, "Sécurité, qualité et tests")
para("La sécurité repose sur des mécanismes simples mais bien placés : hachage des mots de passe, jetons "
     "signés, guards sur les routes sensibles, validation systématique des entrées et transactions en base.")

h2("5.1 — Mesures en place")
table(
    ["Mesure", "Mise en œuvre"],
    [
        ["Mots de passe", "bcrypt avec sel, coût 10 ; jamais stockés ni renvoyés en clair."],
        ["Jeton", "JWT signé, durée 12 h, contient l’identifiant et le rôle."],
        ["Routes protégées", "JwtAuthGuard + RolesGuard sur les routes d’administration."],
        ["Rôles", "admin (tout) et receptionist (gestion quotidienne, pas de suppression)."],
        ["Validation", "DTO class-validator + ValidationPipe globale (whitelist, transformation)."],
        ["CORS", "Origines limitées à localhost:5173 et 127.0.0.1:5173 en développement."],
        ["Ticket public", "Accès par identifiant + e-mail exact du client ; e-mail erroné → 404."],
        ["Base", "Clés UUID, contraintes d’unicité (e-mail, référence, numéro de chambre)."],
        ["Transactional", "Création et vérification de conflit dans la même transaction."],
        ["Interface", "Aucun compte de démonstration affiché sur la page de connexion."],
    ],
    widths=[4.2, 12.2],
    size=8.8,
)

h2("5.2 — Ce qui a été vérifié réellement")
table(
    ["Scénario", "Attendu", "Observé"],
    [
        ["Connexion admin", "200 + jeton", "OK"],
        ["Mauvais mot de passe", "401", "OK"],
        ["Liste publique des chambres", "12 chambres visibles", "OK (toutes disponibles)"],
        ["Réservation sur chambre libre", "201 + référence RHO-", "OK (test jusqu’à 5 personnes)"],
        ["Réservation en conflit", "409 + référence existante", "OK"],
        ["Départ/arrivée le même jour", "Autorisé", "OK"],
        ["Ticket avec mauvais e-mail", "404", "OK"],
        ["Renvoi du ticket", "201 + transport", "OK"],
        ["Build TypeScript API et web", "0 erreur", "OK"],
        ["Build Vite", "dist/ généré", "OK (warning chunk > 500 Ko)"],
    ],
    widths=[6.2, 5.3, 4.9],
    size=8.8,
)

h2("5.3 — Ce qui manque encore")
for text in [
    "HTTPS et redirection forcée en production.",
    "Helmet, rate limiting et protection anti-bot sur le formulaire public.",
    "Jeton en cookie httpOnly, rotation et révocation.",
    "Journal d’audit des actions sensibles (annulation, suppression, changement de statut).",
    "Politique de conservation et d’export des données personnelles.",
]:
    bullet(text)

# ================================================================ 06 CODE
h1(6, "Captures de code commentées")
para("Les captures ci-dessous montrent le code réellement exécuté, avec les commentaires ajoutés pour "
     "expliquer les décisions. Elles suivent le parcours : réservation, authentification, e-mail, puis "
     "frontend et design system.")

captures = [
    ("01-bookings-service.png", "Création transactionnelle et règle anti-double réservation — code/api/src/bookings/bookings.service.ts",
     "À montrer : la transaction, la relecture de la chambre, la requête de conflit et le calcul du total côté serveur."),
    ("02-auth-service.png", "Connexion : bcrypt et signature du jeton — code/api/src/auth/auth.service.ts",
     "À montrer : comparaison bcrypt, message d’erreur identique pour e-mail inconnu et mauvais mot de passe."),
    ("03-mail-service.png", "Envoi du ticket : SMTP ou archive locale — code/api/src/mail/mail.service.ts",
     "À montrer : le mode aperçu, l’archive systématique et le fait que l’échec d’envoi ne supprime pas la réservation."),
    ("04-ticket-template.png", "Lien du ticket et fichier calendrier ICS — code/api/src/mail/ticket.template.ts",
     "À montrer : l’URL avec l’e-mail encodé, les dates ICS et l’identité ReHo."),
    ("05-api-client.png", "Client API : jeton, erreurs et nettoyage du 401 — code/web/src/lib/api.ts",
     "À montrer : l’en-tête Authorization, la normalisation des messages et la déconnexion sur 401."),
    ("06-booking-page.png", "Page de réservation : envoi du formulaire — code/web/src/pages/BookingPage.tsx",
     "À montrer : le POST /bookings/public, la navigation vers la confirmation et la gestion d’erreur."),
    ("07-auth-context.png", "Contexte d’authentification : reprise de session — code/web/src/context/AuthContext.tsx",
     "À montrer : la vérification /auth/me au démarrage et le drapeau ready qui évite une fausse redirection."),
    ("08-theme.png", "Design system Tailwind 4 — code/web/src/styles.css",
     "À montrer : la palette déclarée une fois et les variables réutilisées dans toute l’interface."),
]
groups = [[0], [2], [1, 3], [4, 5], [6, 7]]
for gi, group in enumerate(groups):
    doc.add_paragraph().paragraph_format.page_break_before = True
    single = len(group) == 1
    for idx in group:
        img, caption, note = captures[idx]
        image(
            os.path.join(ASSETS, img),
            width_cm=14.0,
            max_h_cm=19.4 if single else 15.6,
            caption=caption,
        )
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(4)
        r = p.add_run(note)
        r.italic = True
        r.font.size = Pt(9)
        r.font.color.rgb = RGBColor.from_string(ASH)

# ================================================================ 07 REVISION
h1(7, "Fiche de révision — questions / réponses")
para("Réponses courtes, pensées pour être dites à voix haute. Les questions sont classées par thème, "
     "dans l’ordre probable d’une soutenance.", size=10)

h2("A. Projet et besoin")
qa("Présentez le projet en 30 secondes.",
   "ReHo est un système de réservation pour un hôtel boutique à Cotonou : un site public pour réserver, "
   "une API NestJS qui applique les règles métier, et un back-office pour gérer le planning, les chambres "
   "et les clients. La base SQLite est générée par le code et les tickets partent par e-mail.")
qa("Quel problème concret résout-il ?",
   "Il remplace la gestion manuelle des réservations : il évite les doubles réservations, centralise les "
   "clients, donne une vue planning et envoie automatiquement une preuve de réservation au client.")
qa("Qui utilise le site ?",
   "Deux publics : le client qui réserve sans créer de compte, et le personnel de l’hôtel (administrateur "
   "ou réceptionniste) qui gère les séjours dans le back-office.")
qa("Quelles sont les fonctionnalités principales ?",
   "Catalogue et fiches chambres, recherche de disponibilités, réservation, confirmation, ticket HTML + ICS, "
   "connexion interne, tableau de bord, planning, gestion des réservations, des chambres et des clients.")
qa("Différence entre site public et back-office ?",
   "Le site public est ouvert et en lecture seule sur le catalogue ; il ne peut que créer une réservation. "
   "Le back-office exige une authentification JWT et permet de modifier les statuts, les chambres et les fiches.")
qa("Pourquoi le nom ReHo ?",
   "C’est l’identité de marque retenue pour l’hôtel : un nom court, mémorisable, décliné en « Hôtel boutique · Cotonou ». "
   "Les références de réservation utilisent le préfixe RHO-.")
qa("Où se situe l’hôtel ?",
   "Boulevard de la Marina, Cotonou, Bénin. Les coordonnées affichées sont +229 21 30 12 40 et bonjour@reho.bj.")
qa("Qu’est-ce qui reste à faire avant la production ?",
   "Configurer un vrai SMTP, changer les mots de passe et le secret JWT, activer HTTPS, planifier les "
   "sauvegardes, ajouter des tests et passer à des migrations versionnées.")

h2("B. Choix techniques")
qa("Pourquoi TypeScript partout ?",
   "Il apporte le typage des entités, des DTO et des réponses API. Les erreurs de contrat sont détectées "
   "au build, et le refactoring est plus sûr qu’en JavaScript pur.")
qa("Pourquoi NestJS plutôt qu’Express ?",
   "NestJS fournit une structure par modules, l’injection de dépendances, les guards de rôle et une "
   "validation globale. Express aurait demandé de réécrire ces briques à la main.")
qa("Pourquoi TypeORM ?",
   "Les entités décrivent le schéma et les relations ; TypeORM gère les transactions et les requêtes. "
   "Cela évite de maintenir du SQL répétitif tout en gardant la possibilité de requêtes fines.")
qa("Pourquoi SQLite ?",
   "Pour un hôtel unique, le volume est faible et SQLite supprime l’administration d’un serveur de base. "
   "La sauvegarde se résume à copier un fichier. PostgreSQL est déjà prévu si le besoin change.")
qa("Pourquoi better-sqlite3 plutôt que le driver sqlite3 ?",
   "better-sqlite3 est synchrone, très rapide et sans callback : le code TypeORM est plus simple et "
   "les transactions sont fiables.")
qa("Pourquoi React ?",
   "L’interface est très interactive (calendrier, filtres, planning) ; React permet de découper en "
   "composants réutilisables avec un écosystème mature.")
qa("Pourquoi Vite ?",
   "Démarrage quasi instantané, rechargement à chaud et build optimisé. La configuration tient en "
   "quelques lignes, contrairement à Create React App.")
qa("Pourquoi Tailwind 4 ?",
   "Le thème est déclaré une seule fois avec @theme, puis réutilisé via des classes utilitaires. "
   "Le CSS final reste compact et cohérent avec la charte.")
qa("À quoi sert Motion ?",
   "Aux animations d’apparition et aux transitions. Motion propose useReducedMotion, ce qui permet de "
   "désactiver le mouvement si le système le demande.")
qa("Pourquoi react-day-picker ?",
   "C’est un calendrier accessible, léger, traduit en français et personnalisable, plutôt qu’un "
   "composant maison difficile à rendre accessible.")
qa("Pourquoi date-fns ?",
   "Manipulation immutable des dates, locale française et import arbre-shakeable. Moment.js est plus "
   "lourd et en fin de vie.")
qa("Pourquoi Lenis ?",
   "Pour un défilement à inertie douce, cohérent avec l’univers visuel. Il reste désactivable et ne "
   "remplace pas le scroll natif pour l’accessibilité.")
qa("Pourquoi JWT plutôt que des sessions serveur ?",
   "L’API est stateless : aucun stockage de session à gérer. Le jeton contient l’identifiant et le rôle, "
   "et il est vérifié à chaque requête par la stratégie Passport.")
qa("Pourquoi bcrypt ?",
   "bcrypt est lent par conception et intègre un sel aléatoire : deux mots de passe identiques donnent "
   "des hachages différents, ce qui protège contre les tables précalculées.")
qa("Pourquoi Nodemailer ?",
   "C’est le standard Node pour SMTP, avec pièces jointes et mode test jsonTransport. On peut ainsi "
   "développer sans serveur mail et basculer en production par variable d’environnement.")
qa("Pourquoi class-validator ?",
   "Les DTO déclarent les règles (e-mail, dates, entiers positifs). ValidationPipe rejette les requêtes "
   "invalides avant le service, avec des messages exploitables.")
qa("Pourquoi lucide-react ?",
   "Icônes SVG légères, cohérentes et tree-shakeables : seules celles utilisées entrent dans le bundle.")

h2("C. Base de données")
qa("Comment la base a-t-elle été créée ?",
   "Par TypeORM au démarrage de l’API : synchronize compare les entités au fichier SQLite et crée les "
   "tables, colonnes et index manquants. Aucun outil graphique n’a été utilisé.")
qa("Où est le fichier de base ?",
   "Dans code/api/data/hotel.sqlite. Le dossier data est créé automatiquement si absent.")
qa("Combien de tables ?",
   "Cinq : users, clients, room_categories, rooms et bookings.")
qa("Quelles sont les relations ?",
   "Une catégorie contient plusieurs chambres ; une chambre accueille plusieurs réservations ; un client "
   "peut avoir plusieurs réservations. Les réservations référencent une chambre et un client.")
qa("Pourquoi des clés UUID ?",
   "Elles évitent les identifiants devinables dans les URLs et facilitent une future fusion de bases sans "
   "collision de séquences.")
qa("Quelles contraintes d’intégrité ?",
   "E-mail unique pour les utilisateurs et les clients, référence de réservation unique, numéro de chambre "
   "unique, clés étrangères avec suppression restreinte.")
qa("Comment sont stockées les photos ?",
   "En colonne simple-json : un tableau d’URL par chambre. Les visuels ne sont pas stockés en binaire dans "
   "la base, ce qui la garde légère.")
qa("Comment sont stockés les statuts ?",
   "En simple-enum : available, maintenance, hidden pour les chambres ; confirmed, checked_in, completed, "
   "cancelled pour les réservations.")
qa("Que fait synchronize: true ?",
   "Il aligne le schéma sur les entités à chaque démarrage. C’est pratique en développement, mais risqué en "
   "production car une modification de classe peut altérer les tables.")
qa("Comment passer à PostgreSQL ?",
   "Définir DB_TYPE=postgres et DATABASE_URL. Le module AppModule choisit alors le driver postgres ; les "
   "entités sont compatibles, mais les migrations doivent être générées.")
qa("Comment sauvegarder la base ?",
   "Copier code/api/data/hotel.sqlite pendant que l’API est arrêtée, ou utiliser la commande de copie fournie "
   "en section 10. Une copie horodatée suffit pour un établissement unique.")
qa("Comment restaurer ?",
   "Arrêter l’API, remplacer hotel.sqlite par la sauvegarde, puis redémarrer. Le seed ne s’exécute pas "
   "puisque la table users n’est pas vide.")
qa("Que se passe-t-il si la base est vide ?",
   "SeedService crée les deux comptes, les catégories, les chambres, les clients et les réservations de "
   "démonstration, uniquement si la table users est vide.")
qa("Le seed est-il idempotent ?",
   "Oui : il s’arrête dès qu’un utilisateur existe. Avec SEED=false, il ne s’exécute jamais.")
qa("Comment ajouter une chambre ?",
   "Via le back-office (écran Chambres) ou par une requête API authentifiée. Le numéro doit être unique et "
   "la catégorie doit exister.")
qa("Combien de données aujourd’hui ?",
   "2 utilisateurs, 13 clients, 3 catégories, 12 chambres et 17 réservations historiques toutes annulées. "
   "Les 12 chambres sont disponibles et accueillent de 5 à 6 personnes.")

h2("D. Réservation et logique métier")
qa("Décrivez le parcours de réservation.",
   "Le client choisit des dates, consulte les disponibilités, sélectionne une chambre, saisit ses "
   "coordonnées, accepte les conditions ; l’API crée le client si besoin, vérifie le conflit, enregistre "
   "la réservation, calcule le total et envoie le ticket.")
qa("Comment évitez-vous les doubles réservations ?",
   "Par une requête sur les réservations non annulées de la même chambre, avec la condition "
   "checkIn < nouveau.checkOut ET checkOut > nouveau.checkIn. Si une ligne existe, l’API renvoie 409.")
qa("Pourquoi strictement < et > ?",
   "Pour autoriser un départ le matin et une arrivée le soir du même jour. Les nuits occupées ne se "
   "chevauchent pas, même si les dates se touchent.")
qa("Et si deux requêtes arrivent en même temps ?",
   "La vérification et l’écriture sont dans la même transaction TypeORM. SQLite sérialise les écritures, "
   "ce qui empêche l’insertion concurrente incohérente. En PostgreSQL, un index d’exclusion renforcerait "
   "encore la garantie.")
qa("Une annulation libère-t-elle les dates ?",
   "Oui : la requête de conflit exclut le statut cancelled. La réservation reste dans l’historique mais ne "
   "bloque plus la chambre.")
qa("Comment le total est-il calculé ?",
   "Côté serveur : nombre de nuits × prix de la chambre. Le frontend affiche un total indicatif, mais la "
   "valeur enregistrée est toujours recalculée par l’API.")
qa("Peut-on modifier une réservation ?",
   "Oui, via PATCH /bookings/:id. Si la chambre ou les dates changent, le conflit est revérifié et le total "
   "est recalculé. Un changement de chambre met à jour le prix.")
qa("Que se passe-t-il si la chambre est en maintenance ?",
   "La création est refusée en conflit, et la chambre n’apparaît pas dans les disponibilités publiques.")
qa("Gère-t-on la capacité ?",
   "Oui : adultes + enfants est comparé à la capacité de la chambre ; au-delà, l’API renvoie une erreur et "
   "la chambre est marquée indisponible pour ce nombre de personnes.")
qa("Comment fonctionne le planning ?",
   "L’API renvoie les réservations d’une plage de dates ; le frontend affiche une ligne par chambre et une "
   "colonne par jour, avec un bloc coloré par séjour et par statut.")
qa("Comment sont calculées les disponibilités ?",
   "Pour chaque chambre non cachée, l’API vérifie le statut, la capacité et l’absence de chevauchement avec "
   "une réservation bloquante. Elle renvoie aussi la raison de l’indisponibilité.")
qa("Comment est générée la référence ?",
   "RHO- suivi d’un horodatage base 36 et de deux caractères aléatoires. L’unicité est garantie par une "
   "contrainte en base.")
qa("Que se passe-t-il si l’e-mail échoue ?",
   "La réservation reste enregistrée ; l’API renvoie un statut d’envoi en erreur et le personnel peut "
   "renvoyer le ticket depuis le back-office.")
qa("Un client peut-il réserver sans compte ?",
   "Oui. Le compte sert uniquement au personnel. Le client est identifié par son e-mail, qui sert aussi "
   "de preuve d’accès au ticket.")

h2("E. Sécurité")
qa("Comment sont stockés les mots de passe ?",
   "En bcrypt avec un sel et un coût de 10. Le mot de passe en clair n’est jamais stocké, journalisé ou "
   "renvoyé par l’API.")
qa("Où est le secret JWT ?",
   "Dans la variable JWT_SECRET, avec une valeur de développement par défaut. En production, il faut une "
   "valeur longue, aléatoire et stockée hors du code.")
qa("Combien de temps vit le jeton ?",
   "12 heures. Passé ce délai, l’API répond 401 et le frontend nettoie la session et renvoie vers /hotel.")
qa("Où est stocké le jeton côté client ?",
   "Dans localStorage, sous la clé reho.token. C’est simple mais exposé en cas de XSS ; un cookie httpOnly "
   "serait préférable en production.")
qa("Comment protégez-vous les routes d’administration ?",
   "Chaque contrôleur concerné porte JwtAuthGuard et RolesGuard ; le rôle est lu dans le jeton et comparé "
   "aux rôles autorisés.")
qa("Quelle différence entre admin et réceptionniste ?",
   "L’admin peut tout faire, y compris supprimer une réservation. Le réceptionniste gère le quotidien "
   "(statuts, arrivées, départs) mais n’a pas la suppression.")
qa("Comment le ticket public est-il protégé ?",
   "La route exige l’identifiant de la réservation et l’e-mail exact du client. Une adresse erronée renvoie "
   "404 plutôt que 403, pour ne pas confirmer l’existence de la réservation.")
qa("Comment validez-vous les entrées ?",
   "Avec des DTO class-validator et une ValidationPipe globale en whitelist : les champs inconnus sont "
   "ignorés, les dates et e-mails sont contrôlés, les nombres sont convertis.")
qa("Risque XSS ?",
   "React échappe les valeurs affichées. Le ticket HTML échappe explicitement les données client. Il reste "
   "à ajouter une Content-Security-Policy en production.")
qa("Risque CORS ?",
   "Le CORS est limité aux origines locales de développement. En production, il faut y ajouter le domaine "
   "réel du site et retirer localhost.")
qa("Quelles protections manquent ?",
   "HTTPS, Helmet, rate limiting, anti-bot, rotation de jeton, journal d’audit et politique de conservation "
   "des données.")
qa("Et le RGPD ?",
   "Les données sont limitées au nécessaire (identité, contact, séjour). Il faudrait documenter la durée de "
   "conservation, permettre l’export et la suppression, et sécuriser les accès.")

h2("F. E-mail et tickets")
qa("Quand le ticket est-il envoyé ?",
   "Juste après la création d’une réservation, que ce soit depuis le site public ou depuis le back-office.")
qa("Que contient le ticket ?",
   "Uniquement l’essentiel : le prénom et le nom du client, la chambre ou la maison louée (nom et numéro), "
   "la durée en nuits et le prix du séjour, plus la référence du ticket et un lien imprimable. Les détails "
   "internes (statut, nombre de voyageurs, heures d’arrivée) ne sont plus affichés.")
qa("Le client peut-il réserver pour plus de deux personnes ?",
   "Oui. Le formulaire propose de 1 à 5 adultes (6 dans les grandes villas) et les chambres ont été "
   "configurées pour accueillir au moins 5 personnes. La capacité reste vérifiée côté API.")
qa("À quoi sert le fichier ICS ?",
   "Il permet au client d’ajouter le séjour à son agenda (Outlook, Google Calendar, Apple Calendar) avec "
   "les bonnes dates.")
qa("Comment fonctionne le mode aperçu ?",
   "Sans SMTP_HOST, Nodemailer utilise jsonTransport et le service écrit le HTML et l’ICS dans "
   "code/api/data/outbox. Rien n’est envoyé, mais tout est vérifiable. Ce mode est interne : le client ne voit "
   "jamais cette mention dans l’interface.")
qa("Comment configurer un vrai SMTP ?",
   "Renseigner SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS et éventuellement SMTP_SECURE dans code/api/.env, "
   "puis redémarrer l’API.")
qa("Peut-on renvoyer un ticket ?",
   "Oui, depuis la liste des réservations du back-office. L’API régénère le ticket et renvoie le statut "
   "du transport.")
qa("Le ticket est-il une facture ?",
   "Non, c’est une confirmation de séjour. Une facture nécessiterait une numérotation légale, la TVA et "
   "les mentions obligatoires.")

h2("G. Frontend et UX")
qa("Décrivez l’architecture frontend.",
   "Une SPA React avec React Router. Les layouts public et admin enveloppent des pages ; un contexte "
   "d’authentification gère la session ; un module unique centralise les appels API.")
qa("À quoi servent les layouts ?",
   "Ils fournissent la navigation, le pied de page ou la barre latérale, et rendent la page enfant via "
   "Outlet. Le menu ne se recharge pas d’une page à l’autre.")
qa("Comment protégez-vous les routes côté client ?",
   "ProtectedRoute attend la vérification de session, puis redirige vers /hotel si aucun utilisateur "
   "n’est connecté. La vraie protection reste côté API.")
qa("Comment gérez-vous l’état d’authentification ?",
   "AuthContext stocke l’utilisateur, vérifie le jeton avec /auth/me au démarrage et expose login/logout. "
   "Le drapeau ready évite une redirection prématurée.")
qa("Comment fonctionne le client API ?",
   "Une fonction request ajoute le jeton, sérialise le JSON, transforme les erreurs en ApiError et nettoie "
   "la session sur 401. Les méthodes get/post/patch/delete l’enveloppent.")
qa("Comment gérez-vous les erreurs ?",
   "Les messages de l’API sont affichés dans le formulaire ou via un toast. Une API injoignable produit un "
   "message explicite sur le port 3001.")
qa("Que montre la page de confirmation ?",
   "Le prénom et le nom du client, la chambre ou maison avec son numéro, la durée en nuits, la date "
   "d’arrivée et le prix du séjour, plus la référence RHO-. Aucune mention technique interne (SMTP, "
   "dossier outbox) n’est affichée au client.")
qa("Le site est-il responsive ?",
   "Oui : grilles fluides, navigation mobile, images adaptatives et formulaires empilés sur petit écran.")
qa("Accessibilité : qu’avez-vous fait ?",
   "Calendrier accessible, contrastes soignés, labels de formulaires, focus visible, respect de "
   "prefers-reduced-motion. Il reste un audit clavier complet à faire.")
qa("Pourquoi des animations ?",
   "Pour guider l’œil et donner une impression de soin, sans bloquer l’action. Elles sont courtes, "
   "jouées une seule fois et désactivées si l’utilisateur le demande.")
qa("Comment sont gérées les images ?",
   "Des URL Unsplash pour la démonstration, avec des visuels variés par chambre. En production, il faudra "
   "les héberger localement et vérifier les droits.")

h2("H. Tests, performance et déploiement")
qa("Quels tests avez-vous réalisés ?",
   "Des tests d’API réels : connexion, rôles, disponibilités, création, conflit 409, ticket 404/201, renvoi, "
   "plus les builds TypeScript et Vite et des captures visuelles.")
qa("Pourquoi pas de tests automatisés ?",
   "Le temps a été consacré au parcours complet et à la documentation. La priorité suivante est Jest pour "
   "les services et Playwright pour le parcours de réservation.")
qa("Comment améliorer la qualité ?",
   "Tests unitaires sur les règles de dates et de conflit, tests d’intégration sur les contrôleurs, E2E sur "
   "le formulaire, et une CI qui lance build + tests à chaque commit.")
qa("Taille du bundle ?",
   "Environ 634 Ko de JS (193 Ko gzip) et 74 Ko de CSS (13 Ko gzip). C’est correct ; le warning Vite sur "
   "les chunks de plus de 500 Ko peut être réduit par du découpage de routes.")
qa("Performances backend ?",
   "SQLite et better-sqlite3 sont très rapides en lecture. Les relations eager évitent des requêtes "
   "supplémentaires. Le dashboard charge les réservations une fois puis calcule en mémoire.")
qa("Que se passe-t-il si l’API est arrêtée ?",
   "Le client API affiche « Impossible de joindre le serveur » et invite à vérifier le port 3001. Le site "
   "public reste affiché mais les données ne se chargent plus.")
qa("Comment déboguer ?",
   "Logs NestJS dans le terminal, onglet réseau du navigateur, messages ApiError, et journaux du service "
   "mail. La base peut être inspectée avec un client SQLite.")
qa("Où sont les logs ?",
   "Dans la console des deux serveurs. En production, il faudrait centraliser les logs et conserver les "
   "erreurs d’envoi de tickets.")
qa("Comment déployer en production ?",
   "Builder l’API et le frontend, servir dist/ derrière Nginx ou Caddy, faire tourner l’API avec un "
   "gestionnaire de processus, configurer HTTPS, les variables d’environnement et les sauvegardes.")
qa("Faut-il un serveur de base de données ?",
   "Non avec SQLite : un fichier suffit. Un serveur PostgreSQL devient nécessaire pour plusieurs instances "
   "applicatives ou une haute disponibilité.")
qa("Comment mettre à jour sans perdre les données ?",
   "Sauvegarder le fichier, déployer le code, laisser les migrations mettre le schéma à jour. Avec "
   "synchronize, il faut au minimum tester la mise à jour sur une copie.")
qa("Comment superviser le site ?",
   "Surveiller la disponibilité de l’API, les erreurs 5xx, l’espace disque, l’âge des sauvegardes et les "
   "échecs d’envoi de tickets.")
qa("Comment changer les mots de passe ?",
   "Mettre à jour les utilisateurs avec un hash bcrypt, ou ajouter un écran de changement de mot de passe. "
   "Les valeurs actuelles sont des valeurs de démonstration.")
qa("Que faire en cas de panne ?",
   "Vérifier les processus et les ports, consulter les logs, restaurer la dernière sauvegarde si la base "
   "est corrompue, puis relancer l’API et le frontend.")
qa("Coût d’exploitation ?",
   "Très faible pour un hôtel unique : un petit serveur ou un hébergement mutualisé, un nom de domaine et "
   "un compte e-mail. PostgreSQL augmenterait légèrement le coût.")
qa("Évolutions prioritaires ?",
   "Paiement Mobile Money, tarifs saisonniers, codes promo, multi-langue, notifications SMS, facturation, "
   "puis un mode multi-établissements si l’activité se développe.")

# ================================================================ 08 DEMO
h1(8, "Script de démonstration en 10 minutes")
para("Objectif : montrer le parcours complet sans se perdre dans les détails. Garder deux onglets ouverts : "
     "le site public et le back-office.")
table(
    ["Temps", "Action", "Ce que l’on montre"],
    [
        ["0:00", "Accueil", "Identité ReHo, hero, recherche de dates, navigation."],
        ["1:00", "Catalogue", "Filtres, 12 chambres disponibles, photos distinctes, prix."],
        ["2:00", "Fiche chambre", "Galerie, calendrier, calcul du séjour."],
        ["3:00", "Réservation", "Formulaire, validation, choix des dates."],
        ["4:30", "Confirmation", "Référence RHO-, récapitulatif, ticket."],
        ["5:30", "Ticket", "Ouvrir le lien, montrer le HTML et le fichier ICS."],
        ["6:30", "Connexion", "admin@reho.bj, accès au back-office."],
        ["7:00", "Tableau de bord", "Occupation, arrivées, départs, chiffre d’affaires."],
        ["8:00", "Planning", "Une ligne par chambre, une colonne par jour."],
        ["9:00", "Réservations", "Changer un statut, renvoyer un ticket."],
        ["9:40", "Base et code", "Montrer hotel.sqlite, la règle de conflit, l’annexe code."],
    ],
    widths=[1.8, 4.2, 10.4],
    size=8.8,
)
callout("Phrase de conclusion.", "« Le site couvre tout le parcours, de la recherche à la confirmation, "
        "et le back-office permet à l’hôtel de gérer le séjour. La règle anti-double est vérifiée en base, "
        "pas seulement dans l’interface. »")

h2("8.1 — Checklist avant la soutenance")
for text in [
    "Démarrer l’API puis le frontend, et vérifier les deux URLs.",
    "Se connecter une fois pour vérifier le compte admin.",
    "Créer une réservation de test sur une chambre libre et vérifier le ticket.",
    "Vérifier qu’une réservation en conflit renvoie bien 409.",
    "Ouvrir le dossier code/api/data/outbox pour montrer un ticket généré.",
    "Préparer une sauvegarde de la base avant toute manipulation risquée.",
    "Fermer les onglets inutiles et couper les notifications.",
]:
    bullet(text)

# ================================================================ 09 COMMANDES
h1(9, "Commandes utiles et annexes")

h2("9.1 — Sauvegarder et restaurer la base")
code(r"""# Sauvegarde horodatée (PowerShell)
$stamp = Get-Date -Format "yyyyMMdd-HHmm"
Copy-Item code\api\data\hotel.sqlite "code\api\data\hotel.backup-$stamp.sqlite"

# Restauration
Copy-Item code\api\data\hotel.backup-20261214-0900.sqlite code\api\data\hotel.sqlite -Force""")

h2("9.2 — Vérifier les processus et les ports")
code(r"""# Qui écoute sur 3001 ou 5173 ?
netstat -ano | findstr ":3001"
netstat -ano | findstr ":5173"

# Arrêter un processus récalcitrant
taskkill /PID <pid> /F

# Vérifier que l’API répond
Invoke-WebRequest http://localhost:3001/api/rooms | Select-Object StatusCode""")

h2("9.3 — Compter les données sans interface")
code(r"""cd code\api
node -e "const D=require('better-sqlite3');const d=new D('data/hotel.sqlite');
for (const t of ['users','clients','rooms','bookings']) console.log(t, d.prepare('select count(*) c from '+t).get().c);"
""")

h2("9.4 — Rappel des commandes essentielles")
table(
    ["Besoin", "Commande"],
    [
        ["Installer", "npm install (dans code/api puis code/web)"],
        ["Démarrer l’API", "npm run start:dev (dans code/api)"],
        ["Démarrer le site", "npm run dev (dans code/web)"],
        ["Builder l’API", "npm run build puis npm run start:prod"],
        ["Builder le site", "npm run build puis npm run preview"],
        ["Vérifier TypeScript", "npx tsc --noEmit"],
        ["Régénérer le PDF technique", "node documents/outils/print-pdf.mjs documents/Documentation-ReHo.html documents/Documentation-ReHo.pdf 9223"],
        ["Régénérer ce dossier", "python documents/outils/make-docx.py"],
    ],
    widths=[5.4, 11.0],
)

h2("9.5 — Fichiers à connaître")
table(
    ["Fichier", "Rôle"],
    [
        ["code/api/src/bookings/bookings.service.ts", "Règle anti-double, création, modification, disponibilités."],
        ["code/api/src/mail/mail.service.ts", "SMTP ou aperçu local, envoi et renvoi du ticket."],
        ["code/api/src/mail/ticket.template.ts", "HTML du ticket, ICS, page imprimable."],
        ["code/api/src/seed/seed.service.ts", "Comptes, catégories, chambres et données de démonstration."],
        ["code/web/src/lib/api.ts", "Client API, jeton, gestion des erreurs."],
        ["code/web/src/pages/BookingPage.tsx", "Formulaire de réservation public."],
        ["code/web/src/styles.css", "Thème Tailwind et styles globaux."],
        ["documents/Documentation-ReHo.pdf", "Documentation technique complète (54 pages)."],
    ],
    widths=[7.2, 9.2],
    size=8.8,
)

# ================================================================ FIN
doc.add_paragraph().paragraph_format.page_break_before = True
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(60)
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("R E H O")
r.font.name = "Georgia"
r.font.size = Pt(30)
r.font.color.rgb = RGBColor.from_string(GREEN)
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("Fin du dossier")
r.font.size = Pt(11)
r.bold = True
r.font.color.rgb = RGBColor.from_string(BRASS)
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("Bilan, commandes, choix techniques et fiche de révision.")
r.font.name = "Georgia"
r.font.size = Pt(14)
r.font.color.rgb = RGBColor.from_string(INK)
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_before = Pt(6)
r = p.add_run("Document de soutenance — décembre 2026")
r.font.size = Pt(9)
r.font.color.rgb = RGBColor.from_string(ASH)

doc.save(OUT)
print("OK", OUT, round(os.path.getsize(OUT) / 1024 / 1024, 2), "Mo")
