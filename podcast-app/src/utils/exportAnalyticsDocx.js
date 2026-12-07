import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  WidthType,
  HeadingLevel,
  AlignmentType,
} from "docx";

const createHeaderCell = (text) =>
  new TableCell({
    shading: { fill: "EDE7F6" },
    children: [
      new Paragraph({
        children: [new TextRun({ text, bold: true, color: "4527A0", size: 22 })],
      }),
    ],
  });

const createTextCell = (text) =>
  new TableCell({
    children: [
      new Paragraph({
        children: [new TextRun({ text: String(text ?? "—"), size: 20 })],
      }),
    ],
  });

export async function downloadAdminAnalyticsDocx({
  periodLabel,
  summary,
  podcastsRanking,
  topEpisodes,
  topCommenters,
}) {
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: "Аналитический отчёт платформы подкастов",
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 300 },
            children: [
              new TextRun({
                text: `Отчётный период: ${periodLabel} • Дата формирования: ${new Date().toLocaleDateString("ru-RU")}`,
                italics: true,
                color: "666666",
                size: 20,
              }),
            ],
          }),

          // 1. Сводка за период
          new Paragraph({
            text: "1. Общая сводка активности",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 120 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: `• Всего подкастов на платформе: `, bold: true }),
              new TextRun(String(summary.totalPodcasts)),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: `• Всего выпусков: `, bold: true }),
              new TextRun(String(summary.totalEpisodes)),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: `• Всего подписок / за выбранный месяц: `, bold: true }),
              new TextRun(`${summary.totalSubscriptions} / +${summary.periodSubscriptions}`),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: `• Всего комментариев / за выбранный месяц: `, bold: true }),
              new TextRun(`${summary.totalComments} / +${summary.periodComments}`),
            ],
          }),
          new Paragraph({
            spacing: { after: 240 },
            children: [
              new TextRun({ text: `• Суммарное количество прослушиваний: `, bold: true }),
              new TextRun(String(summary.totalPlays)),
            ],
          }),

          // 2. Рейтинг подкастов
          new Paragraph({
            text: "2. Рейтинг подкастов по ключевым метрикам",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 120 },
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  createHeaderCell("№"),
                  createHeaderCell("Подкаст"),
                  createHeaderCell("Подписчики"),
                  createHeaderCell("Прослушивания"),
                  createHeaderCell("Комментарии"),
                ],
              }),
              ...podcastsRanking.map(
                (p, idx) =>
                  new TableRow({
                    children: [
                      createTextCell(idx + 1),
                      createTextCell(p.title),
                      createTextCell(p.subscribersCount),
                      createTextCell(p.playsCount),
                      createTextCell(p.commentsCount),
                    ],
                  })
              ),
            ],
          }),

          // 3. Топ выпусков по прослушиваниям
          new Paragraph({
            text: "3. Топ выпусков по прослушиваниям",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 260, after: 120 },
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  createHeaderCell("№"),
                  createHeaderCell("Выпуск"),
                  createHeaderCell("Подкаст"),
                  createHeaderCell("Длительность"),
                  createHeaderCell("Прослушивания"),
                ],
              }),
              ...topEpisodes.map(
                (ep, idx) =>
                  new TableRow({
                    children: [
                      createTextCell(idx + 1),
                      createTextCell(ep.title),
                      createTextCell(ep.podcastName || "—"),
                      createTextCell(`${ep.durationMinutes || 0} мин.`),
                      createTextCell(ep.playsCount || 0),
                    ],
                  })
              ),
            ],
          }),

          // 4. Активность комментаторов за период
          new Paragraph({
            text: `4. Активность комментаторов (${periodLabel})`,
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 260, after: 120 },
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  createHeaderCell("№"),
                  createHeaderCell("Пользователь"),
                  createHeaderCell("Комментариев за месяц"),
                  createHeaderCell("Всего комментариев"),
                ],
              }),
              ...(topCommenters.length > 0
                ? topCommenters.map(
                    (u, idx) =>
                      new TableRow({
                        children: [
                          createTextCell(idx + 1),
                          createTextCell(u.email),
                          createTextCell(u.periodCount),
                          createTextCell(u.totalCount),
                        ],
                      })
                  )
                : [
                    new TableRow({
                      children: [
                        createTextCell("—"),
                        createTextCell("За выбранный месяц комментариев нет"),
                        createTextCell(0),
                        createTextCell(0),
                      ],
                    }),
                  ]),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `podcast-analytics-${new Date().toISOString().slice(0, 7)}.docx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}