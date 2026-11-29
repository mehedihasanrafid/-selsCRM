import {apiRequest, CRM_DATA_MODE} from '../../services/api/apiClient';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  UserPlus,
  Kanban,
  Building2,
  Database,
} from 'lucide-react';
import { Lead, Deal, Contact, Company } from '../../types';
import { formatBDT } from '../../shared/utils/formatters';

interface GlobalSearchProps {
  open: boolean;
  onClose: () => void;
  visibleLeads: Lead[];
  visibleDeals: Deal[];
  visibleContacts: Contact[];
  visibleCompanies: Company[];
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({
  open,
  onClose,
  visibleLeads,
  visibleDeals,
  visibleContacts,
  visibleCompanies,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const [remote,setRemote]=useState<{leads:Lead[];deals:Deal[];contacts:Contact[];companies:Company[]}>({leads:[],deals:[],contacts:[],companies:[]});
  const [searchError,setSearchError]=useState('');
  useEffect(()=>{
    if(CRM_DATA_MODE!=='api'||!open)return;
    const controller=new AbortController();setRemote({leads:[],deals:[],contacts:[],companies:[]});setSearchError('');
    const timer=window.setTimeout(()=>{apiRequest<typeof remote>(`/search?q=${encodeURIComponent(searchQuery)}`,{signal:controller.signal}).then(response=>setRemote(response.data)).catch(error=>{if(!controller.signal.aborted)setSearchError(error.message);});},200);
    return ()=>{window.clearTimeout(timer);controller.abort();};
  },[open,searchQuery]);
  if (!open) return null;

  const q = searchQuery.trim().toLowerCase();
  const matchedLeads = CRM_DATA_MODE === 'api' ? remote.leads : q
    ? visibleLeads.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.company.toLowerCase().includes(q) ||
          l.phone.includes(q) ||
          l.email.toLowerCase().includes(q)
      )
    : [];
  const matchedDeals = CRM_DATA_MODE === 'api' ? remote.deals : q
    ? visibleDeals.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.companyName.toLowerCase().includes(q) ||
          d.contactName.toLowerCase().includes(q)
      )
    : [];
  const matchedContacts = CRM_DATA_MODE === 'api' ? remote.contacts : q
    ? visibleContacts.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.companyName.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          c.email.toLowerCase().includes(q)
      )
    : [];
  const matchedCompanies = CRM_DATA_MODE === 'api' ? remote.companies : q
    ? visibleCompanies.filter(
        (c) => c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q)
      )
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 p-4 bg-[#18213D]/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white border border-[#DCE1EE] rounded-[8px] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center px-4 border-b border-[#DCE1EE]">
          <Search className="w-5 h-5 text-[#6558DC] mr-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search across all leads, deals, contacts, companies..."
            className="w-full py-3.5 text-sm text-[#18213D] focus:outline-none"
            autoFocus
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-xs text-[#667085] hover:text-[#18213D] mr-2"
            >
              Clear
            </button>
          )}
          <button
            onClick={onClose}
            className="text-[#667085] hover:text-[#18213D] p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 max-h-96 overflow-y-auto text-xs space-y-4">{searchError && <p role="alert">{searchError}</p>}
          {!q ? (
            <div>
              <div className="text-[11px] font-semibold text-[#667085] uppercase mb-2">
                Quick Navigation
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    navigate('/leads');
                    onClose();
                  }}
                  className="flex items-center gap-2.5 p-2.5 rounded-[5px] border border-[#DCE1EE] hover:bg-[#F6F7FC] text-left cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-[#6558DC]" />
                  <div>
                    <div className="font-semibold text-[#18213D]">Leads Directory</div>
                    <div className="text-[10px] text-[#667085]">
                      {visibleLeads.length} seeded leads
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    navigate('/deals');
                    onClose();
                  }}
                  className="flex items-center gap-2.5 p-2.5 rounded-[5px] border border-[#DCE1EE] hover:bg-[#F6F7FC] text-left cursor-pointer"
                >
                  <Kanban className="w-4 h-4 text-[#28A76A]" />
                  <div>
                    <div className="font-semibold text-[#18213D]">Deal Pipeline Kanban</div>
                    <div className="text-[10px] text-[#667085]">
                      {visibleDeals.length} active deals
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    navigate('/companies');
                    onClose();
                  }}
                  className="flex items-center gap-2.5 p-2.5 rounded-[5px] border border-[#DCE1EE] hover:bg-[#F6F7FC] text-left cursor-pointer"
                >
                  <Building2 className="w-4 h-4 text-[#E3A02B]" />
                  <div>
                    <div className="font-semibold text-[#18213D]">Enterprise Accounts</div>
                    <div className="text-[10px] text-[#667085]">
                      {visibleCompanies.length} companies
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    navigate('/settings');
                    onClose();
                  }}
                  className="flex items-center gap-2.5 p-2.5 rounded-[5px] border border-[#DCE1EE] hover:bg-[#F6F7FC] text-left cursor-pointer"
                >
                  <Database className="w-4 h-4 text-[#3B82F6]" />
                  <div>
                    <div className="font-semibold text-[#18213D]">DB Schema & JSON Seed</div>
                    <div className="text-[10px] text-[#667085]">Backend-ready export</div>
                  </div>
                </button>
              </div>
            </div>
          ) : (
            <>
              {matchedLeads.length === 0 &&
                matchedDeals.length === 0 &&
                matchedContacts.length === 0 &&
                matchedCompanies.length === 0 && (
                  <div className="py-8 text-center text-[#667085]">
                    No records match <strong>"{searchQuery}"</strong>.
                  </div>
                )}

              {matchedLeads.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#667085] mb-1.5">
                    Leads ({matchedLeads.length})
                  </div>
                  <div className="divide-y divide-[#DCE1EE] border border-[#DCE1EE] rounded-[5px]">
                    {matchedLeads.map((l) => (
                      <button
                        key={l.id}
                        onClick={() => {
                          navigate(`/leads/${l.id}`);
                          onClose();
                        }}
                        className="w-full p-2.5 text-left hover:bg-[#F6F7FC] flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <span className="font-bold text-[#18213D]">{l.name}</span>
                          <span className="text-[#667085] ml-2">· {l.company}</span>
                        </div>
                        <span className="font-mono text-[11px] text-[#6558DC]">{l.phone}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedDeals.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#667085] mb-1.5">
                    Deals ({matchedDeals.length})
                  </div>
                  <div className="divide-y divide-[#DCE1EE] border border-[#DCE1EE] rounded-[5px]">
                    {matchedDeals.map((d) => (
                      <button
                        key={d.id}
                        onClick={() => {
                          navigate(`/deals/${d.id}`);
                          onClose();
                        }}
                        className="w-full p-2.5 text-left hover:bg-[#F6F7FC] flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <span className="font-bold text-[#18213D]">{d.title}</span>
                          <span className="text-[#667085] ml-2">· {d.companyName}</span>
                        </div>
                        <span className="font-bold text-[#28A76A]">{formatBDT(d.value)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedContacts.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#667085] mb-1.5">
                    Contacts ({matchedContacts.length})
                  </div>
                  <div className="divide-y divide-[#DCE1EE] border border-[#DCE1EE] rounded-[5px]">
                    {matchedContacts.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => {
                          navigate(`/contacts/${c.id}`);
                          onClose();
                        }}
                        className="w-full p-2.5 text-left hover:bg-[#F6F7FC] flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <span className="font-bold text-[#18213D]">{c.name}</span>
                          <span className="text-[#667085] ml-2">· {c.companyName}</span>
                        </div>
                        <span className="font-mono text-[11px] text-[#667085]">{c.phone}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedCompanies.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#667085] mb-1.5">
                    Companies ({matchedCompanies.length})
                  </div>
                  <div className="divide-y divide-[#DCE1EE] border border-[#DCE1EE] rounded-[5px]">
                    {matchedCompanies.map((comp) => (
                      <button
                        key={comp.id}
                        onClick={() => {
                          navigate(`/companies/${comp.id}`);
                          onClose();
                        }}
                        className="w-full p-2.5 text-left hover:bg-[#F6F7FC] flex items-center justify-between cursor-pointer"
                      >
                        <span className="font-bold text-[#18213D]">{comp.name}</span>
                        <span className="text-[11px] text-[#667085]">{comp.industry}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
