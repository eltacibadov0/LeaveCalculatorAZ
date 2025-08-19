import React, { useMemo, useState } from "react";
import { utils, writeFile } from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";

export default function LeaveCalculatorAZ() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [annualEntitlement, setAnnualEntitlement] = useState("21");
  const [customEntitlement, setCustomEntitlement] = useState("");
  const [usedDaysThisYear, setUsedDaysThisYear] = useState("0");
  const [roundMode, setRoundMode] = useState("none");

  const parseDate = (s) => (s ? new Date(s + "T00:00:00") : null);
  const addYears = (d, n) => {
    const nd = new Date(d);
    nd.setFullYear(nd.getFullYear() + n);
    return nd;
  };
  const diffDays = (a, b) => {
    const MS = 24 * 60 * 60 * 1000;
    const da = new Date(a.getFullYear(), a.getMonth(), a.getDate());
    const db = new Date(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.floor((db - da) / MS) + 1;
  };

  const effectiveAnnual = useMemo(() => {
    return annualEntitlement === "custom"
      ? Number(customEntitlement || 0)
      : Number(annualEntitlement);
  }, [annualEntitlement, customEntitlement]);

  const result = useMemo(() => {
    const s = parseDate(startDate);
    const e = parseDate(endDate);
    const used = Number(usedDaysThisYear || 0);

    if (!s || !e || !effectiveAnnual || isNaN(effectiveAnnual) || e < s) {
      return null;
    }

    let yearStart = new Date(e.getFullYear(), s.getMonth(), s.getDate());
    if (e < yearStart) {
      yearStart = addYears(yearStart, -1);
    }
    const yearEnd = addYears(yearStart, 1);

    const yearEndMinus1 = new Date(yearEnd);
    yearEndMinus1.setDate(yearEndMinus1.getDate() - 1);

    const workedDaysThisYear = diffDays(yearStart, e);
    const totalDaysInYear = diffDays(yearStart, yearEndMinus1);

    let accrued = (effectiveAnnual * workedDaysThisYear) / totalDaysInYear;

    let remaining = accrued - used;

    if (roundMode === "up") remaining = Math.ceil(remaining);
    if (roundMode === "down") remaining = Math.floor(remaining);

    return {
      yearStart,
      yearEnd: yearEndMinus1,
      workedDaysThisYear,
      totalDaysInYear,
      accrued,
      used,
      remaining,
    };
  }, [startDate, endDate, effectiveAnnual, usedDaysThisYear, roundMode]);

  const presets = [21, 30, 35, 46];

  const exportExcel = () => {
    if (!result) return;
    const wsData = [
      ["Cari iş ilinin başlanğıcı", fmtDate(result.yearStart)],
      ["Cari iş ilinin sonu", fmtDate(result.yearEnd)],
      ["Bu iş ilində işlənmiş günlər", result.workedDaysThisYear],
      ["Bu iş ilinin uzunluğu", result.totalDaysInYear],
      ["Bu il üçün yığılan məzuniyyət", fmtNum(result.accrued)],
      ["İstifadə edilən (cari il)", fmtNum(result.used)],
      ["Qalıq məzuniyyət", fmtNum(result.remaining)],
    ];
    const ws = utils.aoa_to_sheet(wsData);
    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws, "QalıqMəzuniyyət");
    writeFile(wb, "qalig_mezuniyyet.xlsx");
  };

  const exportPDF = () => {
    if (!result) return;
    const doc = new jsPDF();
    doc.text("Qalıq Əmək Məzuniyyəti Hesabatı", 14, 16);
    doc.autoTable({
      startY: 22,
      head: [["Göstərici", "Dəyər"]],
      body: [
        ["Cari iş ilinin başlanğıcı", fmtDate(result.yearStart)],
        ["Cari iş ilinin sonu", fmtDate(result.yearEnd)],
        ["Bu iş ilində işlənmiş günlər", result.workedDaysThisYear],
        ["Bu iş ilinin uzunluğu", result.totalDaysInYear],
        ["Bu il üçün yığılan məzuniyyət", fmtNum(result.accrued)],
        ["İstifadə edilən (cari il)", fmtNum(result.used)],
        ["Qalıq məzuniyyət", fmtNum(result.remaining)],
      ],
    });
    doc.save("qalig_mezuniyyet.pdf");
  };

  return (
    <div className="min-h-screen w-full bg-gray-50 text-gray-900 p-6 md:p-10">
      <div className="max-w-4xl mx-auto">
        <header className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Qalıq Əmək Məzuniyyəti Kalkulyatoru</h1>
        </header>

        <div className="grid md:grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-2xl shadow p-4 md:p-6">
            <h2 className="font-semibold mb-4">Giriş Məlumatları</h2>

            <label className="block text-sm font-medium mb-1">İşə başlama tarixi</label>
            <input
              type="date"
              className="w-full border rounded-xl p-2 mb-4"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />

            <label className="block text-sm font-medium mb-1">Xitam tarixi</label>
            <input
              type="date"
              className="w-full border rounded-xl p-2 mb-4"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />

            <label className="block text-sm font-medium mb-1">İllik məzuniyyət (gün)</label>
            <div className="flex gap-2 mb-3 flex-wrap">
              {presets.map((p) => (
                <button
                  key={p}
                  onClick={() => setAnnualEntitlement(String(p))}
                  className={`px-3 py-2 rounded-xl border ${annualEntitlement === String(p) ? "bg-gray-900 text-white" : "bg-white"}`}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => setAnnualEntitlement("custom")}
                className={`px-3 py-2 rounded-xl border ${annualEntitlement === "custom" ? "bg-gray-900 text-white" : "bg-white"}`}
              >
                Digər
              </button>
            </div>

            {annualEntitlement === "custom" && (
              <input
                type="number"
                min={0}
                className="w-full border rounded-xl p-2 mb-4"
                placeholder="Digər illik məzuniyyət günlərini daxil edin"
                value={customEntitlement}
                onChange={(e) => setCustomEntitlement(e.target.value)}
              />
            )}

            <label className="block text-sm font-medium mb-1">Cari iş ili üzrə istifadə edilən məzuniyyət (gün)</label>
            <input
              type="number"
              min={0}
              className="w-full border rounded-xl p-2 mb-4"
              value={usedDaysThisYear}
              onChange={(e) => setUsedDaysThisYear(e.target.value)}
            />

            <label className="block text-sm font-medium mb-1">Yuvarlaqlaşdırma</label>
            <select
              className="w-full border rounded-xl p-2 mb-2"
              value={roundMode}
              onChange={(e) => setRoundMode(e.target.value)}
            >
              <option value="none">Yox</option>
              <option value="up">Yuxarı</option>
              <option value="down">Aşağı</option>
            </select>
          </div>

          <div className="bg-white rounded-2xl shadow p-4 md:p-6">
            <h2 className="font-semibold mb-4">Nəticə</h2>
            {!result ? (
              <div className="text-gray-500 text-sm">Dəyərləri daxil etdikdən sonra nəticə burada göstəriləcək.</div>
            ) : (
              <div className="space-y-3 text-sm">
                <Row label="Cari iş ilinin başlanğıcı" value={fmtDate(result.yearStart)} />
                <Row label="Cari iş ilinin sonu" value={fmtDate(result.yearEnd)} />
                <Row label="Bu iş ilində işlənmiş günlər" value={`${result.workedDaysThisYear} gün`} />
                <Row label="Bu iş ilinin uzunluğu" value={`${result.totalDaysInYear} gün`} />
                <Row label="Bu il üçün yığılan məzuniyyət" value={`${fmtNum(result.accrued)} gün`} />
                <Row label="İstifadə edilən (cari il)" value={`${fmtNum(result.used)} gün`} />
                <Row label="Qalıq məzuniyyət" value={<strong className={result.remaining < 0 ? "text-red-600" : "text-emerald-700"}>{fmtNum(result.remaining)} gün</strong>} />
                <div className="flex gap-2 mt-4">
                  <button onClick={exportExcel} className="px-3 py-2 rounded-xl bg-green-600 text-white">Excel çıxarış</button>
                  <button onClick={exportPDF} className="px-3 py-2 rounded-xl bg-red-600 text-white">PDF çıxarış</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-gray-600">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function fmtDate(d) {
  if (!d) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

function fmtNum(n) {
  if (n === null || n === undefined || isNaN(n)) return "—";
  return new Intl.NumberFormat("az-AZ", { maximumFractionDigits: 2 }).format(n);
}
