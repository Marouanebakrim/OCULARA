import os
import json
from datetime import datetime
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

def get_cabinet_info(cabinet):
    if not cabinet:
        return "Cabinet Central", "Adresse non spécifiée", "Téléphone non spécifié"
    nom = getattr(cabinet, "nom", "Cabinet Central d'Ophtalmologie")
    adresse = getattr(cabinet, "adresse", "123 Rue de la Santé, Centre Ville")
    telephone = getattr(cabinet, "telephone", "0522123456")
    return nom, adresse, telephone

def draw_header(story, styles, cabinet_nom, cabinet_adresse, cabinet_tel):
    # Header block
    header_style = ParagraphStyle(
        'CabinetHeader',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor('#2c3e50'),
        spaceAfter=4
    )
    sub_style = ParagraphStyle(
        'CabinetSub',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#7f8c8d'),
    )
    story.append(Paragraph(cabinet_nom, header_style))
    story.append(Paragraph(f"{cabinet_adresse} | Tél: {cabinet_tel}", sub_style))
    story.append(Spacer(1, 10))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#bdc3c7'), spaceAfter=15))

def generer_ordonnance(ordonnance, patient, medecin) -> str:
    os.makedirs("static/pdf/ordonnances", exist_ok=True)
    filename = f"{ordonnance.id}.pdf"
    filepath = os.path.join("static/pdf/ordonnances", filename)
    
    doc = SimpleDocTemplate(filepath, pagesize=A4, rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40)
    story = []
    styles = getSampleStyleSheet()
    
    cabinet_nom, cabinet_adresse, cabinet_tel = get_cabinet_info(getattr(medecin, "cabinet", None))
    draw_header(story, styles, cabinet_nom, cabinet_adresse, cabinet_tel)
    
    # Metadata info (Doctor, Patient, Date)
    info_data = [
        [
            Paragraph(f"<b>Médecin :</b> Dr {medecin.prenom} {medecin.nom}<br/>Spécialité : {getattr(medecin, 'specialite', 'Ophtalmologue')}", styles['Normal']),
            Paragraph(f"<b>Patient :</b> {patient.prenom} {patient.nom}<br/>Sexe : {getattr(patient, 'sexe', '—')}", styles['Normal'])
        ],
        [
            Paragraph(f"<b>Date d'émission :</b> {ordonnance.date_emission.strftime('%d/%m/%Y')}", styles['Normal']),
            ""
        ]
    ]
    t_info = Table(info_data, colWidths=[250, 250])
    t_info.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_info)
    story.append(Spacer(1, 20))
    
    # Title
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=16,
        leading=20,
        alignment=1, # Center
        textColor=colors.HexColor('#2c3e50'),
        spaceAfter=20
    )
    story.append(Paragraph("ORDONNANCE", title_style))
    
    # Content
    content_style = ParagraphStyle(
        'ContentText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=16,
        spaceAfter=12
    )
    
    # Attempt to parse json structure if list of dicts
    try:
        meds = json.loads(ordonnance.contenu)
        if isinstance(meds, list):
            for i, med in enumerate(meds):
                med_name = med.get("nom", "")
                posologie = med.get("posologie", "")
                duree = med.get("duree", "")
                item_text = f"<b>{i+1}. {med_name}</b>"
                if posologie or duree:
                    item_text += f"<br/>&nbsp;&nbsp;&nbsp;&nbsp;Posologie : {posologie} | Durée : {duree}"
                story.append(Paragraph(item_text, content_style))
        else:
            story.append(Paragraph(str(ordonnance.contenu).replace("\n", "<br/>"), content_style))
    except Exception:
        story.append(Paragraph(str(ordonnance.contenu).replace("\n", "<br/>"), content_style))
        
    story.append(Spacer(1, 40))
    
    # Signature
    signature_style = ParagraphStyle(
        'Signature',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=11,
        leading=14,
        alignment=2, # Right
        spaceAfter=5
    )
    story.append(Paragraph("Signature du médecin :", styles['Normal']))
    story.append(Spacer(1, 10))
    story.append(Paragraph(f"<i>Dr {medecin.prenom} {medecin.nom}</i>", signature_style))
    
    doc.build(story)
    return filepath

def generer_rapport_medical(rapport, patient, medecin) -> str:
    os.makedirs("static/pdf/rapports", exist_ok=True)
    filename = f"{rapport.id}.pdf"
    filepath = os.path.join("static/pdf/rapports", filename)
    
    doc = SimpleDocTemplate(filepath, pagesize=A4, rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40)
    story = []
    styles = getSampleStyleSheet()
    
    cabinet_nom, cabinet_adresse, cabinet_tel = get_cabinet_info(getattr(medecin, "cabinet", None))
    draw_header(story, styles, cabinet_nom, cabinet_adresse, cabinet_tel)
    
    # Metadata info
    info_data = [
        [
            Paragraph(f"<b>Médecin :</b> Dr {medecin.prenom} {medecin.nom}<br/>Spécialité : {getattr(medecin, 'specialite', 'Ophtalmologue')}", styles['Normal']),
            Paragraph(f"<b>Patient :</b> {patient.prenom} {patient.nom}<br/>Sexe : {getattr(patient, 'sexe', '—')}", styles['Normal'])
        ],
        [
            Paragraph(f"<b>Date d'émission :</b> {rapport.date_emission.strftime('%d/%m/%Y')}", styles['Normal']),
            ""
        ]
    ]
    t_info = Table(info_data, colWidths=[250, 250])
    t_info.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_info)
    story.append(Spacer(1, 20))
    
    # Title
    type_label = str(rapport.type_rapport).upper()
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=16,
        leading=20,
        alignment=1, # Center
        textColor=colors.HexColor('#2c3e50'),
        spaceAfter=20
    )
    story.append(Paragraph(f"RAPPORT MEDICAL : {type_label}", title_style))
    
    # Content
    content_style = ParagraphStyle(
        'ContentText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=16,
        spaceAfter=12
    )
    
    story.append(Paragraph(str(rapport.contenu).replace("\n", "<br/>"), content_style))
    
    # If consultation diagnostic/treatment is available, we can display them (optional details)
    if hasattr(rapport, "consultation") and rapport.consultation:
        consultation = rapport.consultation
        if getattr(consultation, "diagnostic", None):
            story.append(Spacer(1, 10))
            story.append(Paragraph(f"<b>Diagnostic de consultation :</b> {consultation.diagnostic}", content_style))
        if getattr(consultation, "traitement", None):
            story.append(Paragraph(f"<b>Traitement :</b> {consultation.traitement}", content_style))
            
    story.append(Spacer(1, 40))
    
    # Signature
    signature_style = ParagraphStyle(
        'Signature',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=11,
        leading=14,
        alignment=2, # Right
    )
    story.append(Paragraph("Signature du médecin :", styles['Normal']))
    story.append(Spacer(1, 10))
    story.append(Paragraph(f"<i>Dr {medecin.prenom} {medecin.nom}</i>", signature_style))
    
    doc.build(story)
    return filepath

def generer_facture(facture, patient, cabinet) -> str:
    os.makedirs("static/pdf/factures", exist_ok=True)
    filename = f"{facture.id}.pdf"
    filepath = os.path.join("static/pdf/factures", filename)
    
    doc = SimpleDocTemplate(filepath, pagesize=A4, rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40)
    story = []
    styles = getSampleStyleSheet()
    
    cabinet_nom, cabinet_adresse, cabinet_tel = get_cabinet_info(cabinet)
    draw_header(story, styles, cabinet_nom, cabinet_adresse, cabinet_tel)
    
    # Metadata info (Invoice #, Date, Patient)
    statut_label = "PAYÉE" if facture.statut_paiement == "paye" else "EN ATTENTE DE PAIEMENT"
    statut_color = "#27ae60" if facture.statut_paiement == "paye" else "#e74c3c"
    
    info_data = [
        [
            Paragraph(f"<b>Patient :</b> {patient.prenom} {patient.nom}<br/>Adresse : {getattr(patient, 'adresse', '—')}<br/>Tél : {getattr(patient, 'telephone', '—')}", styles['Normal']),
            Paragraph(f"<b>Facture N° :</b> {facture.id[:8]}...<br/><b>Date d'émission :</b> {facture.date_emission.strftime('%d/%m/%Y')}<br/><b>Statut :</b> <font color='{statut_color}'><b>{statut_label}</b></font>", styles['Normal'])
        ],
        [
            "",
            Paragraph(f"<b>Mode de paiement :</b> {str(facture.mode_paiement).upper() if facture.mode_paiement else '—'}<br/><b>Date de paiement :</b> {facture.date_paiement.strftime('%d/%m/%Y') if facture.date_paiement else '—'}", styles['Normal'])
        ]
    ]
    t_info = Table(info_data, colWidths=[250, 250])
    t_info.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_info)
    story.append(Spacer(1, 25))
    
    # Invoice Lines Table
    table_data = [["Description", "Montant"]]
    for ligne in facture.lignes:
        table_data.append([ligne.description, f"{ligne.montant:.2f} €"])
        
    table_data.append(["TOTAL TTC", f"{facture.montant_total:.2f} €"])
    
    t_lines = Table(table_data, colWidths=[380, 120])
    t_style = [
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#34495e')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('ALIGN', (1, 0), (1, -1), 'RIGHT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
        ('TOPPADDING', (0, 0), (-1, 0), 8),
        ('GRID', (0, 0), (-1, -2), 0.5, colors.HexColor('#bdc3c7')),
        ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor('#ecf0f1')),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, -1), (-1, -1), 11),
        ('TOPPADDING', (0, -1), (-1, -1), 8),
        ('BOTTOMPADDING', (0, -1), (-1, -1), 8),
    ]
    t_lines.setStyle(TableStyle(t_style))
    story.append(t_lines)
    
    story.append(Spacer(1, 50))
    story.append(Paragraph("Merci de votre confiance.", styles['Normal']))
    
    doc.build(story)
    return filepath
