import { Component, Output, ChangeDetectionStrategy } from '@angular/core';
import { ReportDifference } from '../../shared/interfaces/report-difference';
import { Subject } from 'rxjs';
import { FfButton, FfModal, FfSpinner } from '@frankframework/ui-angular';

// TODO: Obsolete. Issue https://github.com/wearefrank/ladybug-frontend/issues/1130.
export const changesActionConst = ['save', 'discard', 'saveRerun'] as const;
export type ChangesAction = (typeof changesActionConst)[number];

@Component({
  selector: 'app-difference-modal',
  standalone: true,
  imports: [FfModal, FfButton, FfSpinner],
  templateUrl: './difference-modal.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './difference-modal.component.css',
})
export class DifferenceModalComponent {
  @Output() saveChangesEvent: Subject<void> = new Subject<void>();
  protected reportDifferences?: ReportDifference[];
  protected isOpen = false;
  protected isConfirmClicked = false;

  open(differences: ReportDifference[]): void {
    this.isConfirmClicked = false;
    this.reportDifferences = differences;
    this.isOpen = true;
  }

  closeModal(): void {
    this.isOpen = false;
  }

  /** Was a background color; now a class on tokens, so it also works in dark mode. */
  getChunkClass(chunk: number): string {
    switch (chunk) {
      case -1: {
        return 'removed';
      }
      case 1: {
        return 'added';
      }
      default: {
        return '';
      }
    }
  }

  onClickConfirm(): void {
    this.saveChangesEvent.next();
    this.isConfirmClicked = true;
    // Do not close so parent component can close when saving data is done.
  }

  protected onOpenChange(open: boolean): void {
    // Escape and the close button may not close while saving: the parent closes when saving is done.
    if (open || !this.isConfirmClicked) {
      this.isOpen = open;
    }
  }
}
