from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from reportlab.lib.colors import Color, white
import math
import os

OUT = r"d:\green_park\docs\GreenImpact-roles-and-workflow.pdf"

W, H = A4
GREEN = Color(0 / 255, 114 / 255, 63 / 255)
DARK = Color(16 / 255, 44 / 255, 37 / 255)
MUTED = Color(70 / 255, 90 / 255, 82 / 255)
LINE = Color(180 / 255, 200 / 255, 190 / 255)
PALE = Color(234 / 255, 246 / 255, 240 / 255)
GOLD = Color(184 / 255, 134 / 255, 47 / 255)
SOFT = Color(243 / 255, 247 / 255, 244 / 255)
MINT = Color(220 / 255, 240 / 255, 230 / 255)


def wrap(c, text, font, size, max_w):
    words = text.split()
    lines, cur = [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if c.stringWidth(trial, font, size) <= max_w:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def header(c, page, total=4):
    c.setFillColor(GREEN)
    c.rect(0, H - 18 * mm, W, 18 * mm, fill=1, stroke=0)
    c.setFillColor(white)
    c.setFont("Times-Bold", 12)
    c.drawString(16 * mm, H - 11.5 * mm, "GreenImpact  |  Roles and workflow")
    c.setFont("Times-Roman", 9)
    c.drawRightString(W - 16 * mm, H - 11.5 * mm, f"{page} / {total}")
    c.setFillColor(GOLD)
    c.rect(0, H - 19.2 * mm, W, 1.2 * mm, fill=1, stroke=0)


def footer(c):
    c.setFillColor(MUTED)
    c.setFont("Times-Roman", 8)
    c.drawString(16 * mm, 10 * mm, "Demo: http://127.0.0.1:5173/login")
    c.drawRightString(W - 16 * mm, 10 * mm, "GreenImpact V1")


def box(c, x, y, w, h, title, lines, fill=PALE):
    c.setFillColor(fill)
    c.setStrokeColor(GREEN)
    c.setLineWidth(1.2)
    c.roundRect(x, y, w, h, 4, fill=1, stroke=1)
    c.setFillColor(DARK)
    c.setFont("Times-Bold", 10)
    c.drawString(x + 4 * mm, y + h - 6.5 * mm, title)
    c.setFillColor(MUTED)
    c.setFont("Times-Roman", 8.5)
    ty = y + h - 11.5 * mm
    for line in lines:
        c.drawString(x + 4 * mm, ty, line)
        ty -= 4.2 * mm


def arrow(c, x1, y1, x2, y2):
    c.setStrokeColor(GREEN)
    c.setFillColor(GREEN)
    c.setLineWidth(1.4)
    c.line(x1, y1, x2, y2)
    ang = math.atan2(y2 - y1, x2 - x1)
    size = 3.2 * mm
    p1 = (x2, y2)
    p2 = (x2 - size * math.cos(ang - 0.4), y2 - size * math.sin(ang - 0.4))
    p3 = (x2 - size * math.cos(ang + 0.4), y2 - size * math.sin(ang + 0.4))
    path = c.beginPath()
    path.moveTo(*p1)
    path.lineTo(*p2)
    path.lineTo(*p3)
    path.close()
    c.drawPath(path, fill=1, stroke=0)


def label(c, x, y, text):
    c.setFillColor(GREEN)
    c.setFont("Times-Italic", 8)
    c.drawCentredString(x, y, text)


def main():
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    c = canvas.Canvas(OUT, pagesize=A4)
    c.setTitle("GreenImpact roles and workflow")
    c.setAuthor("GreenImpact")

    # PAGE 1
    header(c, 1)
    y = H - 30 * mm
    c.setFillColor(DARK)
    c.setFont("Times-Bold", 20)
    c.drawString(16 * mm, y, "What this project is")
    y -= 8 * mm
    c.setFillColor(MUTED)
    c.setFont("Times-Roman", 11)
    intro = (
        "GreenImpact is a platform for planning sustainability work, hiring verified "
        "service providers, delivering that work, and proving the impact with evidence."
    )
    for line in wrap(c, intro, "Times-Roman", 11, W - 32 * mm):
        c.drawString(16 * mm, y, line)
        y -= 5.5 * mm

    y -= 4 * mm
    c.setFillColor(DARK)
    c.setFont("Times-Bold", 13)
    c.drawString(16 * mm, y, "Purpose")
    y -= 7 * mm
    points = [
        "A client organisation creates a project with goals, budget, indicators and an optional planting plan.",
        "The client posts a tender. Providers bid. One provider is awarded a contract.",
        "The provider delivers milestones with field evidence. The client accepts or returns the work.",
        "Results are measured: trees, water, volunteer hours, beneficiaries, SROI and ESG.",
        "Government can view approved reports. Super admin verifies providers and watches the audit trail.",
    ]
    for p in points:
        c.setFillColor(GREEN)
        c.circle(19 * mm, y + 1.2 * mm, 1.3 * mm, fill=1, stroke=0)
        c.setFillColor(DARK)
        c.setFont("Times-Roman", 10.5)
        for line in wrap(c, p, "Times-Roman", 10.5, W - 42 * mm):
            c.drawString(23 * mm, y, line)
            y -= 5.2 * mm
        y -= 1.5 * mm

    y -= 4 * mm
    c.setFillColor(DARK)
    c.setFont("Times-Bold", 13)
    c.drawString(16 * mm, y, "Three parties, one platform")
    y -= 8 * mm

    bw, bh = 52 * mm, 28 * mm
    x1, x2, x3 = 16 * mm, 79 * mm, 142 * mm
    by = y - bh
    box(c, x1, by, bw, bh, "Client organisation", ["Plans the project", "Posts tender", "Accepts milestones"], PALE)
    box(c, x2, by, bw, bh, "GreenImpact", ["Verifies providers", "Matches tenders", "Audits and measures"], MINT)
    box(c, x3, by, bw, bh, "Service provider", ["Registers licences", "Bids on work", "Uploads evidence"], PALE)
    arrow(c, x1 + bw, by + bh / 2, x2, by + bh / 2)
    arrow(c, x2 + bw, by + bh / 2, x3, by + bh / 2)
    label(c, (x1 + bw + x2) / 2, by + bh / 2 + 3 * mm, "tender")
    label(c, (x2 + bw + x3) / 2, by + bh / 2 + 3 * mm, "invite")

    y = by - 12 * mm
    c.setFillColor(DARK)
    c.setFont("Times-Bold", 13)
    c.drawString(16 * mm, y, "Demo story")
    y -= 7 * mm
    c.setFillColor(MUTED)
    c.setFont("Times-Roman", 10.5)
    story = (
        "The seed project is Green Roads — Sector One, owned by Environmental Responsibility "
        "Association in Al-Muzahimiyah: 20 km of roadside greening and 10,000 trees. "
        "Najd Native Nurseries is the verified provider on that work."
    )
    for line in wrap(c, story, "Times-Roman", 10.5, W - 32 * mm):
        c.drawString(16 * mm, y, line)
        y -= 5.2 * mm

    footer(c)
    c.showPage()

    # PAGE 2
    header(c, 2)
    y = H - 30 * mm
    c.setFillColor(DARK)
    c.setFont("Times-Bold", 20)
    c.drawString(16 * mm, y, "Users and how they connect")
    y -= 8 * mm
    c.setFillColor(MUTED)
    c.setFont("Times-Roman", 11)
    c.drawString(16 * mm, y, "Each login opens a different portal. They meet through the same project, tender, contract and records.")

    admin_w, admin_h = 78 * mm, 18 * mm
    ax = (W - admin_w) / 2
    ay = H - 68 * mm
    box(c, ax, ay, admin_w, admin_h, "Super admin", ["Verifies providers, users, audit"], MINT)

    cw, ch = 62 * mm, 26 * mm
    cx, px = 18 * mm, 130 * mm
    cy = ay - 42 * mm
    box(c, cx, cy, cw, ch, "Client organisation", ["Owns projects and tenders", "Awards work, measures impact"], PALE)
    box(c, px, cy, cw, ch, "Service provider", ["Bids, delivers milestones", "Uploads evidence, invoices"], PALE)
    arrow(c, cx + cw, cy + ch / 2 + 3 * mm, px, cy + ch / 2 + 3 * mm)
    arrow(c, px, cy + ch / 2 - 3 * mm, cx + cw, cy + ch / 2 - 3 * mm)
    label(c, W / 2, cy + ch / 2 + 6 * mm, "tender / award")
    label(c, W / 2, cy + ch / 2 - 9 * mm, "evidence / invoice")
    arrow(c, ax + 14 * mm, ay, cx + cw / 2, cy + ch)
    arrow(c, ax + admin_w - 14 * mm, ay, px + cw / 2, cy + ch)

    row1 = [
        ("Project manager", ["Same client team", "Day-to-day tasks"]),
        ("Partner", ["Shaqra University", "Shared projects"]),
        ("Volunteer", ["Logs hours", "Client verifies"]),
    ]
    row2 = [
        ("Beneficiary", ["Own service record", "Consent held by client"]),
        ("Government", ["Approved reports", "Oversight only"]),
    ]
    rw, rh = 56 * mm, 22 * mm
    for i, (title, lines) in enumerate(row1):
        x = 16 * mm + i * (rw + 8 * mm)
        box(c, x, 78 * mm, rw, rh, title, lines, SOFT)
        arrow(c, cx + cw / 2, cy, x + rw / 2, 78 * mm + rh)
    for i, (title, lines) in enumerate(row2):
        x = 44 * mm + i * (rw + 10 * mm)
        box(c, x, 48 * mm, rw, rh, title, lines, SOFT)
        arrow(c, cx + cw / 2, cy, x + rw / 2, 48 * mm + rh)

    c.setFillColor(MUTED)
    c.setFont("Times-Italic", 9)
    c.drawString(16 * mm, 38 * mm, "Pending providers stay hidden from the public directory until super admin verifies them.")
    footer(c)
    c.showPage()

    # PAGE 3
    header(c, 3)
    y = H - 30 * mm
    c.setFillColor(DARK)
    c.setFont("Times-Bold", 20)
    c.drawString(16 * mm, y, "End-to-end workflow")

    steps = [
        ("1", "Join", "Client picks a plan and creates the organisation. Provider registers CR, sectors and licences."),
        ("2", "Verify", "Super admin checks the commercial registration. Only verified firms appear in the public directory."),
        ("3", "Plan", "Client creates the project, indicators and planting plan. Species filter and calculator feed planting lines."),
        ("4", "Tender", "Posting freezes the scope. Providers browse, register interest, then bid through a private invitation."),
        ("5", "Award", "Client compares bids. Award declines losing bids and drafts a service agreement."),
        ("6", "Deliver", "Provider submits each milestone with evidence. Client accepts or returns the milestone."),
        ("7", "Measure", "Field quantities update tree indicators. Client prepares impact, SROI or ESG reports."),
        ("8", "Report", "Approved reports can be seen by government. Invoices and objections stay on the audit trail."),
    ]
    y = H - 42 * mm
    for num, title, body in steps:
        c.setFillColor(GREEN)
        c.circle(22 * mm, y + 1.5 * mm, 5 * mm, fill=1, stroke=0)
        c.setFillColor(white)
        c.setFont("Times-Bold", 11)
        c.drawCentredString(22 * mm, y - 0.5 * mm, num)
        c.setFillColor(DARK)
        c.setFont("Times-Bold", 12)
        c.drawString(32 * mm, y + 2 * mm, title)
        c.setFillColor(MUTED)
        c.setFont("Times-Roman", 10)
        lines = wrap(c, body, "Times-Roman", 10, W - 50 * mm)
        ty = y - 4 * mm
        for line in lines:
            c.drawString(32 * mm, ty, line)
            ty -= 4.6 * mm
        if num != "8":
            c.setStrokeColor(LINE)
            c.setLineWidth(1)
            c.line(22 * mm, y - 6 * mm, 22 * mm, ty - 1 * mm)
        y = ty - 6 * mm

    footer(c)
    c.showPage()

    # PAGE 4
    header(c, 4)
    y = H - 30 * mm
    c.setFillColor(DARK)
    c.setFont("Times-Bold", 20)
    c.drawString(16 * mm, y, "Demo accounts")
    y -= 8 * mm
    c.setFillColor(MUTED)
    c.setFont("Times-Roman", 11)
    c.drawString(16 * mm, y, "Open http://127.0.0.1:5173/login and use a demo button, or sign in with these accounts.")

    rows = [
        ("Super admin", "Runs the platform", "alsubaie1419@gmail.com", "Subaie@2030"),
        ("Client organisation", "Owns Green Roads project", "client@greenimpact.sa", "Client@2030"),
        ("Project manager", "Same client team", "manager@greenimpact.sa", "Manager@2030"),
        ("Verified provider", "Najd Native Nurseries", "provider@greenimpact.sa", "Provider@2030"),
        ("Pending provider", "Waiting for verification", "nursery@greenimpact.sa", "Nursery@2030"),
        ("Partner", "Shaqra University", "partner@greenimpact.sa", "Partner@2030"),
        ("Volunteer", "Logs planting hours", "volunteer@greenimpact.sa", "Volunteer@2030"),
        ("Beneficiary", "Sees own record", "beneficiary@greenimpact.sa", "Beneficiary@2030"),
        ("Government", "Approved reports", "gov@greenimpact.sa", "Gov@2030"),
    ]

    table_top = y - 8 * mm
    cols = [16 * mm, 58 * mm, 108 * mm, 162 * mm]
    headers = ["Role", "Purpose", "Email", "Password"]
    c.setFillColor(GREEN)
    c.rect(16 * mm, table_top - 7 * mm, W - 32 * mm, 8 * mm, fill=1, stroke=0)
    c.setFillColor(white)
    c.setFont("Times-Bold", 9)
    for x, htxt in zip(cols, headers):
        c.drawString(x + 1.5 * mm, table_top - 4.8 * mm, htxt)

    rh = 9.2 * mm
    for i, row in enumerate(rows):
        yy = table_top - 7 * mm - (i + 1) * rh
        c.setFillColor(PALE if i % 2 == 0 else white)
        c.rect(16 * mm, yy, W - 32 * mm, rh, fill=1, stroke=0)
        c.setStrokeColor(LINE)
        c.line(16 * mm, yy, W - 16 * mm, yy)
        c.setFillColor(DARK)
        c.setFont("Times-Bold", 8.5)
        c.drawString(cols[0] + 1.5 * mm, yy + 3.2 * mm, row[0])
        c.setFont("Times-Roman", 8.5)
        c.setFillColor(MUTED)
        c.drawString(cols[1] + 1.5 * mm, yy + 3.2 * mm, row[1])
        c.drawString(cols[2] + 1.5 * mm, yy + 3.2 * mm, row[2])
        c.drawString(cols[3] + 1.5 * mm, yy + 3.2 * mm, row[3])

    y = table_top - 7 * mm - len(rows) * rh - 12 * mm
    c.setFillColor(DARK)
    c.setFont("Times-Bold", 13)
    c.drawString(16 * mm, y, "Suggested demo order")
    y -= 8 * mm
    walk = [
        "1. Sign in as client and open Green Roads — Sector One.",
        "2. Sign in as provider and open opportunities and contracts.",
        "3. Sign in as super admin and open provider verification.",
        "4. Sign in as volunteer, beneficiary, partner and government to see the same work from those sides.",
    ]
    c.setFont("Times-Roman", 11)
    c.setFillColor(DARK)
    for line in walk:
        c.drawString(16 * mm, y, line)
        y -= 6.5 * mm

    footer(c)
    c.save()
    print(OUT)
    print("bytes", os.path.getsize(OUT))


if __name__ == "__main__":
    main()
