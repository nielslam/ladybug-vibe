/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, EventEmitter, inject, Output, ChangeDetectionStrategy } from '@angular/core';
import { FfButton, FfFormField, FfModal, FfTextarea } from '@frankframework/ui-angular';
import { Report } from '../../shared/interfaces/report';
import { HttpService } from '../../shared/services/http.service';
import { FormsModule, ReactiveFormsModule, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { CloneReport } from 'src/app/shared/interfaces/clone-report';
import { catchError } from 'rxjs';
import { ErrorHandling } from '../../shared/classes/error-handling.service';
import { ToastService } from '../../shared/services/toast.service';
import { TestListItem } from '../../shared/interfaces/test-list-item';

@Component({
  selector: 'app-clone-modal',
  templateUrl: './clone-modal.component.html',
  styleUrls: ['./clone-modal.component.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [ReactiveFormsModule, FormsModule, FfModal, FfFormField, FfTextarea, FfButton],
})
export class CloneModalComponent {
  @Output() cloneReportEvent = new EventEmitter<any>();
  isOpen = false;
  report: Report = {} as Report;
  currentView = {
    storageName: 'Test',
  };
  variablesForm = new UntypedFormGroup({
    variablesCsv: new UntypedFormControl(''),
    message: new UntypedFormControl(''),
  });

  private httpService = inject(HttpService);
  private errorHandler = inject(ErrorHandling);
  private toastService = inject(ToastService);

  open(selectedReport: TestListItem): void {
    this.httpService
      .getReport(selectedReport.storageId, this.currentView.storageName)
      .pipe(catchError(this.errorHandler.handleError()))
      .subscribe({
        next: (report: Report) => {
          this.report = report;
          this.variablesForm.get('message')?.setValue(this.report.inputCheckpoint?.message);
          this.isOpen = true;
        },
      });
  }

  close(): void {
    this.isOpen = false;
  }

  generateClones(): void {
    const map: CloneReport = {
      csv: this.variablesForm.value.variablesCsv,
      message: this.variablesForm.value.message,
    };
    this.httpService
      .cloneReport(this.currentView.storageName, this.report.storageId, map)
      .pipe(catchError(this.errorHandler.handleError()))
      .subscribe({
        next: (): void => {
          this.cloneReportEvent.emit();
          this.toastService.showSuccess('Report cloned!');
          this.close();
        },
      });
  }
}
