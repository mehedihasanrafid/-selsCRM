import React from 'react';
import { Modal, TextInput, Button, DatePicker } from '../../../shared/ui';

export const ScheduleMeetingModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  setTitle: (val: string) => void;
  date: string;
  setDate: (val: string) => void;
  startTime: string;
  setStartTime: (val: string) => void;
  endTime: string;
  setEndTime: (val: string) => void;
  location: string;
  setLocation: (val: string) => void;
  attendeeName: string;
  setAttendeeName: (val: string) => void;
  companyName: string;
  setCompanyName: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}> = ({
  isOpen,
  onClose,
  title,
  setTitle,
  date,
  setDate,
  startTime,
  setStartTime,
  endTime,
  setEndTime,
  location,
  setLocation,
  attendeeName,
  setAttendeeName,
  companyName,
  setCompanyName,
  onSubmit,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Schedule Client Meeting (D25)">
      <form onSubmit={onSubmit} className="space-y-4">
        <TextInput
          label="Meeting Title *"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. ERP Demo with Apex Industries"
          required
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <DatePicker label="Date *" value={date} onChange={setDate} required />
          <TextInput
            label="Start *"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
          />
          <TextInput
            label="End *"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <TextInput
            label="Client Attendee *"
            value={attendeeName}
            onChange={(e) => setAttendeeName(e.target.value)}
            placeholder="e.g. Tanvir Hasan"
            required
          />
          <TextInput
            label="Company *"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="e.g. Apex Industries"
            required
          />
        </div>
        <TextInput
          label="Location / Meet Link *"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          required
        />
        <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Schedule Meeting</Button>
        </div>
      </form>
    </Modal>
  );
};

export const LogMeetingOutcomeModal: React.FC<{
  outcomeModalId: string | null;
  onClose: () => void;
  outcomeText: string;
  setOutcomeText: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}> = ({ outcomeModalId, onClose, outcomeText, setOutcomeText, onSubmit }) => {
  return (
    <Modal isOpen={!!outcomeModalId} onClose={onClose} title="Log Meeting Outcome">
      <form onSubmit={onSubmit} className="space-y-4">
        <textarea
          value={outcomeText}
          onChange={(e) => setOutcomeText(e.target.value)}
          rows={4}
          className="w-full p-2.5 text-xs border border-[#DCE1EE] rounded"
          placeholder="Record key decisions and next action items..."
          required
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save Outcome</Button>
        </div>
      </form>
    </Modal>
  );
};
