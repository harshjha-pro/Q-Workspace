"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Upload, CheckCircle2, XCircle, FileSpreadsheet } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Banner, Btn, Card, Screen, SectionTitle, downloadFile, toast } from "@/components/ui";
import { parseCsv } from "@/lib/csv";

type Row = { line: number; centreName: string; ownerName: string; mobile: string; city: string; upi: string; errors: string[] };

const HEADER = ["centre_name", "owner_name", "mobile", "city", "upi_id"];

/** Screen 123 – Bulk Partner Import (CSV template, upload, row preview, error validation) */
export default function Import() {
  const { db, act, L } = useAdmin();
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [file, setFile] = useState("");
  const template = () => downloadFile("partner-import-template.csv", `${HEADER.join(",")}\nShree Ganesh eMitra,Mahesh Gupta,9876501234,Jaipur,mahesh@okhdfcbank\n`);
  const load = async (f: File) => {
    setFile(f.name);
    const data = parseCsv(await f.text());
    const head = data[0]?.map((h) => h.trim().toLowerCase()) ?? [];
    const idx = (k: string) => head.indexOf(k);
    if (HEADER.some((h) => idx(h) < 0)) { setRows([]); toast(L("Header must be: ", "हेडर होना चाहिए: ") + HEADER.join(","), "error"); return; }
    const seen = new Set<string>();
    const existing = new Set(db.users.map((u) => u.mobile));
    setRows(data.slice(1).map((c, i) => {
      const r = { line: i + 2, centreName: c[idx("centre_name")]?.trim() ?? "", ownerName: c[idx("owner_name")]?.trim() ?? "", mobile: (c[idx("mobile")] ?? "").replace(/\D/g, "").slice(-10), city: c[idx("city")]?.trim() ?? "", upi: c[idx("upi_id")]?.trim() ?? "", errors: [] as string[] };
      if (r.centreName.length < 3) r.errors.push("Centre name missing");
      if (r.ownerName.length < 2) r.errors.push("Owner name missing");
      if (!/^[6-9]\d{9}$/.test(r.mobile)) r.errors.push("Invalid mobile");
      else if (existing.has(r.mobile)) r.errors.push("Mobile already registered");
      else if (seen.has(r.mobile)) r.errors.push("Duplicate mobile in file");
      if (r.upi && !/^[\w.-]+@[\w]+$/.test(r.upi)) r.errors.push("Invalid UPI ID");
      if (!r.city) r.errors.push("City missing");
      seen.add(r.mobile);
      return r;
    }));
  };
  const valid = rows?.filter((r) => !r.errors.length) ?? [];
  const bad = rows?.filter((r) => r.errors.length) ?? [];
  return (
    <Staff p="partners" what="partner import">
      <Screen title={L("Bulk Partner Import", "बल्क पार्टनर इम्पोर्ट")} back="/admin/partners/">
        <Card>
          <SectionTitle>{L("1. Download template", "1. टेम्पलेट डाउनलोड करें")}</SectionTitle>
          <p className="mb-3 text-xs text-muted">{L("Columns", "कॉलम")}: {HEADER.join(", ")}</p>
          <Btn variant="outline" block icon={Download} onClick={template}>{L("CSV template", "CSV टेम्पलेट")}</Btn>
        </Card>
        <Card>
          <SectionTitle>{L("2. Upload CSV", "2. CSV अपलोड करें")}</SectionTitle>
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-blue/30 p-6 text-center text-sm text-blue">
            <FileSpreadsheet className="size-8" />{file || L("Choose CSV file", "CSV फ़ाइल चुनें")}
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => e.target.files?.[0] && load(e.target.files[0])} data-testid="csv-input" />
          </label>
        </Card>
        {rows ? (
          <>
            <div className="grid grid-cols-2 gap-2 text-center">
              <Card className="p-3"><CheckCircle2 className="mx-auto size-5 text-green" /><div className="text-xl font-bold" data-testid="csv-valid">{valid.length}</div><div className="text-xs text-muted">{L("ready", "तैयार")}</div></Card>
              <Card className="p-3"><XCircle className="mx-auto size-5 text-danger" /><div className="text-xl font-bold" data-testid="csv-errors">{bad.length}</div><div className="text-xs text-muted">{L("with errors", "त्रुटि वाले")}</div></Card>
            </div>
            <div className="card overflow-x-auto p-0">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-muted"><tr><th className="p-2">#</th><th className="p-2">{L("Centre", "केंद्र")}</th><th className="p-2">{L("Mobile", "मोबाइल")}</th><th className="p-2">{L("Status", "स्थिति")}</th></tr></thead>
                <tbody>{rows.map((r) => <tr key={r.line} className={`border-t border-line ${r.errors.length ? "bg-red-50" : ""}`}><td className="p-2">{r.line}</td><td className="p-2">{r.centreName}<div className="text-muted">{r.ownerName} · {r.city}</div></td><td className="p-2">{r.mobile}</td><td className="p-2">{r.errors.length ? <span className="text-danger">{r.errors.join("; ")}</span> : <span className="text-success">OK</span>}</td></tr>)}</tbody>
              </table>
            </div>
            {bad.length ? <Banner tone="orange">{L("Rows with errors will be skipped. Fix them and upload again.", "त्रुटि वाली पंक्तियाँ छोड़ दी जाएँगी। सुधार कर फिर अपलोड करें।")}</Banner> : null}
            <Btn block icon={Upload} disabled={!valid.length} onClick={() => { act.importPartners(valid); toast(`${valid.length} ${L("partners imported – pending review", "पार्टनर इम्पोर्ट – समीक्षा लंबित")}`); router.replace("/admin/partners/?f=pending"); }} data-testid="csv-import">{L("Import", "इम्पोर्ट करें")} {valid.length}</Btn>
          </>
        ) : null}
      </Screen>
    </Staff>
  );
}
