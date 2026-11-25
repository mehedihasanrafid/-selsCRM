import React from 'react';
import { Modal, Button, Select } from '../../../shared/ui';
import { formatBDT } from '../../../shared/utils/formatters';
import { Deal, LossOrUnqualifyReason } from '../../../types';

export const DealCloseModals: React.FC<{
  dealToClose: Deal | null;
  isWonModalOpen: boolean;
  onCloseWonModal: () => void;
  onConfirmWon: () => void;
  isLostModalOpen: boolean;
  onCloseLostModal: () => void;
  lossReason: LossOrUnqualifyReason;
  onChangeLossReason: (reason: LossOrUnqualifyReason) => void;
  onConfirmLost: () => void;
}> = ({
  dealToClose,
  isWonModalOpen,
  onCloseWonModal,
  onConfirmWon,
  isLostModalOpen,
  onCloseLostModal,
  lossReason,
  onChangeLossReason,
  onConfirmLost,
}) => {
  return (
    <>
      {/* MARK WON MODAL */}
      <Modal
        isOpen={isWonModalOpen}
        onClose={onCloseWonModal}
        title="Confirm Deal Won!"
        description="Closes deal as Won, appends stage history, and updates monthly quota achievement."
      >
        <div className="space-y-4">
          <p className="text-xs text-[#18213D]">
            Mark <strong>{dealToClose?.title}</strong> as{' '}
            <strong className="text-[#28A76A]">WON</strong> for{' '}
            <strong>{formatBDT(dealToClose?.value || 0)}</strong>?
          </p>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={onCloseWonModal}>
              Cancel
            </Button>
            <Button variant="success" onClick={onConfirmWon}>
              Confirm Won
            </Button>
          </div>
        </div>
      </Modal>

      {/* MARK LOST MODAL */}
      <Modal
        isOpen={isLostModalOpen}
        onClose={onCloseLostModal}
        title="Mark Deal as Lost"
        description="Select a loss reason for lost deal reporting."
      >
        <div className="space-y-4">
          <Select
            label="Loss Reason *"
            value={lossReason}
            onChange={(e) => onChangeLossReason(e.target.value as LossOrUnqualifyReason)}
          >
            <option value="Price">Price</option>
            <option value="Competitor">Competitor</option>
            <option value="No Budget">No Budget</option>
            <option value="No Response">No Response</option>
            <option value="Other">Other</option>
          </Select>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE1EE]">
            <Button variant="outline" onClick={onCloseLostModal}>
              Cancel
            </Button>
            <Button variant="danger" onClick={onConfirmLost}>
              Confirm Deal Lost
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};
