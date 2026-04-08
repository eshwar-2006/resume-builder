import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { NextResponse } from 'next/server';

interface PersonalInfo {
  name: string;
  email: string;
  phone: string;
  address: string;
  summary: string;
  targetJobTitle: string;
  targetJobDescription: string;
}

interface Experience {
  title: string;
  company: string;
  start: string;
  end: string;
  description: string;
}

interface Education {
  degree: string;
  school: string;
  year: string;
}

interface ResumePayload {
  resume: {
    personal: PersonalInfo;
    experience: Experience[];
    education: Education[];
    skills: string[];
  };
}

const drawText = (page: any, text: string, x: number, y: number, size: number, color: any, font: any) => {
  page.drawText(text, {
    x,
    y,
    size,
    font,
    color,
    lineHeight: size * 1.35,
  });
};

export async function POST(request: Request) {
  const body = (await request.json()) as ResumePayload;
  const { personal, experience, education, skills } = body.resume || {};

  const pdfDoc = await PDFDocument.create();
  let page = pdfDoc.addPage([595, 842]);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const margin = 48;

  let y = page.getHeight() - margin;

  drawText(page, personal.name || 'Your Name', margin, y, 20, rgb(0.08, 0.08, 0.1), boldFont);
  y -= 28;
  drawText(page, `${personal.email || ''} ${personal.phone ? ' | ' + personal.phone : ''}`, margin, y, 10, rgb(0.2, 0.2, 0.25), font);
  y -= 14;
  drawText(page, personal.address || '', margin, y, 10, rgb(0.2, 0.2, 0.25), font);
  y -= 18;
  if (personal.summary) {
    drawText(page, personal.summary, margin, y, 10, rgb(0.15, 0.15, 0.18), font);
    y -= 22;
  }
  if (personal.targetJobTitle || personal.targetJobDescription) {
    y -= 10;
    drawText(page, 'Target Position', margin, y, 14, rgb(0.06, 0.06, 0.08), boldFont);
    y -= 16;
    if (personal.targetJobTitle) {
      drawText(page, personal.targetJobTitle, margin, y, 12, rgb(0.1, 0.1, 0.12), boldFont);
      y -= 16;
    }
    if (personal.targetJobDescription) {
      drawText(page, personal.targetJobDescription, margin, y, 10, rgb(0.15, 0.15, 0.18), font);
      y -= 20;
    }
  }
  y -= 10;

  drawText(page, 'Experience', margin, y, 14, rgb(0.06, 0.06, 0.08), boldFont);
  y -= 20;

  experience.forEach((role) => {
    if (y < 140) {
      page = pdfDoc.addPage([595, 842]);
      y = page.getHeight() - margin;
    }

    drawText(page, `${role.title || 'Job Title'} | ${role.company || 'Company'}`, margin, y, 11, rgb(0.12, 0.12, 0.14), boldFont);
    y -= 16;
    drawText(page, `${role.start || ''} – ${role.end || ''}`, margin, y, 10, rgb(0.35, 0.35, 0.4), font);
    y -= 16;

    const lines = role.description?.split(/\r?\n/).filter(Boolean) || [];
    lines.forEach((line) => {
      drawText(page, line.startsWith('-') ? line : `- ${line}`, margin + 12, y, 10, rgb(0.12, 0.12, 0.14), font);
      y -= 14;
    });

    y -= 10;
  });

  if (y < 180) {
    page = pdfDoc.addPage([595, 842]);
    y = page.getHeight() - margin;
  }

  drawText(page, 'Education', margin, y, 14, rgb(0.06, 0.06, 0.08), boldFont);
  y -= 20;

  education.forEach((school) => {
    drawText(page, school.degree || 'Degree', margin, y, 11, rgb(0.12, 0.12, 0.14), boldFont);
    y -= 16;
    drawText(page, `${school.school || 'School'} · ${school.year || ''}`, margin, y, 10, rgb(0.35, 0.35, 0.4), font);
    y -= 18;
  });

  if (skills.length > 0) {
    drawText(page, 'Skills', margin, y, 14, rgb(0.06, 0.06, 0.08), boldFont);
    y -= 20;
    drawText(page, skills.filter(Boolean).join(' • '), margin, y, 10, rgb(0.12, 0.12, 0.14), font);
  }

  const pdfBytes = await pdfDoc.save();
  const pdfBuffer = Buffer.from(pdfBytes);
  return new Response(pdfBuffer, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename=resume.pdf',
    },
  });
}
