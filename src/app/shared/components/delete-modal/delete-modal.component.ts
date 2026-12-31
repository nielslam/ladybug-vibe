import { Component, EventEmitter, Output, ChangeDetectionStrategy } from '@angular/core';
import { FfButton, FfModal } from '@frankframework/ui-angular';
import { TestListItem } from '../../interfaces/test-list-item';

@Component({
  selector: 'app-delete-modal',
  standalone: true,
  imports: [FfModal, FfButton],
  templateUrl: './delete-modal.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './delete-modal.component.css',
})
export class DeleteModalComponent {
  @Output() confirmDeleteEvent = new EventEmitter<boolean>();
  protected isOpen = false;
  protected reports: TestListItem[] = [];
  protected deleteQuestion?: string;
  protected deleteAllReports?: boolean;

  open(deleteAllReports: boolean, reportsToBeDeleted?: TestListItem[]): void {
    this.deleteAllReports = deleteAllReports;
    this.deleteQuestion = deleteAllReports
      ? 'Are you sure you want to delete all reports?'
      : 'Are you sure you want to delete the following reports?';
    if (reportsToBeDeleted) {
      this.reports = reportsToBeDeleted;
    }
    this.isOpen = true;
  }

  deleteReports(): void {
    this.confirmDeleteEvent.emit(this.deleteAllReports);
    this.close();
  }

  protected close(): void {
    this.isOpen = false;
  }
}
