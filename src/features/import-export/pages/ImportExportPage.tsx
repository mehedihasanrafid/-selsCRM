import {apiRequest, downloadApiFile} from '../../../services/api/apiClient';
import {parseCSV} from '../../../shared/utils/csv';
import React, { useEffect, useState, useRef } from 'react';
import {
  UploadCloud,
  CheckCircle2,
  ArrowRight,
  Download,
} from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Card, Button, Badge, Select } from '../../../shared/ui';
import { exportToCSV } from '../../../shared/utils/formatters';

export const ImportExportPage: React.FC = () => {
  const { importJobs, importFile, visibleLeads, mode, refresh, showToast, customFields } = useCRM();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [rowCount, setRowCount] = useState<number>(0);
  const [duplicatePolicy, setDuplicatePolicy] = useState<'skip' | 'update' | 'create_anyway'>(
    'skip'
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [previewJobId, setPreviewJobId] = useState<string>();
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<string,string>>({});
  const [activeJob, setActiveJob] = useState<string | null>(null);
  useEffect(()=>{
    if (!activeJob || mode !== 'api' || !refresh) return;
    const timer=window.setInterval(()=>void refresh(),2000);
    return ()=>window.clearInterval(timer);
  },[activeJob,mode,refresh]);
  useEffect(()=>{
    const job=importJobs.find(item=>item.id===activeJob);
    if(job?.status==='completed' || job?.status==='failed') {setIsProcessing(false);setStep(3);setActiveJob(null);}
  },[importJobs,activeJob]);
  const preview = async (selected:File) => {
    try {
      setFile(selected);setSelectedFile(selected.name);
      if(mode==='api') {
        const form=new FormData();form.append('file',selected);
        const {data}=await apiRequest<{jobId:string;headers:string[];suggestedMapping:Record<string,string>;totalRows:number}>('/imports/preview',{method:'POST',body:form});
        setPreviewJobId(data.jobId);setHeaders(data.headers);setMapping(data.suggestedMapping);setRowCount(data.totalRows);
      } else {
        if(!selected.name.toLowerCase().endsWith('.csv')) throw new Error('Use CSV in this browser demo. Excel import is available in live mode.');
        const rows=parseCSV(await selected.text());const columns=Object.keys(rows[0]||{});
        const guess=(header:string)=> {const key=header.toLowerCase().replace(/[^a-z]/g,'');return ['name','fullname'].includes(key)?'name':['company','organization'].includes(key)?'company':['phone','mobile','mobileno'].includes(key)?'phone':['email','emailaddress'].includes(key)?'email':key==='source'?'source':'';};
        setHeaders(columns);setMapping(Object.fromEntries(columns.map(h=>[h,guess(h)])));setRowCount(rows.length);
      }
      setStep(2);
    } catch(error){showToast((error as Error).message,'error');}
  };
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {const selected=e.target.files?.[0];if(selected)await preview(selected);};
  const handleRunImport = async () => {
    if(!file || !importFile){showToast('Choose a file first.','error');return;}
    setIsProcessing(true);
    const result=await importFile(file,duplicatePolicy,mapping,previewJobId);
    if(!result){setIsProcessing(false);return;}
    if(result.status==='completed'){setIsProcessing(false);setStep(3);}else setActiveJob(result.id);
  };
  const exportLeads = async () => {
    if(mode!=='api'){exportToCSV('salesdesk_leads_export.csv',visibleLeads as any);return;}
    try {const {data}=await apiRequest<{downloadUrl:string}>('/exports',{method:'POST',body:{exportType:'leads'}});await downloadApiFile(data.downloadUrl,'salesdesk_leads_export.csv');}catch(error){showToast((error as Error).message,'error');}
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-[#18213D] tracking-tight">
              Import Wizard & Bulk Jobs
            </h1>
            <Badge variant="primary" size="sm">
              D38–D39 · Up to 10,000 Rows
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#667085] mt-0.5">
            Upload CSV/XLSX, map columns, configure duplicate resolution (I11), and download failed
            rows.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={exportLeads}
          >
            Export Leads {mode === 'demo' ? `(${visibleLeads.length})` : ''}
          </Button>
        </div>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-3 text-xs font-semibold">
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-[5px] ${
            step === 1
              ? 'bg-[#6558DC] text-white'
              : 'bg-white text-[#667085] border border-[#DCE1EE]'
          }`}
        >
          <span>1. Upload CSV / XLSX</span>
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-[#667085]" />
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-[5px] ${
            step === 2
              ? 'bg-[#6558DC] text-white'
              : 'bg-white text-[#667085] border border-[#DCE1EE]'
          }`}
        >
          <span>2. Column Mapping & Duplicate Policy (I11)</span>
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-[#667085]" />
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-[5px] ${
            step === 3
              ? 'bg-[#6558DC] text-white'
              : 'bg-white text-[#667085] border border-[#DCE1EE]'
          }`}
        >
          <span>3. Job Results & Failed Row Download</span>
        </div>
      </div>

      {step === 1 && (
        <Card className="text-center py-10 space-y-4">
          <div className="w-14 h-14 rounded-full bg-[#6558DC]/10 text-[#6558DC] flex items-center justify-center mx-auto">
            <UploadCloud className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#18213D]">
              Upload CSV or Excel Batch (Max 10,000 Rows)
            </h3>
            <p className="text-xs text-[#667085] mt-1">
              Automatically normalizes +880 phone numbers and checks cross-lead/contact duplicates.
            </p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button size="md" variant="outline" onClick={() => fileRef.current?.click()}>
              Choose Local CSV File
            </Button>
            <Button
              size="md"
              onClick={()=>void preview(new File(['Full_Name,Organization,Mobile_No,Email_Address,Source\nDemo Person,Demo Company,01912340001,demo.person@example.invalid,Website\nDemo Duplicate,Demo Company,01912340001,demo.person@example.invalid,Website\nInvalid Person,Demo Company,12345,bad@example.invalid,Website'],'sample-leads.csv',{type:'text/csv'}))}
            >
              Load sample CSV →
            </Button>
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card className="space-y-5">
          <div className="p-3 bg-[#F0F2FA] rounded-[5px] text-xs font-semibold text-[#18213D] flex items-center justify-between">
            <span>
              Selected File: <strong>{selectedFile}</strong> ({rowCount.toLocaleString()} rows)
            </span>
            <Badge variant="primary">Validated Batch</Badge>
          </div>

          <div>
            <h4 className="text-xs font-bold text-[#18213D] mb-2.5">Column Mapping</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {headers.map(header=><Select key={header} label={header} value={mapping[header] || ''} onChange={event=>setMapping(old=>({...old,[header]:event.target.value}))}><option value="">Ignore column</option>{['name','company','phone','email','source','designation','notes','estimatedBudget'].map(field=><option key={field} value={field}>{({name:'Name',company:'Company',phone:'Phone',email:'Email',source:'Source',designation:'Designation',notes:'Notes',estimatedBudget:'Budget (BDT)'} as Record<string,string>)[field]}</option>)}{customFields.filter(field=>field.entityType==='lead').map(field=><option key={field.id} value={`customFields.${field.name}`}>{field.label}</option>)}</Select>)}
            </div>
          </div>

          <div className="pt-3 border-t border-[#DCE1EE]">
            <Select
              label="Duplicate Resolution Policy (I11) *"
              value={duplicatePolicy}
              onChange={(e) => setDuplicatePolicy(e.target.value as any)}
            >
              <option value="skip">
                Skip Duplicates — Preserve existing record without overwriting
              </option>
              <option value="update">
                Update Existing — Merge non-empty fields into matching record
              </option>
              <option value="create_anyway">
                Create unique rows — Report duplicates as failures
              </option>
            </Select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button variant="primary" onClick={handleRunImport} disabled={isProcessing}>
              {isProcessing
                ? `Importing ${rowCount.toLocaleString()} Rows...`
                : 'Start Background Import Job'}
            </Button>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card className="text-center py-8 space-y-3">
          <div className="w-12 h-12 rounded-full bg-[#28A76A]/10 text-[#28A76A] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-[#18213D]">
            {importJobs[0]?.status === 'failed' ? 'Import failed — review the results below' : 'Import completed'}
          </h3>
          <p className="text-xs text-[#667085]">
            Records have been added to your Leads list and logged in the Import Jobs table below.
          </p>
          <Button size="sm" onClick={() => setStep(1)}>
            Run Another Import
          </Button>
        </Card>
      )}

      {/* D39: IMPORT JOBS & RESULTS TABLE WITH FAILED ROWS DOWNLOAD */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-[#18213D]">
          Import Jobs & Results History (D39)
        </h3>
        <Card noPadding className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F7FC] text-[#667085] border-b border-[#DCE1EE]">
                <tr>
                  <th className="py-3 px-4 font-semibold">File Name</th>
                  <th className="py-3 px-3 font-semibold">Started At</th>
                  <th className="py-3 px-3 font-semibold">Policy</th>
                  <th className="py-3 px-3 font-semibold text-center">Total</th>
                  <th className="py-3 px-3 font-semibold text-center">Imported</th>
                  <th className="py-3 px-3 font-semibold text-center">Updated</th>
                  <th className="py-3 px-3 font-semibold text-center">Skipped</th>
                  <th className="py-3 px-3 font-semibold text-center">Failed</th>
                  <th className="py-3 px-4 font-semibold text-right">Failed Rows CSV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE1EE]">
                {importJobs.map((j) => (
                  <tr key={j.id} className="hover:bg-[#F6F7FC]">
                    <td className="py-3 px-4 font-bold text-[#18213D]">{j.fileName}</td>
                    <td className="py-3 px-3 text-[#667085]">{j.startedAt}</td>
                    <td className="py-3 px-3 uppercase text-[10px] font-bold text-[#6558DC]">
                      {j.policy}
                    </td>
                    <td className="py-3 px-3 text-center font-medium">{j.totalRows}</td>
                    <td className="py-3 px-3 text-center text-[#28A76A] font-bold">
                      {j.importedRows}
                    </td>
                    <td className="py-3 px-3 text-center text-[#3B82F6] font-bold">
                      {j.updatedRows}
                    </td>
                    <td className="py-3 px-3 text-center text-[#E3A02B] font-semibold">
                      {j.skippedRows}
                    </td>
                    <td className="py-3 px-3 text-center text-[#DB5867] font-bold">
                      {j.failedRows}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {j.errors && j.errors.length > 0 ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {if(mode === 'api') {try {await downloadApiFile(`/imports/${j.id}/failed-csv`,`failed_rows_${j.id}.csv`);}catch(error){showToast((error as Error).message,'error');}} else exportToCSV(`failed_rows_${j.id}.csv`,j.errors || []);}}
                        >
                          Download Failed ({j.failedRows})
                        </Button>
                      ) : (
                        <Badge variant="success">0 Errors</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
};
