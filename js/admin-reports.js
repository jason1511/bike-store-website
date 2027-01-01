/* =========================
   ADMIN REPORTS
========================= */
function renderReportStockAnalyticsSummary(
  summary = {}
) {
  renderAdminStockSummary(
    summary,
    {
      totalStock:
        "reportStockAnalyticsTotalStock",

      activeBikes:
        "reportStockAnalyticsActiveBikes",

      lowStock:
        "reportStockAnalyticsLowStock",

      outOfStock:
        "reportStockAnalyticsOutOfStock"
    }
  );
}

function renderReportStockMovementList(
  movements = []
) {
  renderAdminStockMovementList(
    movements,
    "reportStockAnalyticsMovementList"
  );
}

function renderReportStockMovementChart(
  movements = [],
  analytics = {}
) {
  const granularity =
    analytics.granularity || "day";
  const rangeDays = Number(
    analytics.rangeDays || 14
  );
  const granularityLabel =
    typeof getAnalyticsGranularityLabel === "function"
      ? getAnalyticsGranularityLabel(granularity)
      : "hari";
  const rangeLabel =
    typeof getAnalyticsRangeLabel === "function"
      ? getAnalyticsRangeLabel(rangeDays)
      : `${rangeDays} hari terakhir`;
  const chartWidth = Math.max(
    760,
    100 + movements.length * 54
  );

  renderAdminStockMovementChart(
    movements,
    {
      targetId:
        "reportStockAnalyticsMovementChart",
      width: chartWidth,
      height: 260,
      paddingLeft: 54,
      paddingRight: 24,
      paddingTop: 52,
      paddingBottom: 38,
      labelCount: 8,
      summaryTargetId:
        "reportStockAnalyticsPeriodSummary",
      subtitle:
        `Masuk, terjual, adjustment, dan net per ${granularityLabel}`
    }
  );

  const chartDescription = document.getElementById(
    "reportStockAnalyticsChartDescription"
  );
  const listDescription = document.getElementById(
    "reportStockAnalyticsListDescription"
  );

  if (chartDescription) {
    chartDescription.textContent =
      `Masuk, terjual, adjustment, dan net dalam ${rangeLabel}.`;
  }

  if (listDescription) {
    listDescription.textContent =
      `Masuk, terjual, adjustment, dan net per ${granularityLabel}.`;
  }
}

async function loadReportStockAnalytics() {
  const chart = document.getElementById("reportStockAnalyticsMovementChart");
  const list = document.getElementById("reportStockAnalyticsMovementList");

  if (chart) {
    chart.innerHTML = `
      <div class="admin-empty-state">
        Memuat grafik stok...
      </div>
    `;
  }

  if (list) {
    list.innerHTML = `
      <div class="admin-empty-state">
        Memuat statistik stok...
      </div>
    `;
  }

  try {
    const rangeDays = Number(
      document.getElementById(
        "reportsAnalyticsRangeInput"
      )?.value || 14
    );
    const data = await fetchStockAnalytics(
      [14, 30, 90, 365].includes(rangeDays)
        ? rangeDays
        : 14
    );

    renderReportStockAnalyticsSummary(data.summary || {});
    renderReportStockMovementChart(
      data.dailyMovements || [],
      data
    );
    renderReportStockMovementList(data.dailyMovements || []);
  } catch (error) {
    if (handleAdminAuthError(error)) {
      return;
    }

    console.error("Failed to load report stock analytics:", error);

    if (chart) {
      chart.innerHTML = `
        <div class="admin-empty-state is-error">
          ${escapeHtml(error.message || "Gagal memuat grafik stok.")}
        </div>
      `;
    }

    if (list) {
      list.innerHTML = `
        <div class="admin-empty-state is-error">
          ${escapeHtml(error.message || "Gagal memuat statistik stok.")}
        </div>
      `;
    }
  }
}
async function loadPrintableReport() {
  const existingReport =
    document.getElementById(
      "printableReport"
    );

  if (existingReport) {
    return;
  }

  const host =
    document.getElementById(
      "printableReportHost"
    );

  if (!host) {
    throw new Error(
      "Tempat laporan cetak tidak ditemukan."
    );
  }

  const response = await fetch(
    "admin-partials/printable-report.html",
    {
      cache: "no-store"
    }
  );

  if (!response.ok) {
    throw new Error(
      "Gagal memuat format laporan cetak."
    );
  }

  host.innerHTML =
    await response.text();

  const printableReport =
    document.getElementById(
      "printableReport"
    );

  if (!printableReport) {
    throw new Error(
      "Format laporan cetak tidak valid."
    );
  }

  /*
   * Move the report outside the dashboard.
   * Otherwise, the hidden dashboard still
   * occupies several printed pages.
   */
  document.body.append(
    printableReport
  );
}
async function loadReportsPage() {
  const tasks = [];

  if (typeof loadInvoiceAnalytics === "function") {
    tasks.push(loadInvoiceAnalytics());
  }

  tasks.push(loadReportStockAnalytics());

  await Promise.allSettled(tasks);
}

let generatedReport = null;

const REPORT_TYPE_LABELS = {
  sales: "Laporan Penjualan",
  retail: "Laporan Penjualan Retail",
  grosir: "Laporan Penjualan Grosir",
  service: "Laporan Service",
  stock: "Laporan Pergerakan Stok",
  stock_sales: "Laporan Stok Terjual",
  stock_in: "Laporan Stok Masuk",
  current_stock: "Posisi Stok Saat Ini"
};

const REPORT_PRINT_TITLES = {
  sales: "LAPORAN PENJUALAN",
  retail: "LAPORAN PENJUALAN RETAIL",
  grosir: "LAPORAN PENJUALAN GROSIR",
  service: "LAPORAN SERVICE",
  stock: "LAPORAN PERGERAKAN STOK",
  stock_sales: "LAPORAN STOK TERJUAL",
  stock_in: "LAPORAN STOK MASUK",
  current_stock: "LAPORAN POSISI STOK SAAT INI"
};

function getReportTypeLabel(type) {
  return REPORT_TYPE_LABELS[type] || "Laporan";
}

function getReportPrintTitle(type) {
  return REPORT_PRINT_TITLES[type] || "LAPORAN";
}

function invalidateGeneratedReport() {
  generatedReport = null;
  const printButton =
  document.getElementById(
    "printReportButton"
  );
  const preview = document.getElementById("reportPreview");

  if (printButton) printButton.disabled = true;
  preview?.classList.add("is-hidden");
}

function toReportDateValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseReportDate(value) {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) {
    return null;
  }

  return new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  );
}

function formatReportDisplayDate(date) {
  return new Intl.DateTimeFormat(
    "id-ID",
    {
      day: "numeric",
      month: "long",
      year: "numeric"
    }
  ).format(date);
}

async function populateReportMonthOptions() {
  const select =
    document.getElementById(
      "reportMonthlyInput"
    );

  const type =
    document.getElementById(
      "reportTypeInput"
    )?.value || "sales";

  const note =
    document.getElementById(
      "reportGenerationNote"
    );

  if (!select) {
    return;
  }

  select.disabled = true;

  select.innerHTML = `
    <option value="">
      Memuat bulan...
    </option>
  `;

  try {
    const data = await fetchAdminJson(
      `/api/admin/reports?type=${
        encodeURIComponent(type)
      }&meta=1`,
      {
        method: "GET"
      }
    );

    const firstDate =
      data.range?.firstDate || "";

    const lastDate =
      data.range?.lastDate || "";

    if (!firstDate || !lastDate) {
      select.innerHTML = `
        <option value="">
          Belum ada data
        </option>
      `;

      return;
    }

    const firstMatch =
      /^(\d{4})-(\d{2})-\d{2}$/.exec(
        firstDate
      );

    const lastMatch =
      /^(\d{4})-(\d{2})-\d{2}$/.exec(
        lastDate
      );

    if (!firstMatch || !lastMatch) {
      throw new Error(
        "Format tanggal laporan tidak valid."
      );
    }

    const firstMonth = new Date(
      Number(firstMatch[1]),
      Number(firstMatch[2]) - 1,
      1
    );

    const lastMonth = new Date(
      Number(lastMatch[1]),
      Number(lastMatch[2]) - 1,
      1
    );

    const formatter =
      new Intl.DateTimeFormat(
        "id-ID",
        {
          month: "long",
          year: "numeric"
        }
      );

    const options = [];
    const current = new Date(lastMonth);

    while (current >= firstMonth) {
      const value =
        `${current.getFullYear()}-` +
        String(
          current.getMonth() + 1
        ).padStart(2, "0");

      options.push(`
        <option value="${value}">
          ${formatter.format(current)}
        </option>
      `);

      current.setMonth(
        current.getMonth() - 1
      );
    }

    select.innerHTML =
      options.join("");
  } catch (error) {
    select.innerHTML = `
      <option value="">
        Gagal memuat bulan
      </option>
    `;

    if (
      !handleAdminAuthError(error) &&
      note
    ) {
      note.textContent =
        error.message ||
        "Gagal memuat pilihan bulan.";
    }
  } finally {
    select.disabled =
      !select.value;
  }
}

function updateReportWeeklyRangeNote() {
  const input =
    document.getElementById(
      "reportWeeklyInput"
    );

  const note =
    document.getElementById(
      "reportWeeklyRangeNote"
    );

  const startDate =
    parseReportDate(
      input?.value || ""
    );

  if (!note || !startDate) {
    return;
  }

  const endDate =
    new Date(startDate);

  /*
   * The selected date is day 1,
   * so add 6 days for a 7-day report.
   */
  endDate.setDate(
    startDate.getDate() + 6
  );

  note.textContent =
    `${formatReportDisplayDate(startDate)} – ` +
    formatReportDisplayDate(endDate);
}

function updateReportPeriodControls() {
  const period =
    document.getElementById(
      "reportPeriodInput"
    )?.value || "monthly";

  const type =
    document.getElementById(
      "reportTypeInput"
    )?.value || "sales";

  const isCurrentStock =
    type === "current_stock";

  document
    .getElementById("reportPeriodGroup")
    ?.classList.toggle(
      "is-hidden",
      isCurrentStock
    );

  document
    .getElementById("reportDailyGroup")
    ?.classList.toggle(
      "is-hidden",
      isCurrentStock || period !== "daily"
    );

  document
    .getElementById("reportWeeklyGroup")
    ?.classList.toggle(
      "is-hidden",
      isCurrentStock || period !== "weekly"
    );

  document
    .getElementById("reportMonthlyGroup")
    ?.classList.toggle(
      "is-hidden",
      isCurrentStock || period !== "monthly"
    );

  document
    .getElementById("reportCustomFromGroup")
    ?.classList.toggle(
      "is-hidden",
      isCurrentStock || period !== "custom"
    );

  document
    .getElementById("reportCustomToGroup")
    ?.classList.toggle(
      "is-hidden",
      isCurrentStock || period !== "custom"
    );
}

async function initialiseReportPeriodControls() {
  const today = new Date();

  const dailyInput =
    document.getElementById(
      "reportDailyInput"
    );

  const weeklyInput =
    document.getElementById(
      "reportWeeklyInput"
    );

  const customFromInput =
    document.getElementById(
      "reportCustomFromInput"
    );

  const customToInput =
    document.getElementById(
      "reportCustomToInput"
    );

  await populateReportMonthOptions();

  if (dailyInput) {
    dailyInput.value =
      toReportDateValue(today);
  }

  if (weeklyInput) {
  weeklyInput.value =
    toReportDateValue(today);
}

  if (customFromInput) {
    customFromInput.value =
      toReportDateValue(today);
  }

  if (customToInput) {
    customToInput.value =
      toReportDateValue(today);
  }

  updateReportWeeklyRangeNote();
  updateReportPeriodControls();
}

function getSelectedReportDateRange() {
  const type =
    document.getElementById(
      "reportTypeInput"
    )?.value || "sales";

  if (type === "current_stock") {
    return {
      from: "",
      to: ""
    };
  }

  const period =
    document.getElementById(
      "reportPeriodInput"
    )?.value || "monthly";

  const daily =
    document.getElementById(
      "reportDailyInput"
    )?.value || "";

  const weekly =
    document.getElementById(
      "reportWeeklyInput"
    )?.value || "";

  const monthly =
    document.getElementById(
      "reportMonthlyInput"
    )?.value || "";

  const customFrom =
    document.getElementById(
      "reportCustomFromInput"
    )?.value || "";

  const customTo =
    document.getElementById(
      "reportCustomToInput"
    )?.value || "";

  if (period === "daily") {
    return {
      from: daily,
      to: daily
    };
  }

  if (period === "weekly") {
  const startDate =
    parseReportDate(weekly);

  if (!startDate) {
    return {
      from: "",
      to: ""
    };
  }

  const endDate =
    new Date(startDate);

  endDate.setDate(
    startDate.getDate() + 6
  );

  return {
    from: toReportDateValue(startDate),
    to: toReportDateValue(endDate)
  };
}

  if (period === "monthly") {
    const match =
      /^(\d{4})-(\d{2})$/.exec(
        monthly
      );

    if (!match) {
      return {
        from: "",
        to: ""
      };
    }

    const year =
      Number(match[1]);

    const monthIndex =
      Number(match[2]) - 1;

    return {
      from: toReportDateValue(
        new Date(
          year,
          monthIndex,
          1
        )
      ),

      to: toReportDateValue(
        new Date(
          year,
          monthIndex + 1,
          0
        )
      )
    };
  }

  return {
    from: customFrom,
    to: customTo
  };
}
function isSalesReportType(type) {
  return ["sales", "retail", "grosir"].includes(type);
}

function getReportColumns(type) {
  if (type === "service") {
    return [
      ["date", "Tgl. Masuk"], ["serviceNumber", "No. Service"],
      ["customerName", "Customer"], ["bike", "Unit Sepeda"],
      ["serviceType", "Jenis Service"], ["notes", "Catatan"],
      ["status", "Status"], ["serviceCost", "Biaya"], ["createdBy", "Admin"]
    ];
  }

  if (type === "current_stock") {
    return [
      ["bike", "Sepeda"],
      ["color", "Warna"],
      ["quantity", "Stok Saat Ini"],
      ["statusLabel", "Status"]
    ];
  }

  if (["stock_sales", "stock_in"].includes(type)) {
    return [
      ["date", "Tanggal"],
      ["bike", "Sepeda"],
      ["color", "Warna"],
      [
        "quantity",
        type === "stock_sales"
          ? "Jumlah Terjual"
          : "Jumlah Masuk"
      ],
      ["quantityBefore", "Stok Sebelum"],
      ["quantityAfter", "Stok Sesudah"],
      ["createdBy", "Admin"],
      ["note", "Catatan"]
    ];
  }

  if (type === "stock") {
    return [
      ["date", "Tanggal"], ["bike", "Sepeda"], ["color", "Warna"],
      ["movementLabel", "Jenis"], ["quantityChange", "Perubahan"],
      ["quantityBefore", "Stok Sebelum"], ["quantityAfter", "Stok Sesudah"],
      ["createdBy", "Admin"], ["note", "Catatan"]
    ];
  }

  return [
    ["date", "Tanggal"], ["invoiceNumber", "Invoice"], ["customerName", "Customer"],
    ["bike", "Sepeda"], ["color", "Warna"], ["quantity", "Jumlah"],
    ["unitPrice", "Harga Satuan"], ["lineTotal", "Total"],
    ["payment", "Pembayaran"], ["statusLabel", "Status"], ["createdBy", "Admin"]
  ];
}

function formatReportCell(key, value) {
  if (key === "status") return getServiceStatusLabel(value);
  if (["unitPrice", "lineTotal", "serviceCost"].includes(key)) return formatRupiah(Number(value || 0));
  return String(value ?? "-");
}
function formatPrintableReportPeriod(
  from,
  to
) {
  const fromDate =
    parseReportDate(from);

  const toDate =
    parseReportDate(to);

  if (!fromDate || !toDate) {
    return `${from} sampai ${to}`;
  }

  if (from === to) {
    return formatReportDisplayDate(fromDate);
  }

  return (
    `${formatReportDisplayDate(fromDate)} – ` +
    formatReportDisplayDate(toDate)
  );
}

function formatCurrentStockSnapshotTime(value) {
  return `${new Intl.DateTimeFormat(
    "id-ID",
    {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "Asia/Jakarta"
    }
  ).format(new Date(value || Date.now()))} WIB`;
}

function groupSalesReportRows(rows = []) {
  const groups = new Map();

  rows.forEach((row, index) => {
    const invoiceNumber =
      row.invoiceNumber || `invoice-${index}`;

    if (!groups.has(invoiceNumber)) {
      groups.set(invoiceNumber, {
        invoiceNumber,
        date: row.date || "-",
        customerName: row.customerName || "-",
        payment: row.payment || "-",
        createdBy: row.createdBy || "-",
        statusLabel: row.statusLabel || "Aktif",
        voidReason: row.voidReason || "-",
        voidedBy: row.voidedBy || "-",
        items: [],
        units: 0,
        total: 0
      });
    }

    const group = groups.get(invoiceNumber);
    const quantity = Number(row.quantity || 0);
    const lineTotal = Number(row.lineTotal || 0);

    group.items.push(row);
    group.units += quantity;
    group.total += lineTotal;
  });

  return Array.from(groups.values());
}

function getSalesReportSummary(rows = []) {
  const groups = groupSalesReportRows(rows);
  const activeGroups = groups.filter(
    (group) => group.statusLabel !== "Dibatalkan"
  );
  const voidedGroups = groups.filter(
    (group) => group.statusLabel === "Dibatalkan"
  );

  const netRevenue = activeGroups.reduce(
    (total, group) => total + group.total,
    0
  );
  const totalUnits = activeGroups.reduce(
    (total, group) => total + group.units,
    0
  );
  const voidedValue = voidedGroups.reduce(
    (total, group) => total + group.total,
    0
  );
  const averageInvoice = activeGroups.length
    ? Math.round(netRevenue / activeGroups.length)
    : 0;

  return [
    {
      label: "Penjualan Bersih",
      value: formatRupiah(netRevenue)
    },
    {
      label: "Invoice Aktif",
      value: activeGroups.length
    },
    {
      label: "Unit Terjual Aktif",
      value: totalUnits
    },
    {
      label: "Rata-rata / Invoice",
      value: formatRupiah(averageInvoice)
    },
    {
      label: "Pembatalan",
      value: `${voidedGroups.length} · ${formatRupiah(voidedValue)}`
    }
  ];
}

function getSalesReportMetrics(rows = []) {
  const groups = groupSalesReportRows(rows);
  const activeGroups = groups.filter(
    (group) => group.statusLabel !== "Dibatalkan"
  );
  const netRevenue = activeGroups.reduce(
    (total, group) => total + group.total,
    0
  );
  const totalUnits = activeGroups.reduce(
    (total, group) => total + group.units,
    0
  );

  return {
    netRevenue,
    activeInvoices: activeGroups.length,
    totalUnits,
    averageInvoice: activeGroups.length
      ? Math.round(netRevenue / activeGroups.length)
      : 0
  };
}

function getPreviousReportDateRange(from, to) {
  const fromDate = parseReportDate(from);
  const toDate = parseReportDate(to);

  if (!fromDate || !toDate || fromDate > toDate) {
    return null;
  }

  const dayMilliseconds = 24 * 60 * 60 * 1000;
  const inclusiveDays =
    Math.round((toDate - fromDate) / dayMilliseconds) + 1;
  const previousTo = new Date(fromDate);
  const previousFrom = new Date(fromDate);

  previousTo.setDate(previousTo.getDate() - 1);
  previousFrom.setDate(
    previousFrom.getDate() - inclusiveDays
  );

  return {
    from: toReportDateValue(previousFrom),
    to: toReportDateValue(previousTo)
  };
}

function formatComparisonChange(current, previous) {
  if (previous === 0) {
    return {
      label: current === 0 ? "0%" : "Baru",
      className: current === 0 ? "" : "is-positive"
    };
  }

  const change = ((current - previous) / previous) * 100;
  const label = `${change > 0 ? "+" : ""}${change.toLocaleString(
    "id-ID",
    { maximumFractionDigits: 1 }
  )}%`;

  return {
    label,
    className:
      change > 0
        ? "is-positive"
        : change < 0
          ? "is-negative"
          : ""
  };
}

function renderPrintableReportComparison(report) {
  const container = document.getElementById(
    "printReportComparison"
  );
  const periodElement = document.getElementById(
    "printReportComparisonPeriod"
  );
  const listElement = document.getElementById(
    "printReportComparisonList"
  );

  if (!container || !periodElement || !listElement) {
    return;
  }

  if (!isSalesReportType(report.type) || !report.previousPeriod) {
    container.classList.add("is-hidden");
    listElement.innerHTML = "";
    return;
  }

  const current = getSalesReportMetrics(report.rows);
  const previous = getSalesReportMetrics(
    report.previousPeriod.rows
  );
  const metrics = [
    {
      label: "Penjualan Bersih",
      current: current.netRevenue,
      previous: previous.netRevenue,
      format: formatRupiah
    },
    {
      label: "Invoice Aktif",
      current: current.activeInvoices,
      previous: previous.activeInvoices,
      format: String
    },
    {
      label: "Unit Terjual",
      current: current.totalUnits,
      previous: previous.totalUnits,
      format: String
    },
    {
      label: "Rata-rata / Invoice",
      current: current.averageInvoice,
      previous: previous.averageInvoice,
      format: formatRupiah
    }
  ];

  periodElement.textContent =
    `Pembanding: ${formatPrintableReportPeriod(
      report.previousPeriod.from,
      report.previousPeriod.to
    )}`;

  listElement.innerHTML = metrics.map((metric) => {
    const change = formatComparisonChange(
      metric.current,
      metric.previous
    );

    return `
      <article class="print-report-comparison-item">
        <span>${escapeHtml(metric.label)}</span>
        <div class="print-report-comparison-values">
          <strong>${escapeHtml(metric.format(metric.current))}</strong>
          <span class="print-report-comparison-change ${change.className}">
            ${escapeHtml(change.label)}
          </span>
        </div>
        <p class="print-report-comparison-previous">
          Sebelumnya: ${escapeHtml(metric.format(metric.previous))}
        </p>
      </article>
    `;
  }).join("");

  container.classList.remove("is-hidden");
}

function getStockReportSummary(rows = []) {
  let stockIn = 0;
  let stockOut = 0;
  let netChange = 0;

  rows.forEach((row) => {
    const change =
      Number(row.quantityChange || 0);

    if (change > 0) {
      stockIn += change;
    }

    if (change < 0) {
      stockOut += Math.abs(change);
    }

    netChange += change;
  });

  return [
    {
      label: "Total Pergerakan",
      value: rows.length
    },
    {
      label: "Stok Masuk",
      value: stockIn
    },
    {
      label: "Stok Keluar",
      value: stockOut
    },
    {
      label: "Perubahan Bersih",
      value:
        netChange > 0
          ? `+${netChange}`
          : String(netChange)
    }
  ];
}

function getCurrentStockReportSummary(rows = []) {
  const modelIds = new Set(
    rows.map((row) => row.bikeId || row.bike)
  );
  const totalStock = rows.reduce(
    (total, row) => total + Number(row.quantity || 0),
    0
  );
  const lowStock = rows.filter(
    (row) => Number(row.quantity || 0) > 0 &&
      Number(row.quantity || 0) <= 3
  ).length;
  const outOfStock = rows.filter(
    (row) => Number(row.quantity || 0) <= 0
  ).length;

  return [
    {
      label: "Total Stok",
      value: `${totalStock} unit`
    },
    {
      label: "Model",
      value: modelIds.size
    },
    {
      label: "Stok Rendah",
      value: `${lowStock} varian`
    },
    {
      label: "Stok Habis",
      value: `${outOfStock} varian`
    }
  ];
}

function getFocusedStockReportSummary(
  rows = [],
  type
) {
  const totalUnits = rows.reduce(
    (total, row) => total + Number(row.quantity || 0),
    0
  );
  const models = new Set(
    rows.map((row) => row.bikeId || row.bike)
  );
  const variants = new Set(
    rows.map(
      (row) => `${row.bikeId || row.bike}::${row.color || "-"}`
    )
  );

  return [
    {
      label: type === "stock_sales"
        ? "Unit Terjual"
        : "Unit Masuk",
      value: `${totalUnits} unit`
    },
    {
      label: type === "stock_sales"
        ? "Catatan Penjualan"
        : "Penerimaan Stok",
      value: rows.length
    },
    {
      label: "Model",
      value: models.size
    },
    {
      label: "Varian Warna",
      value: variants.size
    }
  ];
}

function getServiceReportSummary(rows) {
  const completed = rows.filter(row => row.status === "completed");
  const cancelled = rows.filter(row => row.status === "cancelled").length;
  const total = completed.reduce((sum, row) => sum + row.serviceCost, 0);
  return [
    { label: "Belum Selesai", value: String(rows.length - completed.length - cancelled) },
    { label: "Selesai", value: String(completed.length) },
    { label: "Dibatalkan", value: String(cancelled) },
    { label: "Biaya Service Selesai", value: formatRupiah(total) }
  ];
}

function getPrintableReportSummary(report) {
  if (report.type === "service") return getServiceReportSummary(report.rows);

  if (isSalesReportType(report.type)) {
    return getSalesReportSummary(report.rows);
  }

  if (report.type === "current_stock") {
    return getCurrentStockReportSummary(report.rows);
  }

  if (["stock_sales", "stock_in"].includes(report.type)) {
    return getFocusedStockReportSummary(
      report.rows,
      report.type
    );
  }

  return getStockReportSummary(report.rows);
}

function renderPrintableReportSummary(
  report
) {
  const container =
    document.getElementById(
      "printReportSummary"
    );

  if (!container) {
    return;
  }

  const summary =
    getPrintableReportSummary(report);

  container.innerHTML =
    summary
      .map(
        (item) => `
          <article
            class="print-report-summary-item"
          >
            <span
              class="print-report-summary-label"
            >
              ${escapeHtml(item.label)}
            </span>

            <strong
              class="print-report-summary-value"
            >
              ${escapeHtml(item.value)}
            </strong>
          </article>
        `
      )
      .join("");
}

function renderPrintableProductSummary(
  report
) {
  const container = document.getElementById(
    "printReportProductSummary"
  );
  const totalElement = document.getElementById(
    "printReportProductSummaryTotal"
  );
  const listElement = document.getElementById(
    "printReportProductSummaryList"
  );

  if (!container || !totalElement || !listElement) {
    return;
  }

  if (!isSalesReportType(report.type)) {
    container.classList.add("is-hidden");
    totalElement.textContent = "0 model · 0 unit";
    listElement.innerHTML = "";
    return;
  }

  const products = new Map();

  groupSalesReportRows(report.rows)
    .filter(
      (group) => group.statusLabel !== "Dibatalkan"
    )
    .forEach((group) => {
      group.items.forEach((item) => {
        const bike = item.bike || "-";

        products.set(
          bike,
          (products.get(bike) || 0) +
            Number(item.quantity || 0)
        );
      });
    });

  const productRows = Array.from(
    products,
    ([bike, units]) => ({ bike, units })
  ).sort(
    (a, b) =>
      b.units - a.units ||
      a.bike.localeCompare(b.bike, "id-ID")
  );

  const totalUnits = productRows.reduce(
    (total, product) => total + product.units,
    0
  );

  totalElement.textContent =
    `${productRows.length} model · ${totalUnits} unit`;

  listElement.innerHTML = productRows.length
    ? productRows.map((product) => `
        <div class="print-report-product-summary-item">
          <span>${escapeHtml(product.bike)}</span>
          <strong>${product.units} unit</strong>
        </div>
      `).join("")
    : `
        <p class="print-report-empty">
          Tidak ada produk terjual pada periode ini.
        </p>
      `;

  container.classList.remove("is-hidden");
}

function renderPrintableSalesInsights(report) {
  const container = document.getElementById(
    "printReportSalesInsights"
  );
  const paymentBody = document.getElementById(
    "printReportPaymentBody"
  );
  const productBody = document.getElementById(
    "printReportTopProductBody"
  );

  if (!container || !paymentBody || !productBody) {
    return;
  }

  if (!isSalesReportType(report.type)) {
    container.classList.add("is-hidden");
    paymentBody.innerHTML = "";
    productBody.innerHTML = "";
    return;
  }

  const activeGroups = groupSalesReportRows(
    report.rows
  ).filter(
    (group) => group.statusLabel !== "Dibatalkan"
  );
  const netRevenue = activeGroups.reduce(
    (total, group) => total + group.total,
    0
  );
  const payments = new Map();
  const products = new Map();

  activeGroups.forEach((group) => {
    const paymentKey = group.payment || "-";
    const payment = payments.get(paymentKey) || {
      label: paymentKey,
      invoices: 0,
      total: 0
    };

    payment.invoices += 1;
    payment.total += group.total;
    payments.set(paymentKey, payment);

    group.items.forEach((item) => {
      const productKey = `${item.bike || "-"}::${item.color || "-"}`;
      const product = products.get(productKey) || {
        bike: item.bike || "-",
        color: item.color || "-",
        units: 0,
        total: 0
      };

      product.units += Number(item.quantity || 0);
      product.total += Number(item.lineTotal || 0);
      products.set(productKey, product);
    });
  });

  const paymentRows = Array.from(payments.values())
    .sort((a, b) => b.total - a.total);
  const productRows = Array.from(products.values())
    .sort((a, b) => b.units - a.units || b.total - a.total)
    .slice(0, 5);

  paymentBody.innerHTML = paymentRows.length
    ? paymentRows.map((payment) => {
        const share = netRevenue > 0
          ? `${((payment.total / netRevenue) * 100).toLocaleString("id-ID", {
              maximumFractionDigits: 1
            })}%`
          : "0%";

        return `
          <tr>
            <td>${escapeHtml(payment.label)}</td>
            <td class="is-number">${payment.invoices}</td>
            <td class="is-number">${escapeHtml(formatRupiah(payment.total))}</td>
            <td class="is-number">${escapeHtml(share)}</td>
          </tr>
        `;
      }).join("")
    : `<tr><td colspan="4" class="print-report-empty">Tidak ada pembayaran aktif.</td></tr>`;

  productBody.innerHTML = productRows.length
    ? productRows.map((product) => `
        <tr>
          <td>${escapeHtml(product.bike)}</td>
          <td>${escapeHtml(product.color)}</td>
          <td class="is-number">${product.units}</td>
          <td class="is-number">${escapeHtml(formatRupiah(product.total))}</td>
        </tr>
      `).join("")
    : `<tr><td colspan="4" class="print-report-empty">Tidak ada produk aktif.</td></tr>`;

  container.classList.remove("is-hidden");
}

function formatSalesReportDate(value) {
  const date = parseReportDate(value);

  if (!date) {
    return value || "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}

function renderPrintableSalesTable(report, head, body, foot) {
  const groups = groupSalesReportRows(report.rows);
  const activeGroups = groups.filter(
    (group) => group.statusLabel !== "Dibatalkan"
  );
  const voidedGroups = groups.filter(
    (group) => group.statusLabel === "Dibatalkan"
  );
  const detailTitle = document.getElementById(
    "printReportDetailTitle"
  );
  const detailSection = document.getElementById(
    "printReportDetailSection"
  );
  const cancelledSection = document.getElementById(
    "printReportCancelledSection"
  );
  const cancelledBody = document.getElementById(
    "printReportCancelledBody"
  );

  detailTitle?.classList.remove("is-hidden");
  detailSection?.classList.add("is-sales-detail");

  head.innerHTML = `
    <tr>
      <th>Sepeda</th>
      <th>Warna</th>
      <th class="is-number">Jumlah</th>
      <th class="is-number">Harga Satuan</th>
      <th class="is-number">Total Item</th>
    </tr>
  `;

  body.innerHTML = activeGroups.length
    ? activeGroups.map((group) => `
        <tr class="print-report-invoice-row">
          <td colspan="5">
            <div class="print-report-invoice-heading">
              <strong>${escapeHtml(group.invoiceNumber)}</strong>
              <strong>${escapeHtml(formatRupiah(group.total))}</strong>
            </div>
            <div class="print-report-invoice-meta-line">
              <span>${escapeHtml(group.customerName)}</span>
              <span>${escapeHtml(formatSalesReportDate(group.date))}</span>
              <span>${escapeHtml(group.payment)}</span>
              <span>Admin: ${escapeHtml(group.createdBy)}</span>
            </div>
          </td>
        </tr>
        ${group.items.map((item) => `
          <tr class="print-report-item-row">
            <td>${escapeHtml(item.bike || "-")}</td>
            <td>${escapeHtml(item.color || "-")}</td>
            <td class="is-number">${Number(item.quantity || 0)}</td>
            <td class="is-number">${escapeHtml(formatRupiah(item.unitPrice))}</td>
            <td class="is-number">${escapeHtml(formatRupiah(item.lineTotal))}</td>
          </tr>
        `).join("")}
      `).join("")
    : `
        <tr>
          <td colspan="5" class="print-report-empty">
            Tidak ada transaksi aktif pada periode ini.
          </td>
        </tr>
      `;

  const netRevenue = activeGroups.reduce(
    (total, group) => total + group.total,
    0
  );
  const activeUnits = activeGroups.reduce(
    (total, group) => total + group.units,
    0
  );

  foot.innerHTML = `
    <tr>
      <td colspan="2">TOTAL PENJUALAN BERSIH</td>
      <td class="is-number">${activeUnits} unit</td>
      <td colspan="2" class="is-number">${escapeHtml(formatRupiah(netRevenue))}</td>
    </tr>
  `;

  if (!cancelledSection || !cancelledBody) {
    return;
  }

  if (!voidedGroups.length) {
    cancelledSection.classList.add("is-hidden");
    cancelledBody.innerHTML = "";
    return;
  }

  cancelledBody.innerHTML = voidedGroups.map((group) => `
    <article class="print-report-cancelled-item">
      <div>
        <strong>${escapeHtml(group.invoiceNumber)}</strong>
        <span>${escapeHtml(group.customerName)} · ${escapeHtml(formatSalesReportDate(group.date))}</span>
      </div>
      <div>
        <strong>${group.units} unit · ${escapeHtml(formatRupiah(group.total))}</strong>
        <span>Alasan: ${escapeHtml(group.voidReason)}</span>
        <span>Dibatalkan oleh: ${escapeHtml(group.voidedBy)}</span>
      </div>
    </article>
  `).join("");
  cancelledSection.classList.remove("is-hidden");
}

function renderPrintableReportTable(
  report
) {
  const head =
    document.getElementById(
      "printReportTableHead"
    );

  const body =
    document.getElementById(
      "printReportTableBody"
    );

  const foot =
    document.getElementById(
      "printReportTableFoot"
    );

  if (!head || !body || !foot) {
    return;
  }

  if (isSalesReportType(report.type)) {
    renderPrintableSalesTable(report, head, body, foot);
    return;
  }

  document.getElementById(
    "printReportDetailTitle"
  )?.classList.add("is-hidden");
  document.getElementById(
    "printReportDetailSection"
  )?.classList.remove("is-sales-detail");
  document.getElementById(
    "printReportCancelledSection"
  )?.classList.add("is-hidden");

  const columns =
    getReportColumns(report.type);

  head.innerHTML = `
    <tr>
      ${columns
        .map(
          ([key, label]) =>
            `<th class="is-${escapeHtml(key)}">${escapeHtml(label)}</th>`
        )
        .join("")}
    </tr>
  `;

  body.innerHTML =
    report.rows.length
      ? report.rows
          .map(
            (row) => `
              <tr>
                ${columns
                  .map(([key]) => {
                    const numeric =
                      [
                        "quantity",
                        "unitPrice",
                        "lineTotal",
                        "serviceCost",
                        "quantityChange",
                        "quantityBefore",
                        "quantityAfter"
                      ].includes(key);

                    return `
                      <td
                        class="${
                          numeric
                            ? "is-number"
                            : ""
                        } is-${escapeHtml(key)}"
                      >
                        ${escapeHtml(
                          formatReportCell(
                            key,
                            row[key]
                          )
                        )}
                      </td>
                    `;
                  })
                  .join("")}
              </tr>
            `
          )
          .join("")
      : `
          <tr>
            <td
              colspan="${columns.length}"
              class="print-report-empty"
            >
              Tidak ada data pada periode ini.
            </td>
          </tr>
        `;

  foot.innerHTML = `
    <tr>
      <td colspan="${columns.length}">
        ${report.type === "current_stock"
          ? `Total ${report.rows.reduce(
              (total, row) => total + Number(row.quantity || 0),
              0
            )} unit dalam ${report.rows.length} varian warna`
          : ["stock_sales", "stock_in"].includes(report.type)
            ? `Total ${report.rows.reduce(
                (total, row) => total + Number(row.quantity || 0),
                0
              )} unit dalam ${report.rows.length} catatan`
            : report.type === "service"
              ? `Total ${report.rows.length} service berdasarkan tanggal masuk (WIB)`
              : `Total ${report.rows.length} pergerakan stok`}
      </td>
    </tr>
  `;
}

async function preparePrintableReport(
  report
) {
  await loadPrintableReport();

  const printableReport = document.getElementById("printableReport");

  printableReport?.classList.remove(
    "is-current-stock-report",
    "is-focused-stock-report",
    "is-stock-movement-report"
  );

  printableReport?.classList.toggle(
    "is-current-stock-report",
    report.type === "current_stock"
  );
  printableReport?.classList.toggle(
    "is-focused-stock-report",
    ["stock_sales", "stock_in"].includes(report.type)
  );
  printableReport?.classList.toggle(
    "is-stock-movement-report",
    report.type === "stock"
  );

  const title = getReportPrintTitle(
    report.type
  );

  const period =
    report.type === "current_stock"
      ? `Posisi stok per ${formatCurrentStockSnapshotTime(
          report.generatedAt
        )}`
      : formatPrintableReportPeriod(
          report.from,
          report.to
        );

  const createdAt =
    report.type === "current_stock"
      ? formatCurrentStockSnapshotTime(
          report.generatedAt
        )
      : new Intl.DateTimeFormat(
          "id-ID",
          {
            dateStyle: "long",
            timeStyle: "short"
          }
        ).format(new Date());

  document.getElementById(
    "printReportTitle"
  ).textContent = title;

  document.getElementById(
    "printReportPeriod"
  ).textContent = report.type === "current_stock"
    ? period
    : `Periode: ${period}`;

  document.getElementById(
    "printReportCreatedAt"
  ).textContent = createdAt;

  document.getElementById(
    "printReportCreatedBy"
  ).textContent =
    getStoredAdminUser()?.username ||
    "Sistem Admin";

  document.getElementById(
    "printReportFooterPeriod"
  ).textContent = period;

  renderPrintableReportSummary(report);
  renderPrintableReportComparison(report);
  renderPrintableProductSummary(report);
  renderPrintableSalesInsights(report);
  renderPrintableReportTable(report);
}
function renderGeneratedReport(report) {
  const preview = document.getElementById("reportPreview");
  const head = document.getElementById("reportPreviewHead");
  const body = document.getElementById("reportPreviewBody");
const printButton =
  document.getElementById(
    "printReportButton"
  );
  const columns = getReportColumns(report.type);

  if (!preview || !head || !body) return;

  document.getElementById("reportPreviewType").textContent =
    getReportTypeLabel(report.type);
  document.getElementById("reportPreviewTitle").textContent = report.title;
  document.getElementById("reportPreviewPeriod").textContent =
    report.type === "current_stock"
      ? `Posisi stok per ${formatCurrentStockSnapshotTime(
          report.generatedAt
        )}`
      : `${report.from} sampai ${report.to}`;
  const previewSummary = document.getElementById(
    "reportPreviewSummary"
  );

  if (previewSummary) {
    if (isSalesReportType(report.type)) {
      const invoiceGroups = groupSalesReportRows(
        report.rows
      );
      const units = invoiceGroups.reduce(
        (total, group) => total + group.units,
        0
      );

      previewSummary.textContent =
        `${invoiceGroups.length} invoice · ${units} unit`;
    } else if (report.type === "service") {
      previewSummary.textContent = `${report.rows.length} service masuk · ` + getServiceReportSummary(report.rows)
        .map(item => `${item.label}: ${item.value}`).join(" · ");
    } else if (report.type === "current_stock") {
      const summary = getCurrentStockReportSummary(
        report.rows
      );

      previewSummary.textContent =
        `${summary[0].value} · ${report.rows.length} varian`;
    } else if (["stock_sales", "stock_in"].includes(report.type)) {
      const summary = getFocusedStockReportSummary(
        report.rows,
        report.type
      );

      previewSummary.textContent =
        `${summary[0].value} · ${report.rows.length} catatan`;
    } else {
      previewSummary.textContent =
        `${report.rows.length} pergerakan`;
    }
  }

  head.innerHTML = `<tr>${columns.map(([, label]) => `<th>${escapeHtml(label)}</th>`).join("")}</tr>`;
  body.innerHTML = report.rows.length
    ? report.rows.slice(0, 100).map((row) => `<tr>${columns.map(([key]) =>
        `<td>${escapeHtml(formatReportCell(key, row[key]))}</td>`).join("")}</tr>`).join("")
    : `<tr><td colspan="${columns.length}" class="admin-report-empty">Tidak ada data pada periode ini.</td></tr>`;

  preview.classList.remove("is-hidden");
  if (printButton) printButton.disabled = !report.rows.length;
}

async function previewGeneratedReport() {
  const type = document.getElementById("reportTypeInput")?.value || "sales";
  const { from, to } =  getSelectedReportDateRange();
  const note = document.getElementById("reportGenerationNote");
  const button = document.getElementById("previewReportBtn");

  if (
    type !== "current_stock" &&
    (!from || !to || from > to)
  ) {
    if (note) note.textContent = "Rentang tanggal laporan tidak valid.";
    return;
  }

  if (button) { button.disabled = true; button.textContent = "Memuat..."; }

  try {
    generatedReport = await fetchAdminJson(
      type === "current_stock"
        ? "/api/admin/reports?type=current_stock"
        : `/api/admin/reports?type=${encodeURIComponent(type)}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
      { method: "GET" }
    );

    if (isSalesReportType(type)) {
      const previousRange =
        getPreviousReportDateRange(from, to);

      if (previousRange) {
        try {
          const previousReport = await fetchAdminJson(
            `/api/admin/reports?type=${encodeURIComponent(type)}&from=${encodeURIComponent(previousRange.from)}&to=${encodeURIComponent(previousRange.to)}`,
            { method: "GET" }
          );

          generatedReport.previousPeriod = {
            ...previousRange,
            rows: previousReport.rows || []
          };
        } catch (comparisonError) {
          if (handleAdminAuthError(comparisonError)) {
            throw comparisonError;
          }

          console.warn(
            "Failed to load previous report period:",
            comparisonError
          );
          generatedReport.previousPeriod = null;
        }
      }
    }

    renderGeneratedReport(generatedReport);
    if (note) note.textContent = generatedReport.rows.length
      ? `Preview menampilkan maksimal 100 dari ${generatedReport.rows.length} data.`
      : "Tidak ada data pada periode yang dipilih.";
  } catch (error) {
    if (!handleAdminAuthError(error) && note) note.textContent = error.message || "Gagal membuat laporan.";
  } finally {
    if (button) { button.disabled = false; button.textContent = "Preview Laporan"; }
  }
}
async function printGeneratedReport() {
  const note =
    document.getElementById(
      "reportGenerationNote"
    );

  const button =
    document.getElementById(
      "printReportButton"
    );

  if (!generatedReport?.rows?.length) {
    if (note) {
      note.textContent =
        "Preview laporan terlebih dahulu.";
    }

    return;
  }

  /*
   * Open the tab directly from the click.
   * Mobile browsers may block it if it is
   * opened after the asynchronous setup.
   */
  const printWindow =
    window.open("", "_blank");

  if (!printWindow) {
    window.alert(
      "Browser memblokir halaman cetak. Izinkan pop-up lalu coba lagi."
    );

    return;
  }

  printWindow.document.open();
  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="id">
      <head>
        <meta charset="UTF-8">
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1"
        >
        <title>Menyiapkan Laporan</title>
      </head>
      <body>
        <p>Menyiapkan laporan...</p>
      </body>
    </html>
  `);
  printWindow.document.close();

  if (button) {
    button.disabled = true;
    button.textContent =
      "Menyiapkan laporan...";
  }

  try {
    await preparePrintableReport(
      generatedReport
    );

    const report =
      document.getElementById(
        "printableReport"
      );

    if (!report) {
      throw new Error(
        "Format laporan cetak tidak ditemukan."
      );
    }

    const baseUrl =
      `${window.location.origin}/`;

    const reportTitle = getReportTypeLabel(
      generatedReport.type
    );

    const isCurrentStockReport =
      generatedReport.type === "current_stock";

    const reportPageSize =
      isCurrentStockReport
        ? "A4 portrait"
        : "A4 landscape";

    const reportWidth =
      isCurrentStockReport
        ? "188mm"
        : "273mm";

    printWindow.document.open();
    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="id">
        <head>
          <meta charset="UTF-8">
          <meta
            name="viewport"
            content="width=device-width, initial-scale=1"
          >
          <base href="${baseUrl}">
          <title>${reportTitle}</title>

          <link
            rel="stylesheet"
            href="css/global.css"
          >
          <link
            rel="stylesheet"
            href="css/admin-print-report.css"
          >

          <style>
            @page {
              size: ${reportPageSize};
              margin: ${isCurrentStockReport ? "11mm" : "12mm"};
            }

            html,
            body {
              width: 100%;
              margin: 0;
              padding: 0;
              background: #ffffff;
            }

            body {
              -webkit-print-color-adjust: economy;
              print-color-adjust: economy;
            }

            .print-report {
              box-sizing: border-box;
              display: block !important;
              width: ${reportWidth};
              max-width: ${reportWidth};
              margin: 0 auto;
              padding: 0;
            }

            .standalone-print-actions {
              position: sticky;
              top: 0;
              z-index: 20;
              display: flex;
              justify-content: center;
              gap: 10px;
              margin-bottom: 16px;
              padding: 12px;
              border-bottom: 1px solid #d7e0de;
              background: rgba(255, 255, 255, 0.96);
              box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
            }

            .standalone-print-actions button {
              min-width: 120px;
              padding: 10px 16px;
              border: 1px solid #159b79;
              border-radius: 999px;
              font: inherit;
              font-weight: 800;
              cursor: pointer;
            }

            .standalone-print-actions
              .standalone-print-again {
              color: #ffffff;
              background: #159b79;
            }

            .standalone-print-actions
              .standalone-print-close {
              color: #182322;
              border-color: #aebfbc;
              background: #ffffff;
            }

            @media screen {
              body {
                padding: 0 0 16px;
              }
            }

            @media print {
              .standalone-print-actions {
                display: none !important;
              }

              html,
              body {
                width: auto !important;
                min-width: 0 !important;
                min-height: 0 !important;
              }

              .print-report {
                display: block !important;
                width: ${reportWidth} !important;
                max-width: ${reportWidth} !important;
                margin: 0 auto !important;
                padding: 0 !important;
              }

              .print-report-header,
              .print-report-meta,
              .print-report-summary,
              .print-report-footer {
                break-inside: avoid;
              }

              .print-report-table {
                width: 100% !important;
                break-inside: auto;
              }

              .print-report-table thead {
                display: table-header-group;
              }

              .print-report-table tfoot {
                display: table-row-group;
              }

              .print-report-table tr {
                break-inside: avoid;
                break-after: auto;
              }

              .print-report-table th,
              .print-report-table td {
                -webkit-print-color-adjust: economy;
                print-color-adjust: economy;
              }
            }
          </style>
        </head>

        <body class="standalone-report-print">
          <div
            class="standalone-print-actions"
            role="toolbar"
            aria-label="Kontrol cetak laporan"
          >
            <button
              id="standaloneReportPrintAgain"
              class="standalone-print-again"
              type="button"
            >
              Cetak Lagi
            </button>

            <button
              id="standaloneReportClose"
              class="standalone-print-close"
              type="button"
            >
              Tutup Tab
            </button>
          </div>

          ${report.outerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();

    printWindow.document
      .getElementById(
        "standaloneReportPrintAgain"
      )
      ?.addEventListener(
        "click",
        () => {
          printWindow.focus();
          printWindow.print();
        }
      );

    printWindow.document
      .getElementById(
        "standaloneReportClose"
      )
      ?.addEventListener(
        "click",
        () => {
          printWindow.close();
        }
      );

    printWindow.addEventListener(
      "load",
      () => {
        /*
         * Allow the linked stylesheet to
         * finish rendering before print.
         */
        window.setTimeout(
          () => {
            printWindow.focus();
            printWindow.print();
          },
          500
        );
      },
      {
        once: true
      }
    );
  } catch (error) {
    console.error(
      "Failed to print report:",
      error
    );

    if (note) {
      note.textContent =
        error.message ||
        "Gagal menyiapkan laporan cetak.";
    }

    if (!printWindow.closed) {
      printWindow.close();
    }
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent =
        "Cetak / Simpan PDF";
    }
  }
}
function setupReportsPage() {
  const refreshInvoiceAnalyticsButton = document.getElementById("refreshInvoiceAnalyticsBtn");
  const refreshStockAnalyticsButton = document.getElementById("reportRefreshStockAnalyticsBtn");
  const analyticsRangeInput = document.getElementById(
    "reportsAnalyticsRangeInput"
  );
  const periodInput = document.getElementById("reportPeriodInput");
  const previewButton = document.getElementById("previewReportBtn");
const printButton =
  document.getElementById(
    "printReportButton"
  );
  const typeInput = document.getElementById("reportTypeInput");
const dailyInput =
  document.getElementById(
    "reportDailyInput"
  );

const weeklyInput =
  document.getElementById(
    "reportWeeklyInput"
  );

const monthlyInput =
  document.getElementById(
    "reportMonthlyInput"
  );

const customFromInput =
  document.getElementById(
    "reportCustomFromInput"
  );

const customToInput =
  document.getElementById(
    "reportCustomToInput"
  );

  if (
    refreshInvoiceAnalyticsButton &&
    !refreshInvoiceAnalyticsButton.dataset.reportsInvoiceAnalyticsBound
  ) {
    refreshInvoiceAnalyticsButton.dataset.reportsInvoiceAnalyticsBound = "true";
    refreshInvoiceAnalyticsButton.addEventListener("click", loadInvoiceAnalytics);
  }

  if (
    refreshStockAnalyticsButton &&
    !refreshStockAnalyticsButton.dataset.reportsStockAnalyticsBound
  ) {
    refreshStockAnalyticsButton.dataset.reportsStockAnalyticsBound = "true";
    refreshStockAnalyticsButton.addEventListener("click", loadReportStockAnalytics);
  }

  if (
    analyticsRangeInput &&
    !analyticsRangeInput.dataset.analyticsRangeBound
  ) {
    analyticsRangeInput.dataset.analyticsRangeBound =
      "true";

    analyticsRangeInput.addEventListener(
      "change",
      async () => {
        analyticsRangeInput.disabled = true;

        try {
          await Promise.allSettled([
            loadInvoiceAnalytics(),
            loadReportStockAnalytics()
          ]);
        } finally {
          analyticsRangeInput.disabled = false;
        }
      }
    );
  }

if (
  periodInput &&
  !periodInput.dataset.reportPeriodBound
) {
  periodInput.dataset.reportPeriodBound =
    "true";

  periodInput.addEventListener(
    "change",
    () => {
      updateReportPeriodControls();
      invalidateGeneratedReport();
    }
  );

  initialiseReportPeriodControls();
}
if (
  typeInput &&
  !typeInput.dataset.reportTypeBound
) {
  typeInput.dataset.reportTypeBound =
    "true";

  typeInput.addEventListener(
    "change",
    async () => {
      invalidateGeneratedReport();

      updateReportPeriodControls();

      const note = document.getElementById(
        "reportGenerationNote"
      );

      if (typeInput.value === "current_stock") {
        if (note) {
          note.textContent =
            "Laporan akan mengambil stok terbaru saat Preview Laporan diklik.";
        }

        return;
      }

      await populateReportMonthOptions();

      if (note) {
        note.textContent =
          "Pilih periode dan jenis laporan, lalu klik Preview Laporan.";
      }
    }
  );
}
[
  dailyInput,
  weeklyInput,
  monthlyInput,
  customFromInput,
  customToInput
].forEach((input) => {
  if (
    !input ||
    input.dataset.reportFilterBound
  ) {
    return;
  }

  input.dataset.reportFilterBound =
    "true";

  input.addEventListener(
    "change",
    () => {
      if (input === weeklyInput) {
        updateReportWeeklyRangeNote();
      }

      invalidateGeneratedReport();
    }
  );
});

  if (previewButton && !previewButton.dataset.reportPreviewBound) {
    previewButton.dataset.reportPreviewBound = "true";
    previewButton.addEventListener("click", previewGeneratedReport);
  }

  if (printButton && !printButton.dataset.reportPrintBound) {
    printButton.dataset.reportPrintBound = "true";
    printButton.addEventListener("click", printGeneratedReport);
  }
}
