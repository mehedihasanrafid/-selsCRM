import React, { useState } from 'react';
import {
  FileSpreadsheet,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  Download,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Card, Button, Badge, Modal, Select } from '../components/common/UIComponents';

export const ImportExportView: React.FC = () => {
  const { importJobs } = useCRM();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [duplicatePolicy, setDuplicatePolicy] = useState<'skip' | 'update' | 'create_anyway'>('skip');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSimulateUpload = () => {
    setSelectedFile('basis_softexpo_attendees_2026.csv (4,850 rows, 1.2 MB)');
    setStep(2);
  };

  const handleRunImport = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setStep(3);
    }, 1200);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">Data Import & Export Wizard</h1>
        <p className="text-xs md:text-sm text-[#667085] mt-0.5">
          Bulk import leads and contacts (up to 10,000 rows) with column mapping and duplicate resolution.
        </p>
      </div>

      {/* Step Stepper */}
      <div className="flex items-center gap-3 text-xs font-semibold">
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-[5px] ${step === 1 ? 'bg-[#6558DC] text-white' : 'bg-white text-[#667085] border border-[#DCE1EE]'}`}>
          <span>1. Upload File</span>
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-[#667085]" />
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-[5px] ${step === 2 ? 'bg-[#6558DC] text-white' : 'bg-white text-[#667085] border border-[#DCE1EE]'}`}>
          <span>2. Map & Duplicate Rules</span>
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-[#667085]" />
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-[5px] ${step === 3 ? 'bg-[#6558DC] text-white' : 'bg-white text-[#667085] border border-[#DCE1EE]'}`}>
          <span>3. Complete & Report</span>
        </div>
      </div>

      {step === 1 && (
        <Card className="text-center py-12 space-y-4">
          <div className="w-16 h-16 rounded-full bg-[#6558DC]/10 text-[#6558DC] flex items-center justify-center mx-auto">
            <UploadCloud className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#18213D]">Upload your Leads or Contacts File</h3>
            <p className="text-xs text-[#667085] mt-1">Supports CSV, XLS, XLSX files up to 10 MB (10,000 records).</p>
          </div>
          <div className="pt-2">
            <Button size="lg" onClick={handleSimulateUpload}>
              Select CSV File
            </Button>
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card className="space-y-6">
          <div className="p-3 bg-[#F0F2FA] rounded-[5px] text-xs font-semibold text-[#18213D] flex items-center justify-between">
            <span>Selected File: {selectedFile}</span>
            <span className="text-[#6558DC]">Previewing First 5 of 4,850 Rows</span>
          </div>

          <div>
            <h4 className="text-xs font-bold text-[#18213D] mb-3">Field Column Mapping</h4>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-4 items-center">
                <span className="text-[#667085]">CSV Column: `Full_Name`</span>
                <span className="font-semibold text-[#28A76A]">Mapped to: Lead Name</span>
              </div>
              <div className="grid grid-cols-2 gap-4 items-center">
                <span className="text-[#667085]">CSV Column: `Organization`</span>
                <span className="font-semibold text-[#28A76A]">Mapped to: Company</span>
              </div>
              <div className="grid grid-cols-2 gap-4 items-center">
                <span className="text-[#667085]">CSV Column: `Cell_Phone`</span>
                <span className="font-semibold text-[#28A76A]">Mapped to: Phone (+880 Normalization)</span>
              </div>
              <div className="grid grid-cols-2 gap-4 items-center">
                <span className="text-[#667085]">CSV Column: `Email_Addr`</span>
                <span className="font-semibold text-[#28A76A]">Mapped to: Email</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#DCE1EE]">
            <h4 className="text-xs font-bold text-[#18213D] mb-2">Duplicate Resolution Policy (I11)</h4>
            <Select
              label="On Duplicate Phone or Email Match"
              value={duplicatePolicy}
              onChange={e => setDuplicatePolicy(e.target.value as any)}
            >
              <option value="skip">Skip Duplicate (Safest: do not overwrite)</option>
              <option value="update">Update Existing Record with New Data</option>
              <option value="create_anyway">Create Anyway (Generate Flagged Duplicate)</option>
            </Select>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
            <Button variant="primary" onClick={handleRunImport} disabled={isProcessing}>
              {isProcessing ? 'Processing 4,850 Rows...' : 'Start Background Import'}
            </Button>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card className="text-center py-10 space-y-4">
          <div className="w-14 h-14 rounded-full bg-[#28A76A]/10 text-[#28A76A] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#18213D]">Import Completed Successfully!</h3>
            <p className="text-xs text-[#667085] mt-1">4,812 rows imported · 38 duplicates skipped according to policy.</p>
          </div>
          <div className="pt-2">
            <Button variant="primary" onClick={() => setStep(1)}>
              Import Another File
            </Button>
          </div>
        </Card>
      )}

      {/* JOBS HISTORY TABLE (D39) */}
      <div className="space-y-3 pt-4">
        <h3 className="text-sm font-bold text-[#18213D]">Recent Import Jobs (D39)</h3>
        <Card noPadding className="overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">File Name</th>
                <th className="py-2.5 px-3 font-semibold">Started At</th>
                <th className="py-2.5 px-3 font-semibold text-center">Total Rows</th>
                <th className="py-2.5 px-3 font-semibold text-center">Imported</th>
                <th className="py-2.5 px-3 font-semibold text-center">Skipped</th>
                <th className="py-2.5 px-4 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE1EE]">
              {importJobs.map(j => (
                <tr key={j.id} className="hover:bg-[#F6F7FC] transition-colors">
                  <td className="py-3 px-4 font-bold text-[#18213D]">{j.fileName}</td>
                  <td className="py-3 px-3 text-[#667085]">{j.startedAt}</td>
                  <td className="py-3 px-3 text-center font-medium">{j.totalRows}</td>
                  <td className="py-3 px-3 text-center text-[#28A76A] font-bold">{j.importedRows}</td>
                  <td className="py-3 px-3 text-center text-[#E3A02B] font-semibold">{j.skippedRows}</td>
                  <td className="py-3 px-4 text-right">
                    <Badge variant="success">Completed</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
};
