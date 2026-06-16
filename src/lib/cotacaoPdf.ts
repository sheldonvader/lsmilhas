import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import logoB64 from "@/assets/logo.jpg";
import logoSmilesB64 from "@/assets/logo-smiles.png";
import logoLatamB64 from "@/assets/logo-latam.png";
import logoAzulB64 from "@/assets/logo-azul.png";

/* ────────────────────── Types ────────────────────── */

interface MilesOption {
  programa: string;
  milhas: number;
  cpm: number;
  taxaEmbarque: number;
  link?: string;
}

interface CashOption {
  companhia: string;
  valor: number;
  observacoes: string;
  link?: string;
}

interface CotacaoData {
  tipoViagem: "ida" | "ida_volta";
  origem: string;
  destino: string;
  dataIda: string;
  dataVolta: string;
  passageiro: string;
  observacoes: string;
  milesOptions: MilesOption[];
  cashOptions: CashOption[];
  isInternal?: boolean;
}

/* ────────────────────── Helpers ────────────────────── */

const fmtCurrency = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const fmtNumber = (v: number) =>
  v.toLocaleString("pt-BR");

const fmtDate = (d: string) => {
  if (!d) return "";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
};

const fmtDateTime = () => {
  const now = new Date();
  return {
    date: now.toLocaleDateString("pt-BR"),
    time: now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
  };
};

const calcValorReais = (milhas: number, cpm: number) => (milhas * cpm) / 1000;
const calcValorTotal = (milhas: number, cpm: number, taxa: number) =>
  calcValorReais(milhas, cpm) + taxa;

/* ────────────────────── Palette ────────────────────── */

const C = {
  primary: [30, 58, 138] as [number, number, number],
  primaryLight: [59, 130, 246] as [number, number, number],
  headerBg: [23, 37, 84] as [number, number, number],
  dark: [15, 23, 42] as [number, number, number],
  muted: [100, 116, 139] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
  lightBg: [248, 250, 252] as [number, number, number],
  cardBg: [241, 245, 249] as [number, number, number],
  border: [203, 213, 225] as [number, number, number],
  success: [22, 163, 74] as [number, number, number],
  successBg: [220, 252, 231] as [number, number, number],
  successDark: [20, 83, 45] as [number, number, number],
  gold: [161, 98, 7] as [number, number, number],
  goldBg: [254, 249, 195] as [number, number, number],
  link: [37, 99, 235] as [number, number, number],
  tableHead: [30, 58, 138] as [number, number, number],
  tableStripe: [248, 250, 252] as [number, number, number],
};

/* ────────────────────── Logo helpers ────────────────────── */

const airlineLogoMap: Record<string, string> = {
  smiles: logoSmilesB64,
  latam: logoLatamB64,
  azul: logoAzulB64,
  gol: logoSmilesB64,
};

function urlToDataUrl(url: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve("");
    img.src = url;
  });
}

/* ────────────────────── Main generator ────────────────────── */

export async function generateCotacaoPdf(data: CotacaoData) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentW = pageW - margin * 2;
  let y = 0;
  const isInternal = data.isInternal ?? false;
  const linkAnnotations: { x: number; y: number; w: number; h: number; url: string }[] = [];

  // Pre-load logos
  const logoDataUrl = await urlToDataUrl(logoB64);
  const airlineDataUrls: Record<string, string> = {};
  const allNames = [
    ...data.milesOptions.map((o) => o.programa),
    ...data.cashOptions.map((o) => o.companhia),
  ];
  for (const name of allNames) {
    const lower = name.toLowerCase().trim();
    for (const [key, src] of Object.entries(airlineLogoMap)) {
      if (lower.includes(key) && !airlineDataUrls[key]) {
        airlineDataUrls[key] = await urlToDataUrl(src);
      }
    }
  }
  const getAirlineLogo = (name: string): string | null => {
    const lower = name.toLowerCase().trim();
    for (const key of Object.keys(airlineLogoMap)) {
      if (lower.includes(key) && airlineDataUrls[key]) return airlineDataUrls[key];
    }
    return null;
  };

  const checkPageBreak = (needed: number) => {
    if (y + needed > pageH - 25) {
      doc.addPage();
      y = 20;
    }
  };

  /* ══════════════════════════════════════════════
     A. HEADER
     ══════════════════════════════════════════════ */

  // Dark blue gradient-like header
  doc.setFillColor(...C.headerBg);
  doc.rect(0, 0, pageW, 38, "F");

  // Accent bar
  doc.setFillColor(...C.primaryLight);
  doc.rect(0, 38, pageW, 1.5, "F");

  // Logo
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, "PNG", margin, 5, 14, 14);
    } catch { /* ignore */ }
  }

  // Title
  doc.setTextColor(...C.white);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("Cotacao de Passagem", margin + 20, 16);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(
    isInternal ? "Documento interno - uso exclusivo da equipe" : "Comparativo de opcoes para sua viagem",
    margin + 20,
    23
  );

  // Date/time top-right
  const { date: todayDate, time: todayTime } = fmtDateTime();
  doc.setFontSize(7.5);
  doc.setTextColor(180, 200, 255);
  doc.text(`Emitido em ${todayDate}`, pageW - margin, 13, { align: "right" });
  doc.text(`as ${todayTime}`, pageW - margin, 18, { align: "right" });

  if (isInternal) {
    doc.setFillColor(220, 38, 38);
    doc.roundedRect(pageW - margin - 28, 24, 28, 7, 1, 1, "F");
    doc.setTextColor(...C.white);
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "bold");
    doc.text("USO INTERNO", pageW - margin - 14, 28.5, { align: "center" });
  }

  y = 46;

  /* ══════════════════════════════════════════════
     B. DADOS DA VIAGEM
     ══════════════════════════════════════════════ */

  // Section title
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...C.primary);
  doc.text("DADOS DA VIAGEM", margin, y);
  y += 2;

  // Thin accent line under title
  doc.setDrawColor(...C.primaryLight);
  doc.setLineWidth(0.5);
  doc.line(margin, y, margin + 42, y);
  y += 5;

  // Build fields
  const fields: [string, string][] = [];
  fields.push(["Tipo de viagem", data.tipoViagem === "ida_volta" ? "Ida e volta" : "Somente ida"]);

  const origemStr = data.origem || "-";
  const destinoStr = data.destino || "-";
  const arrow = data.tipoViagem === "ida_volta" ? "  ⇄  " : "  →  ";
  // Use safe ASCII arrow to avoid broken chars in PDF
  const trechoText = `${origemStr}${arrow}${destinoStr}`;
  fields.push(["Trecho", trechoText]);

  fields.push(["Data de ida", fmtDate(data.dataIda)]);
  if (data.tipoViagem === "ida_volta" && data.dataVolta) {
    fields.push(["Data de volta", fmtDate(data.dataVolta)]);
  }
  if (data.passageiro) fields.push(["Passageiro", data.passageiro]);
  if (data.observacoes) fields.push(["Observacoes", data.observacoes]);

  // Card background
  const cardH = 8 + fields.length * 7;
  doc.setFillColor(...C.cardBg);
  doc.setDrawColor(...C.border);
  doc.roundedRect(margin, y, contentW, cardH, 2, 2, "FD");

  let lineY = y + 7;
  doc.setFontSize(8.5);
  doc.setTextColor(...C.dark);

  for (const [label, value] of fields) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.muted);
    doc.text(`${label}:`, margin + 5, lineY);
    const labelW = doc.getTextWidth(`${label}:`);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.dark);
    doc.text(value, margin + 5 + labelW + 2, lineY);
    lineY += 7;
  }

  y += cardH + 10;

  /* ══════════════════════════════════════════════
     C. OPÇÕES COM MILHAS
     ══════════════════════════════════════════════ */

  if (data.milesOptions.length > 0) {
    checkPageBreak(40);

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.primary);
    doc.text(isInternal ? "OPCOES COM MILHAS" : "OPCOES DE PASSAGEM", margin, y);
    y += 2;
    doc.setDrawColor(...C.primaryLight);
    doc.setLineWidth(0.5);
    doc.line(margin, y, margin + 42, y);
    y += 5;

    // Determine best option
    let bestIdx = -1;
    let bestTotal = Infinity;
    data.milesOptions.forEach((o, i) => {
      const total = calcValorTotal(o.milhas, o.cpm, o.taxaEmbarque);
      if (total > 0 && total < bestTotal) {
        bestTotal = total;
        bestIdx = i;
      }
    });

    // Build table
    const milesHead = isInternal
      ? [["Companhia", "Milhas", "CPM", "Taxa de embarque", "Valor em milhas", "Valor total", ""]]
      : [["Companhia", "Valor da passagem", "Taxa de embarque", "Valor total", ""]];

    const milesRows = data.milesOptions.map((o) => {
      const valorReais = calcValorReais(o.milhas, o.cpm);
      const valorTotal = calcValorTotal(o.milhas, o.cpm, o.taxaEmbarque);
      if (isInternal) {
        return [
          "",
          fmtNumber(o.milhas),
          o.cpm.toFixed(2),
          fmtCurrency(o.taxaEmbarque),
          fmtCurrency(valorReais),
          fmtCurrency(valorTotal),
          o.link ? "Ver opcao" : "",
        ];
      }
      return [
        "",
        fmtCurrency(valorReais),
        fmtCurrency(o.taxaEmbarque),
        fmtCurrency(valorTotal),
        o.link ? "Ver opcao" : "",
      ];
    });

    const linkColIdx = isInternal ? 6 : 4;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: milesHead,
      body: milesRows,
      theme: "striped",
      headStyles: {
        fillColor: C.tableHead,
        textColor: C.white,
        fontStyle: "bold",
        fontSize: 7.5,
        halign: "center",
        cellPadding: 3,
      },
      bodyStyles: {
        fontSize: 8,
        textColor: C.dark,
        minCellHeight: 11,
        cellPadding: 2.5,
      },
      alternateRowStyles: {
        fillColor: C.tableStripe,
      },
      styles: {
        lineColor: C.border,
        lineWidth: 0.2,
      },
      columnStyles: isInternal
        ? {
            0: { halign: "center", cellWidth: 20 },
            1: { halign: "right" },
            2: { halign: "right" },
            3: { halign: "right" },
            4: { halign: "right" },
            5: { halign: "right", fontStyle: "bold" },
            6: { halign: "center", cellWidth: 22 },
          }
        : {
            0: { halign: "center", cellWidth: 20 },
            1: { halign: "right" },
            2: { halign: "right" },
            3: { halign: "right", fontStyle: "bold" },
            4: { halign: "center", cellWidth: 22 },
          },
      didDrawCell: (hookData) => {
        // Airline logo in col 0
        if (hookData.section === "body" && hookData.column.index === 0) {
          const opt = data.milesOptions[hookData.row.index];
          if (opt) {
            const logoUrl = getAirlineLogo(opt.programa);
            if (logoUrl) {
              try {
                const cx = hookData.cell.x + hookData.cell.width / 2 - 4;
                const cy = hookData.cell.y + hookData.cell.height / 2 - 4;
                doc.addImage(logoUrl, "PNG", cx, cy, 8, 8);
              } catch { /* ignore */ }
            }
          }
        }
        // Link in last col
        if (hookData.section === "body" && hookData.column.index === linkColIdx) {
          const opt = data.milesOptions[hookData.row.index];
          if (opt?.link) {
            const cell = hookData.cell;
            doc.setTextColor(...C.link);
            doc.setFontSize(7);
            doc.setFont("helvetica", "normal");
            const tx = cell.x + cell.width / 2;
            const ty = cell.y + cell.height / 2 + 1;
            doc.text("Ver opcao", tx, ty, { align: "center" });
            linkAnnotations.push({ x: cell.x, y: cell.y, w: cell.width, h: cell.height, url: opt.link });
          }
        }
      },
      didParseCell: (hookData) => {
        // Highlight best row
        if (hookData.section === "body" && hookData.row.index === bestIdx) {
          hookData.cell.styles.fillColor = C.successBg as [number, number, number];
          hookData.cell.styles.fontStyle = "bold";
        }
        // Hide link text (we draw it manually)
        if (hookData.section === "body" && hookData.column.index === linkColIdx) {
          hookData.cell.styles.textColor = [255, 255, 255] as [number, number, number];
          hookData.cell.styles.fontSize = 1;
        }
      },
    });

    y = (doc as any).lastAutoTable.finalY + 10;
  }

  /* ══════════════════════════════════════════════
     D. OPÇÕES EM DINHEIRO
     ══════════════════════════════════════════════ */

  if (data.cashOptions.length > 0) {
    checkPageBreak(40);

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.primary);
    doc.text("OPCOES EM DINHEIRO", margin, y);
    y += 2;
    doc.setDrawColor(...C.primaryLight);
    doc.setLineWidth(0.5);
    doc.line(margin, y, margin + 42, y);
    y += 5;

    let bestCashIdx = -1;
    let bestCashVal = Infinity;
    data.cashOptions.forEach((o, i) => {
      if (o.valor > 0 && o.valor < bestCashVal) {
        bestCashVal = o.valor;
        bestCashIdx = i;
      }
    });

    const hasObs = data.cashOptions.some((o) => o.observacoes);
    const cashHead = hasObs
      ? [["Companhia", "Valor (R$)", "Observacoes", ""]]
      : [["Companhia", "Valor (R$)", ""]];

    const cashRows = data.cashOptions.map((o) => {
      const row = ["", fmtCurrency(o.valor)];
      if (hasObs) row.push(o.observacoes || "-");
      row.push(o.link ? "Ver opcao" : "");
      return row;
    });

    const cashLinkCol = hasObs ? 3 : 2;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: cashHead,
      body: cashRows,
      theme: "striped",
      headStyles: {
        fillColor: C.tableHead,
        textColor: C.white,
        fontStyle: "bold",
        fontSize: 7.5,
        halign: "center",
        cellPadding: 3,
      },
      bodyStyles: {
        fontSize: 8,
        textColor: C.dark,
        minCellHeight: 11,
        cellPadding: 2.5,
      },
      alternateRowStyles: {
        fillColor: C.tableStripe,
      },
      styles: {
        lineColor: C.border,
        lineWidth: 0.2,
      },
      columnStyles: {
        0: { halign: "center", cellWidth: 20 },
        1: { halign: "right", fontStyle: "bold" },
        ...(hasObs ? { 2: { halign: "left" } } : {}),
        [cashLinkCol]: { halign: "center", cellWidth: 22 },
      },
      didDrawCell: (hookData) => {
        if (hookData.section === "body" && hookData.column.index === 0) {
          const opt = data.cashOptions[hookData.row.index];
          if (opt) {
            const logoUrl = getAirlineLogo(opt.companhia);
            if (logoUrl) {
              try {
                const cx = hookData.cell.x + hookData.cell.width / 2 - 4;
                const cy = hookData.cell.y + hookData.cell.height / 2 - 4;
                doc.addImage(logoUrl, "PNG", cx, cy, 8, 8);
              } catch { /* ignore */ }
            }
          }
        }
        if (hookData.section === "body" && hookData.column.index === cashLinkCol) {
          const opt = data.cashOptions[hookData.row.index];
          if (opt?.link) {
            const cell = hookData.cell;
            doc.setTextColor(...C.link);
            doc.setFontSize(7);
            doc.setFont("helvetica", "normal");
            const tx = cell.x + cell.width / 2;
            const ty = cell.y + cell.height / 2 + 1;
            doc.text("Ver opcao", tx, ty, { align: "center" });
            linkAnnotations.push({ x: cell.x, y: cell.y, w: cell.width, h: cell.height, url: opt.link });
          }
        }
      },
      didParseCell: (hookData) => {
        if (hookData.section === "body" && hookData.row.index === bestCashIdx) {
          hookData.cell.styles.fillColor = C.successBg as [number, number, number];
          hookData.cell.styles.fontStyle = "bold";
        }
        if (hookData.section === "body" && hookData.column.index === cashLinkCol) {
          hookData.cell.styles.textColor = [255, 255, 255] as [number, number, number];
          hookData.cell.styles.fontSize = 1;
        }
      },
    });

    y = (doc as any).lastAutoTable.finalY + 10;
  }

  // Register link annotations
  for (const ann of linkAnnotations) {
    doc.link(ann.x, ann.y, ann.w, ann.h, { url: ann.url });
  }

  /* ══════════════════════════════════════════════
     E. RESUMO DA MELHOR OPÇÃO
     ══════════════════════════════════════════════ */

  type RankedOption = { label: string; tipo: string; valor: number };
  const allOptions: RankedOption[] = [];

  data.milesOptions.forEach((o) => {
    const total = calcValorTotal(o.milhas, o.cpm, o.taxaEmbarque);
    if (total > 0) allOptions.push({ label: o.programa || "Programa", tipo: "Milhas", valor: total });
  });
  data.cashOptions.forEach((o) => {
    if (o.valor > 0) allOptions.push({ label: o.companhia || "Companhia", tipo: "Dinheiro", valor: o.valor });
  });

  allOptions.sort((a, b) => a.valor - b.valor);

  if (allOptions.length > 0) {
    checkPageBreak(60);

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.primary);
    doc.text("MELHOR OPCAO ENCONTRADA", margin, y);
    y += 2;
    doc.setDrawColor(...C.primaryLight);
    doc.setLineWidth(0.5);
    doc.line(margin, y, margin + 52, y);
    y += 5;

    const best = allOptions[0];
    const hasTwoOptions = allOptions.length >= 2;
    const summaryCardH = hasTwoOptions ? 54 : 32;

    // Green highlight card
    doc.setFillColor(...C.successBg);
    doc.setDrawColor(...C.success);
    doc.setLineWidth(0.4);
    doc.roundedRect(margin, y, contentW, summaryCardH, 3, 3, "FD");

    let sY = y + 9;

    // Best option label
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.success);
    doc.text("MELHOR OPCAO", margin + 6, sY);

    sY += 7;
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.dark);
    doc.text(`${best.label} (${best.tipo})`, margin + 6, sY);

    // Value right-aligned
    doc.setTextColor(...C.success);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(fmtCurrency(best.valor), contentW + margin - 6, sY, { align: "right" });

    // Trip summary below
    sY += 6;
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.muted);
    const trechoResume = `${origemStr} - ${destinoStr}  |  ${fmtDate(data.dataIda)}${data.tipoViagem === "ida_volta" && data.dataVolta ? ` a ${fmtDate(data.dataVolta)}` : ""}`;
    doc.text(trechoResume, margin + 6, sY);

    if (hasTwoOptions) {
      const second = allOptions[1];
      const diff = second.valor - best.valor;
      const pct = second.valor > 0 ? (diff / second.valor) * 100 : 0;

      sY += 10;

      // Divider
      doc.setDrawColor(...C.success);
      doc.setLineWidth(0.15);
      doc.line(margin + 6, sY - 4, contentW + margin - 6, sY - 4);

      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.muted);
      doc.text("2a OPCAO", margin + 6, sY);

      sY += 6;
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.dark);
      doc.text(`${second.label} (${second.tipo})`, margin + 6, sY);
      doc.text(fmtCurrency(second.valor), contentW + margin - 6, sY, { align: "right" });

      // Savings badge
      sY += 8;
      const savingsText = `Economia de ${fmtCurrency(diff)} (${pct.toFixed(1)}%) escolhendo a melhor opcao`;
      const savingsW = doc.getTextWidth(savingsText) + 12;
      const savingsX = pageW / 2 - savingsW / 2;
      doc.setFillColor(...C.success);
      doc.roundedRect(savingsX, sY - 4, savingsW, 7, 1.5, 1.5, "F");
      doc.setTextColor(...C.white);
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.text(savingsText, pageW / 2, sY + 0.5, { align: "center" });
    }

    y += summaryCardH + 10;
  }

  /* ══════════════════════════════════════════════
     F. RODAPÉ
     ══════════════════════════════════════════════ */

  // Validity notice
  checkPageBreak(25);

  doc.setFillColor(...C.goldBg);
  doc.setDrawColor(...C.gold);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, contentW, 9, 1.5, 1.5, "FD");
  doc.setFontSize(7.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...C.gold);
  doc.text("Valores sujeitos a alteracao sem aviso previo.", pageW / 2, y + 5.5, { align: "center" });

  // Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Footer line
    doc.setDrawColor(...C.border);
    doc.setLineWidth(0.3);
    doc.line(margin, pageH - 15, pageW - margin, pageH - 15);

    doc.setFontSize(6.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.muted);
    doc.text(
      `Cotacao emitida em ${todayDate} as ${todayTime}`,
      margin,
      pageH - 10
    );
    doc.text("LS Milhas", pageW - margin, pageH - 10, { align: "right" });
    doc.text(`Pagina ${i} de ${totalPages}`, pageW / 2, pageH - 10, { align: "center" });
  }

  /* ══════════════════════════════════════════════
     SAVE
     ══════════════════════════════════════════════ */

  const suffix = isInternal ? "_interno" : "_cliente";
  const safeOrigem = (data.origem || "origem").replace(/[^a-zA-Z0-9]/g, "");
  const safeDestino = (data.destino || "destino").replace(/[^a-zA-Z0-9]/g, "");
  const fileName = `cotacao_${safeOrigem}_${safeDestino}_${new Date().toISOString().slice(0, 10)}${suffix}.pdf`;
  doc.save(fileName);
}
