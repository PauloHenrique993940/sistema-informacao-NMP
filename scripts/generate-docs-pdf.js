// Gera docs/documentacao-sistema.pdf a partir de texto simples, sem dependências externas.
const fs = require('fs');
const path = require('path');

const PAGE_WIDTH = 595.28; // A4
const PAGE_HEIGHT = 841.89;
const MARGIN = 56;
const FONT_SIZE_TITLE = 20;
const FONT_SIZE_H2 = 13;
const FONT_SIZE_BODY = 10.5;
const LINE_HEIGHT = 15;
const MAX_LINE_WIDTH = PAGE_WIDTH - MARGIN * 2;

// Larguras médias aproximadas por caractere (Helvetica) para quebra de linha.
const AVG_CHAR_WIDTH = { regular: 5.2, bold: 5.6 };

function wrapText(text, fontSize, bold) {
  const avg = (bold ? AVG_CHAR_WIDTH.bold : AVG_CHAR_WIDTH.regular) * (fontSize / 10.5);
  const maxChars = Math.floor(MAX_LINE_WIDTH / avg);
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function escapePdfText(text) {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

const document = [
  { type: 'title', text: 'Sistema de Informação APS/AFM' },
  { type: 'subtitle', text: 'Documentação técnica e funcional — Setor de Logística' },
  { type: 'gap' },
  { type: 'h2', text: '1. Visão geral' },
  { type: 'p', text: 'O Sistema de Informação APS/AFM é uma plataforma web para acompanhamento de processos, materiais e comunicados de um setor de logística. Permite consulta pública (somente leitura) e gestão completa para usuários autenticados.' },
  { type: 'h2', text: '2. Funcionalidades principais' },
  { type: 'li', text: 'Dashboard com métricas de processos, materiais e prazos.' },
  { type: 'li', text: 'Gráficos interativos com opção de alternância entre pizza, barras e linha.' },
  { type: 'li', text: 'Cadastro, edição e exclusão de processos, materiais e informações (usuários autenticados).' },
  { type: 'li', text: 'Confirmação de recebimento de materiais e histórico de ações.' },
  { type: 'li', text: 'Atualização manual dos dados com indicador visual de carregamento.' },
  { type: 'h2', text: '3. Segurança implementada' },
  { type: 'li', text: 'Autenticação por sessão com cookie httpOnly e token de sessão.' },
  { type: 'li', text: 'Senhas armazenadas com hash (scrypt) e comparação por tempo constante (timing-safe).' },
  { type: 'li', text: 'Limitação de tentativas de login (rate limiting) para mitigar força bruta.' },
  { type: 'li', text: 'Validação de payload: tipos e tamanho máximo de campos em todas as rotas de escrita.' },
  { type: 'li', text: 'Consultas parametrizadas (proteção contra SQL Injection); tabelas e campos vêm de listas fixas no código.' },
  { type: 'li', text: 'Cabeçalhos HTTP de segurança: X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy e Strict-Transport-Security.' },
  { type: 'h2', text: '4. Identidade visual' },
  { type: 'p', text: 'Paleta inspirada na Bahia: azul turquesa (mar), amarelo sol e terracota, com cartões em tema escuro navy para reforçar a identidade de logística regional.' },
  { type: 'h2', text: '5. Perfis de acesso' },
  { type: 'li', text: 'Visitante: acesso somente leitura ao dashboard e listagens.' },
  { type: 'li', text: 'Administrador: acesso completo, incluindo cadastro, edição, exclusão e histórico.' },
  { type: 'h2', text: '6. Suporte' },
  { type: 'p', text: 'Em caso de dúvidas ou problemas de acesso, entre em contato com o administrador responsável pelo sistema.' },
];

function buildPages() {
  const pages = [];
  let current = [];
  let y = PAGE_HEIGHT - MARGIN;

  function newPage() {
    if (current.length) pages.push(current);
    current = [];
    y = PAGE_HEIGHT - MARGIN;
  }

  function ensureSpace(height) {
    if (y - height < MARGIN) newPage();
  }

  for (const block of document) {
    if (block.type === 'gap') {
      y -= LINE_HEIGHT;
      continue;
    }
    if (block.type === 'title') {
      ensureSpace(FONT_SIZE_TITLE + 6);
      current.push({ text: block.text, size: FONT_SIZE_TITLE, bold: true, x: MARGIN, y });
      y -= FONT_SIZE_TITLE + 8;
      continue;
    }
    if (block.type === 'subtitle') {
      ensureSpace(FONT_SIZE_H2 + 4);
      current.push({ text: block.text, size: FONT_SIZE_H2, bold: false, x: MARGIN, y });
      y -= FONT_SIZE_H2 + 14;
      continue;
    }
    if (block.type === 'h2') {
      ensureSpace(FONT_SIZE_H2 + LINE_HEIGHT);
      y -= 6;
      current.push({ text: block.text, size: FONT_SIZE_H2, bold: true, x: MARGIN, y });
      y -= LINE_HEIGHT;
      continue;
    }
    if (block.type === 'p' || block.type === 'li') {
      const indent = block.type === 'li' ? 16 : 0;
      const prefix = block.type === 'li' ? '• ' : '';
      const lines = wrapText(prefix + block.text, FONT_SIZE_BODY, false);
      for (const line of lines) {
        ensureSpace(LINE_HEIGHT);
        current.push({ text: line, size: FONT_SIZE_BODY, bold: false, x: MARGIN + indent, y });
        y -= LINE_HEIGHT;
      }
      continue;
    }
  }
  if (current.length) pages.push(current);
  return pages;
}

function buildPdf(pages) {
  const objects = [];
  const fontRegularId = 1;
  const fontBoldId = 2;
  objects[fontRegularId] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
  objects[fontBoldId] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>';

  const pageObjectIds = [];
  const contentObjectIds = [];
  let nextId = 3;
  const pagesId = nextId++;

  for (const page of pages) {
    const pageId = nextId++;
    const contentId = nextId++;
    pageObjectIds.push(pageId);
    contentObjectIds.push(contentId);

    let stream = 'BT\n';
    for (const item of page) {
      const font = item.bold ? '/F2' : '/F1';
      stream += `${font} ${item.size} Tf\n`;
      stream += `1 0 0 1 ${item.x.toFixed(2)} ${item.y.toFixed(2)} Tm\n`;
      stream += `(${escapePdfText(item.text)}) Tj\n`;
    }
    stream += 'ET';

    objects[contentId] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
    objects[pageId] = `<< /Type /Page /Parent ${pagesId} 0 R /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Contents ${contentId} 0 R >>`;
  }

  objects[pagesId] = `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjectIds.length} >>`;

  const catalogId = nextId++;
  objects[catalogId] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [null];
  for (let id = 1; id < nextId; id++) {
    offsets[id] = pdf.length;
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${nextId}\n`;
  pdf += '0000000000 65535 f \n';
  for (let id = 1; id < nextId; id++) {
    pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${nextId} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return pdf;
}

const pages = buildPages();
const pdfContent = buildPdf(pages);

const outDir = path.join(__dirname, '..', 'docs');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'documentacao-sistema.pdf');
fs.writeFileSync(outPath, pdfContent, 'latin1');

console.log(`PDF gerado em: ${outPath}`);
