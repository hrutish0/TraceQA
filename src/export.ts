import type { Data } from "./model";
export async function report(data: Data, pdf: boolean) {
  const tables = [
    {
      name: "Defects",
      head: ["ID", "Title", "Severity", "Priority", "Status", "Owner"],
      rows: data.bugs.map((b) => [
        "QA-" + b.id,
        b.title,
        b.severity,
        b.priority,
        b.status,
        b.owner,
      ]),
    },
    {
      name: "Regression",
      head: ["Suite", "Case", "Steps", "Expected", "Result"],
      rows: data.suites.flatMap((s) =>
        s.cases.map((c) => [s.name, c.title, c.steps, c.expected, c.result]),
      ),
    },
  ];
  const label =
    "TraceQA   /   Test report   /   " + new Date().toLocaleDateString();
  if (pdf) {
    const { jsPDF } = await import("jspdf"),
      { autoTable } = await import("jspdf-autotable");
    const doc = new jsPDF("landscape");
    tables.forEach((t, i) => {
      if (i) doc.addPage();
      doc
        .setTextColor("#302966")
        .setFontSize(15)
        .text(label + "   /   " + t.name, 14, 16);
      autoTable(doc, {
        head: [t.head],
        body: t.rows,
        startY: 23,
        headStyles: { fillColor: "#5046cd" },
        styles: { fontSize: 9 },
        rowPageBreak: "avoid",
      });
    });
    doc.save("TraceQA.pdf");
  } else {
    const Excel = await import("exceljs");
    const book = new Excel.Workbook();
    for (const t of tables) {
      const sheet = book.addWorksheet(t.name, {
        views: [{ state: "frozen", ySplit: 2 }],
      });
      sheet.addRow([label]);
      sheet.mergeCells(1, 1, 1, t.head.length);
      sheet.addRow(t.head);
      sheet.addRows(t.rows);
      sheet.columns.forEach((c, i) => {
        c.width = i === 1 || t.name === "Regression" ? 34 : 22;
        c.alignment = { wrapText: true, vertical: "middle" };
      });
      for (const i of [1, 2]) {
        const row = sheet.getRow(i);
        row.height = 26;
        row.eachCell((c) => {
          c.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: i === 1 ? "FF272450" : "FF5046CD" },
          };
          c.font = { bold: true, color: { argb: "FFFFFFFF" } };
        });
      }
      sheet.autoFilter = {
        from: { row: 2, column: 1 },
        to: { row: 2, column: t.head.length },
      };
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([(await book.xlsx.writeBuffer()) as ArrayBuffer]),
    );
    a.download = "TraceQA.xlsx";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
}
